import { execFile, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { arch, cpus, platform } from "node:os";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { root, run } from "../local/commands.mjs";
import { assertCases, cases } from "./cases.mjs";
import { getPhases } from "./profiles.mjs";
import { budgetBreaches, compareBaseline, readWorkload } from "./results.mjs";
import { checkStage, sqlChanges, takeSqlSnapshot } from "./stage.mjs";
import { renderReport } from "./report.mjs";

const exec = promisify(execFile);
const scripts = fileURLToPath(new URL(".", import.meta.url));
const k6Image = "grafana/k6:2.1.0";
const browserImage = "anabada-load-browser:playwright-1.55.0";
const controller = new AbortController();
const activeContainers = new Set();
const abort = () => controller.abort();
process.once("SIGINT", abort);
process.once("SIGTERM", abort);

function container(args, name, onLine = () => {}) {
  controller.signal.throwIfAborted();
  activeContainers.add(name);
  const process = spawn("docker", ["run", "--rm", "--name", name, ...args], {
    cwd: root, stdio: ["ignore", "pipe", "pipe"],
  });
  const output = createInterface({ input: process.stdout });
  output.on("line", onLine);
  process.stderr.pipe(globalThis.process.stderr, { end: false });
  return new Promise((done, reject) => {
    process.once("error", reject);
    process.once("close", (status) => done(status ?? 1));
  }).finally(() => {
    output.close();
    if (!controller.signal.aborted) activeContainers.delete(name);
  });
}

async function hardware() {
  const { stdout } = await exec("docker", ["info", "--format", "{{json .}}"], { cwd: root });
  const info = JSON.parse(stdout);
  return {
    platform: platform(), arch: arch(), cpu: cpus()[0]?.model,
    dockerEngine: info.ServerVersion, dockerArch: info.Architecture,
    dockerCpus: info.NCPU, dockerMemoryBytes: info.MemTotal,
    k6: k6Image, browser: browserImage,
  };
}

function sampleResources(stage, resources) {
  const serviceById = new Map(Object.entries(stage.containers).map(([service, id]) => [id.slice(0, 12), service]));
  let pending;
  function sample() {
    if (pending) return;
    pending = exec("docker", ["stats", "--no-stream", "--format", "{{json .}}", ...Object.values(stage.containers)], {
      cwd: root, timeout: 5000,
    }).then(({ stdout }) => {
      const samples = stdout.trim().split("\n").filter(Boolean).map((line) => {
        const row = JSON.parse(line);
        return { service: serviceById.get(row.ID.slice(0, 12)) ?? row.Name, cpuPercent: Number.parseFloat(row.CPUPerc), memory: row.MemUsage, memoryPercent: Number.parseFloat(row.MemPerc) };
      });
      resources.push({ time: new Date().toISOString(), samples });
    }).catch((error) => {
      resources.push({ time: new Date().toISOString(), error: error.code ?? "unavailable" });
    }).finally(() => { pending = null; });
  }
  sample();
  const timer = setInterval(sample, 5000);
  return async () => {
    clearInterval(timer);
    await pending;
  };
}

function removeActive() {
  if (activeContainers.size) {
    try {
      run("docker", ["rm", "-f", ...activeContainers], { capture: true });
    } catch {
      // The containers can also have finished and removed themselves.
    }
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    profile: { type: "string", default: "standard" }, case: { type: "string" },
    baseline: { type: "string" }, help: { type: "boolean" },
  } });
  if (values.help) {
    console.log("npm run test:load -- [--profile standard|quick] [--case ID] [--baseline PATH]");
    console.log("Cases: " + cases.map((entry) => entry.id).join(", "));
    return;
  }
  const phases = getPhases(values.profile);
  const entries = assertCases(cases).filter((entry) => !values.case || entry.id === values.case);
  if (!entries.length) throw new Error(`Unknown performance case: ${values.case}`);
  const baseline = values.baseline ? JSON.parse(readFileSync(resolve(values.baseline), "utf8")) : null;
  if (baseline && (baseline.schemaVersion !== 1 || !baseline.config || !Array.isArray(baseline.phases))) {
    throw new Error("--baseline must point to a load report summary.json from this runner.");
  }
  const stage = await checkStage();
  const uid = `${process.getuid?.() ?? 0}:${process.getgid?.() ?? 0}`;
  const name = `anabada-load-${randomUUID().slice(0, 8)}`;
  const directory = resolve(root, "test-output/load", `${new Date().toISOString().replace(/[:.]/gu, "-")}-${name.slice(-8)}`);
  mkdirSync(directory, { recursive: true });
  const browserEnabled = values.profile === "standard" && entries.some((entry) => entry.kind === "page");
  const browser = [];
  const resources = [];
  const errors = [];
  const environment = await hardware();
  let revision = null;
  try {
    revision = (await exec("git", ["rev-parse", "--short", "HEAD"], { cwd: root })).stdout.trim();
  } catch {
    // Exported source trees can still be measured.
  }
  const config = {
    ...stage.fixture, profile: values.profile, entrypoint: values.case ?? "mix",
    casesHash: createHash("sha256").update(JSON.stringify({ entries, phases })).digest("hex"),
    environment,
  };
  async function probe(phase, deadline = Infinity) {
    console.log(`Measuring browser pages (${phase})…`);
    const code = await container([
      "--network", stage.network, "--init", "--shm-size", "1gb",
      "--mount", `type=bind,source=${scripts},target=/smoke/performance,readonly`,
      browserImage, "node", "/smoke/performance/browser.mjs", phase, values.case ?? "", String(deadline),
    ], `${name}-${phase}`, (line) => {
      try { browser.push(JSON.parse(line)); } catch { console.log(line); }
    });
    if (code !== 0) errors.push(`Browser ${phase} exited with ${code}.`);
  }
  if (browserEnabled) {
    run("docker", ["build", "-t", browserImage, "-f", "frontend/test/Dockerfile.browser-smoke", "."], { env: { ...process.env, COMPOSE_BAKE: "false" } });
    await probe("baseline");
  }
  const before = takeSqlSnapshot(stage.database);
  const stopSampling = sampleResources(stage, resources);
  const log = createWriteStream(resolve(directory, "k6.log"));
  let peakProbe;
  let workloadCode;
  console.log(`Measuring ${values.profile} load for ${config.entrypoint}; reports: ${directory}`);
  try {
    workloadCode = await container([
      "--network", stage.network, "--user", uid,
      "--mount", `type=bind,source=${scripts},target=/scripts,readonly`,
      "--mount", `type=bind,source=${directory},target=/output`,
      "--env", `LOAD_PROFILE=${values.profile}`, "--env", `LOAD_CASE=${values.case ?? ""}`,
      k6Image, "run", "--quiet", "--log-format", "raw", "--log-output", "stdout",
      "--out", "json=/output/raw.json.gz", "/scripts/workload.js",
    ], `${name}-k6`, (line) => {
      log.write(line + "\n");
      if (line.startsWith("ANABADA_PHASE ")) console.log(line.replace("ANABADA_PHASE ", "Stage: "));
      if (browserEnabled && line === "ANABADA_PHASE peak" && !peakProbe) {
        const peak = phases.find(({ id }) => id === "peak");
        peakProbe = probe("peak", Date.now() + peak.seconds * 1000).catch((error) => { errors.push(error.message); });
      }
    });
  } finally {
    log.end();
    await stopSampling();
  }
  const after = takeSqlSnapshot(stage.database);
  await peakProbe;
  if (browserEnabled && !peakProbe) errors.push("The peak browser measurement did not start.");
  if (browserEnabled && browser.some((sample) => sample.error)) errors.push("Some browser page measurements failed.");
  if (workloadCode !== 0) errors.push(`k6 exited with ${workloadCode}. See k6.log.`);
  const path = resolve(directory, "raw.json.gz");
  let measured = { phases: [], trend: [], peakAt: null, recoveredAfter: null, highestPassedRps: 0, firstFailure: null };
  try {
    if (!existsSync(path)) throw new Error("k6 did not produce metrics.");
    measured = await readWorkload(path, phases, values.profile);
  } catch (error) {
    errors.push(error.message);
  }
  const summary = {
    schemaVersion: 1, createdAt: new Date().toISOString(), revision, config, images: stage.images,
    ...measured, breaches: values.profile === "standard" ? budgetBreaches(measured.phases) : [],
    browser, resources, sql: sqlChanges(before, after), errors,
  };
  if (baseline) summary.comparison = compareBaseline(summary, baseline);
  const checked = summary.phases.filter((phase) => phase.check);
  summary.verdict = errors.length || checked.some((phase) => phase.verdict === "fail") || summary.comparison?.regressions.length
    ? "fail"
    : !checked.length || checked.some((phase) => phase.verdict === "inconclusive") || summary.comparison?.comparable === false
      ? "inconclusive" : "pass";
  writeFileSync(resolve(directory, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
  writeFileSync(resolve(directory, "report.html"), renderReport(summary));
  console.table(checked.map(({ id, to, rps, successfulRps, p95Ms, failures, dropped, verdict }) => ({
    stage: id, target: to, startedRps: rps.toFixed(1), successfulRps: successfulRps.toFixed(1), p95Ms: p95Ms?.toFixed(1), failures, dropped, verdict,
  })));
  const seconds = (value) => value === null ? "not observed" : `${value}s`;
  console.log(`Result: ${summary.verdict}. Highest passing target: ${summary.highestPassedRps} RPS. Peak confirmed at: ${seconds(summary.peakAt)}. Recovery: ${seconds(summary.recoveredAfter)}.`);
  for (const error of errors) console.error(error);
  console.log(`Report: ${resolve(directory, "report.html")}`);
  process.exitCode = summary.verdict === "pass" ? 0 : 1;
}

process.once("SIGINT", removeActive);
process.once("SIGTERM", removeActive);
try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  removeActive();
}

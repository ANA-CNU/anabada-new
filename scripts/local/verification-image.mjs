import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, release, totalmem } from "node:os";
import { join } from "node:path";
import { install, root } from "./commands.mjs";
import { readSourceSnapshot } from "./verification-source.mjs";

const requireFromFrontend = createRequire(new URL("../../frontend/package.json", import.meta.url));

const commands = {
  all: "npm run test:all",
  fast: "npm test",
  auth: "npm run test:auth",
  integration: "npm run test:integration",
};

const labels = {
  auth: "Authentication",
  unit: "Unit tests",
  static: "Types and lint",
  "collector-browser": "Collector browser",
  database: "Database integration",
  "browser-smoke": "Browser smoke",
  build: "Production builds",
  deploy: "Deployment contracts",
};

const statuses = {
  passed: { label: "Passed", color: "#75e5cb" },
  failed: { label: "Failed", color: "#ff91a5" },
  "not-run": { label: "Not run", color: "#a6a6ad" },
};

function commandOutput(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 3000,
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

export function formatCpuClock(reportedSpeeds) {
  const speeds = reportedSpeeds.filter((speed) => Number.isFinite(speed) && speed > 0);
  if (speeds.length === 0) return "Not reported by the OS";
  const min = (Math.min(...speeds) / 1000).toFixed(2);
  const max = (Math.max(...speeds) / 1000).toFixed(2);
  return `${min === max ? min : `${min}–${max}`} GHz (OS reported)`;
}

function formatResources(cpuCount, memoryBytes) {
  if (!(cpuCount > 0) || !(memoryBytes > 0)) return "Not reported by the OS";
  const gib = (memoryBytes / 1024 ** 3).toFixed(1).replace(/\.0$/u, "");
  return `${cpuCount} logical CPUs / ${gib} GiB RAM`;
}

function readHostEnvironment() {
  const processors = cpus();
  const isMac = process.platform === "darwin";
  // libuv can supply a placeholder clock on Apple Silicon when this key is absent.
  const speeds = isMac
    ? [Number(commandOutput("sysctl", ["-n", "hw.cpufrequency"])) / 1e6]
    : processors.map((cpu) => cpu.speed);
  const platform = isMac ? `macOS (Darwin ${release()})` : `${process.platform} ${release()}`;
  const bun = commandOutput("bun", ["--version"]);
  return {
    cpu: processors[0]?.model.trim() || "Not reported by the OS",
    clock: formatCpuClock(speeds),
    resources: formatResources(processors.length, totalmem()),
    system: `${platform} / ${process.arch}`,
    runtime: `Node ${process.versions.node}${bun ? ` / Bun ${bun}` : ""}`,
  };
}

export function readDockerResources() {
  const output = commandOutput("docker", ["info", "--format", "{{.NCPU}} {{.MemTotal}}"]);
  if (!output) return "Unavailable";
  const [cpus, bytes] = output.split(/\s+/u).map(Number);
  return Number.isSafeInteger(cpus) && cpus > 0 && Number.isSafeInteger(bytes) && bytes > 0
    ? formatResources(cpus, bytes)
    : "Unavailable";
}

export function createVerificationReport(suite, stepNames) {
  return {
    suite,
    startedAt: new Date().toISOString(),
    source: readSourceSnapshot(),
    host: readHostEnvironment(),
    steps: stepNames.map((name) => ({ name, status: "not-run" })),
  };
}

function escapeXml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function duration(ms) {
  return `${(ms / 1000).toFixed(1)} s`;
}

function fitEnvironmentValue(value) {
  const characters = [...value];
  return escapeXml(characters.length > 64 ? `${characters.slice(0, 63).join("")}…` : value);
}

export function renderVerificationSvg(report) {
  const passed = report.steps.filter((step) => step.status === "passed").length;
  const failed = report.steps.find((step) => step.status === "failed");
  const validSource = report.sourceCheck === "unchanged";
  const state = !failed && !validSource
    ? { label: "Unverified", color: "#ffdc84" }
    : statuses[failed ? "failed" : passed === report.steps.length ? "passed" : "not-run"];
  const elapsed = report.steps.reduce((sum, step) => sum + (step.durationMs ?? 0), 0);
  const panelTop = 204;
  const rowHeight = 44;
  const panelBottom = panelTop + 40 + rowHeight * report.steps.length;
  const environmentY = panelBottom + (failed ? 78 : 34);
  const environment = [
    ["CPU", report.host.cpu],
    ["CPU clock", report.host.clock],
    ["Resources", report.host.resources],
    ["System", report.host.system],
    ["Toolchain", report.host.runtime],
  ];
  if (report.docker) environment.push(["Docker engine", report.docker]);
  const environmentRows = environment.map(([label, value], index) => {
    const y = environmentY + 47 + index * 25;
    return `<text x="40" y="${y}" class="detail" fill="#a6a6ad">${label}</text>
      <text x="180" y="${y}" class="row" fill="#d4d4dc">${fitEnvironmentValue(value)}</text>`;
  }).join("");
  const footerY = environmentY + 47 + (environment.length - 1) * 25 + 40;
  const height = footerY + 100;
  const date = report.startedAt.slice(0, 16).replace("T", " ") + " UTC";
  const headComparison = report.source.matchesHead === null
    ? "HEAD comparison unavailable"
    : report.source.matchesHead ? "Matches HEAD file contents" : "Local files differ from HEAD";
  const sourceComparison = {
    unchanged: "Source unchanged at end",
    changed: "Source changed during tests",
    unavailable: "Source comparison unavailable",
  }[report.sourceCheck];
  const rows = report.steps.map((step, index) => {
    const top = panelTop + 40 + index * rowHeight;
    const baseline = top + 28;
    const status = statuses[step.status];
    return `
      <path d="M 60 ${top} H 708" stroke="#303036"/>
      <text x="60" y="${baseline}" class="row">${labels[step.name]}</text>
      <circle cx="475" cy="${baseline - 5}" r="4" fill="${status.color}"/>
      <text x="489" y="${baseline}" class="row" fill="${status.color}">${status.label}</text>
      <text x="708" y="${baseline}" class="row mono" text-anchor="end" fill="#a6a6ad">${step.durationMs === undefined ? "—" : duration(step.durationMs)}</text>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="${height}" viewBox="0 0 768 ${height}">
    <style>
      text { font-family: "DejaVu Sans", Arial, sans-serif; }
      .mono { font-family: "DejaVu Sans Mono", "Courier New", monospace; }
      .label { font-size: 13px; font-weight: 700; }
      .row { font-size: 15px; }
      .detail { font-size: 14px; }
    </style>
    <rect width="768" height="${height}" fill="#0b0b0c"/>
    <g fill="#f5f5f6">
      <text x="40" y="47" class="label" letter-spacing="2" fill="#d4d4dc">ANABADA</text>
      <text x="40" y="99" font-size="42" font-weight="700">Test results</text>
      <rect x="604" y="62" width="124" height="38" rx="19" fill="${state.color}" fill-opacity=".12"/>
      <text x="666" y="86" class="label" text-anchor="middle" fill="${state.color}">${state.label.toUpperCase()}</text>
      <text x="40" y="138" class="mono" font-size="16" fill="#d4d4dc">${commands[report.suite]}</text>
      <text x="40" y="174" font-size="19" font-weight="700">${passed} of ${report.steps.length} stages passed</text>
      <text x="728" y="174" class="row mono" text-anchor="end" fill="#a6a6ad">${duration(elapsed)} total</text>
      <rect x="40" y="${panelTop}" width="688" height="${panelBottom - panelTop}" rx="16" fill="#151517" stroke="#303036"/>
      <g class="label" fill="#a6a6ad">
        <text x="60" y="${panelTop + 26}">Stage</text>
        <text x="489" y="${panelTop + 26}">Result</text>
        <text x="708" y="${panelTop + 26}" text-anchor="end">Duration</text>
      </g>
      ${rows}
      ${failed ? `<text x="40" y="${panelBottom + 33}" class="detail mono" fill="#ff91a5">Retry: npm run test:step -- ${failed.name}</text>` : ""}
      <text x="40" y="${environmentY + 16}" font-size="18" font-weight="700">Execution environment</text>
      ${environmentRows}
      <path d="M 40 ${footerY - 14} H 728" stroke="#303036"/>
      <text x="40" y="${footerY + 8}" class="label">Source SHA-256</text>
      <text x="40" y="${footerY + 30}" class="detail mono" fill="#d4d4dc">${escapeXml(report.source.fingerprint ?? "Unavailable")}</text>
      <text x="40" y="${footerY + 55}" class="detail mono" fill="#a6a6ad">HEAD ${escapeXml(report.source.head?.slice(0, 12) ?? "unavailable")}</text>
      <text x="728" y="${footerY + 55}" class="detail" text-anchor="end" fill="#a6a6ad">${headComparison}</text>
      <text x="40" y="${footerY + 78}" class="detail" fill="${validSource ? "#a6a6ad" : "#ffdc84"}">${sourceComparison}</text>
      <text x="728" y="${footerY + 78}" class="detail" text-anchor="end" fill="#a6a6ad">${escapeXml(date)}</text>
    </g>
  </svg>`;
}

export async function writeVerificationImage(report) {
  install("frontend");
  const sharp = requireFromFrontend("sharp");
  const output = join(root, "test-output", "verification");
  mkdirSync(output, { recursive: true });
  const stamp = report.startedAt.replace(/[:.]/gu, "-");
  const directory = mkdtempSync(join(output, `${stamp}-`));
  const path = join(directory, "report.png");
  await sharp(Buffer.from(renderVerificationSvg(report)), { density: 144 }).png().toFile(path);
  return path;
}

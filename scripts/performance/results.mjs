import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { limits } from "./profiles.mjs";

function bucket() {
  return { samples: [], requests: 0, failures: 0, statuses: {}, dropped: 0 };
}

export function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.ceil(sorted.length * fraction) - 1];
}

function describe(entry, seconds) {
  return {
    responses: entry.samples.length,
    requests: entry.requests,
    rps: entry.requests / seconds,
    successfulRps: entry.samples.length / seconds,
    failures: entry.failures,
    errorRate: entry.requests ? entry.failures / entry.requests : null,
    dropped: entry.dropped,
    p50Ms: percentile(entry.samples, 0.5),
    p95Ms: percentile(entry.samples, 0.95),
    p99Ms: percentile(entry.samples, 0.99),
    statuses: entry.statuses,
  };
}

function rateLimit(kind) {
  return kind === "api" ? limits.apiP95Ms : limits.pageP95Ms;
}

export function budgetBreaches(phases) {
  return phases.filter((phase) => phase.check).flatMap((phase) => phase.cases
    .filter((entry) => entry.responses >= limits.minimumSamples && entry.p95Ms > rateLimit(entry.kind))
    .map((entry) => ({ phase: phase.id, id: entry.id, device: entry.device, p95Ms: entry.p95Ms, budgetMs: rateLimit(entry.kind), responses: entry.responses })));
}

export function phaseVerdict(phase, profile) {
  if (phase.errorRate > limits.errorRate && phase.dropped === 0) return "fail";
  if (phase.dropped > 0 || !phase.responses) return "inconclusive";
  if (profile !== "quick" && phase.cases.some(
    (entry) => (entry.errorRate > limits.errorRate) ||
      (entry.responses >= limits.minimumSamples && entry.p95Ms > rateLimit(entry.kind)),
  )) return "fail";
  return "pass";
}

function metricBucket(parent, key, create) {
  if (!parent.has(key)) parent.set(key, create());
  return parent.get(key);
}

export async function readWorkload(path, phases, profile) {
  const input = createReadStream(path);
  const gzip = createGunzip();
  input.on("error", (error) => gzip.destroy(error));
  input.pipe(gzip);
  const lines = createInterface({ input: gzip, crlfDelay: Infinity });
  const byPhase = new Map(phases.map((phase) => [phase.id, { ...bucket(), plan: phase, cases: new Map() }]));
  const timed = [];
  const verified = [];
  try {
    for await (const line of lines) {
      const point = JSON.parse(line);
      if (point.type !== "Point") continue;
      const { metric, data: { value, time, tags } } = point;
      const phase = byPhase.get(tags?.phase ?? tags?.scenario);
      if (!phase) continue; // setup requests belong to preflight, outside the measured load.
      if (metric === "dropped_iterations") {
        phase.dropped += value;
        continue;
      }
      if (!["scheduled_requests", "http_req_duration", "response_contract", "verified_duration"].includes(metric)) continue;
      const key = `${tags.name}/${tags.device}`;
      const entry = metricBucket(phase.cases, key, () => ({
        ...bucket(), id: tags.name, device: tags.device, kind: tags.kind,
      }));
      if (metric === "scheduled_requests") {
        phase.requests += value;
        entry.requests += value;
      }
      if (metric === "response_contract" && !value) {
        phase.failures += 1;
        entry.failures += 1;
      }
      if (metric === "http_req_duration") {
        const status = tags.status ?? "0";
        for (const target of [phase, entry]) {
          target.statuses[status] = (target.statuses[status] ?? 0) + 1;
        }
        timed.push({ time: Date.parse(time), phase: phase.plan.id });
      }
      if (metric === "verified_duration") {
        phase.samples.push(value);
        entry.samples.push(value);
        verified.push({ time: Date.parse(time), phase: phase.plan.id, ms: value });
      }
    }
  } finally {
    input.destroy();
    gzip.destroy();
  }
  const summaries = [...byPhase.values()].map((entry) => {
    const phase = {
      ...entry.plan, ...describe(entry, entry.plan.seconds),
      cases: [...entry.cases.values()].map((sample) => ({
        id: sample.id, device: sample.device, kind: sample.kind, ...describe(sample, entry.plan.seconds),
      })),
    };
    return { ...phase, verdict: phaseVerdict(phase, profile) };
  });

  const start = timed.reduce((earliest, point) => Math.min(earliest, point.time), Infinity);
  const starts = byPhase.get("warmup");
  const warmP95 = starts ? percentile(starts.samples, 0.95) : null;
  const trend = new Map();
  for (const point of timed) {
    const second = Math.floor((point.time - start) / 1000);
    const bin = metricBucket(trend, second, () => ({ second, requests: 0, samples: [] }));
    bin.requests += 1;
  }
  for (const point of verified) {
    const second = Math.floor((point.time - start) / 1000);
    metricBucket(trend, second, () => ({ second, requests: 0, samples: [] })).samples.push(point.ms);
  }
  const points = [...trend.values()].sort((left, right) => left.second - right.second)
    .map(({ samples, ...bin }) => ({ ...bin, errors: Math.max(0, bin.requests - samples.length), p95Ms: percentile(samples, 0.95) }));
  const peakPlan = phases.find((phase) => phase.id === "peak");
  const recoveryPlan = phases.find((phase) => phase.id === "recovery");
  function observedWindow(id, match) {
    const entries = timed.filter((point) => point.phase === id);
    if (entries.length === 0) return null;
    const bounds = entries.reduce(([min, max], point) => [Math.min(min, point.time), Math.max(max, point.time)], [Infinity, 0]);
    for (let end = bounds[0] + 10_000; end <= bounds[1]; end += 1000) {
      const window = entries.filter((point) => point.time > end - 10_000 && point.time <= end);
      const passed = verified.filter((point) => point.phase === id && point.time > end - 10_000 && point.time <= end);
      if (match(window, passed)) return Math.round((end - start) / 1000);
    }
    return null;
  }
  const peakAt = observedWindow("peak", (_window, passed) => passed.length >= peakPlan.to * 10 * 0.95);
  const recoveredAt = warmP95 === null ? null : observedWindow("recovery", (window, passed) => passed.length >= recoveryPlan.to * 8 &&
    (window.length - passed.length) / window.length <= limits.errorRate &&
    percentile(passed.map((point) => point.ms), 0.95) <= Math.max(warmP95 * 1.25, warmP95 + 75));

  return {
    phases: summaries,
    trend: points,
    peakAt,
    recoveredAfter: recoveredAt === null ? null : Math.max(0, recoveredAt - recoveryPlan.start),
    firstFailure: summaries.find((phase) => phase.check && phase.verdict === "fail")?.id ?? null,
    highestPassedRps: Math.max(0, ...summaries.filter((phase) => phase.check && phase.verdict === "pass").map((phase) => phase.to)),
  };
}

export function compareBaseline(summary, baseline) {
  const reasons = ["fixture", "month", "anchor", "profile", "entrypoint", "casesHash", "environment"].filter(
    (key) => JSON.stringify(summary.config[key]) !== JSON.stringify(baseline.config?.[key]),
  );
  if (reasons.length) return { comparable: false, reasons, regressions: [] };
  const changes = [];
  for (const phase of summary.phases.filter((candidate) => candidate.check)) {
    const previous = baseline.phases?.find((candidate) => candidate.id === phase.id);
    if (phase.verdict === "inconclusive" || previous?.verdict === "inconclusive") continue;
    for (const entry of phase.cases) {
      const before = previous?.cases.find((candidate) => candidate.id === entry.id && candidate.device === entry.device);
      if (!before || Math.min(before.responses, entry.responses) < limits.minimumSamples || before.p95Ms === 0) continue;
      const increaseMs = entry.p95Ms - before.p95Ms;
      const relative = increaseMs / before.p95Ms;
      changes.push({
        phase: phase.id, id: entry.id, device: entry.device, beforeMs: before.p95Ms, afterMs: entry.p95Ms,
        increaseMs, relative, regression: increaseMs >= limits.absoluteRegressionMs && relative >= limits.relativeRegression,
      });
    }
  }
  return { comparable: changes.length > 0, reasons: changes.length ? [] : ["insufficient samples"], changes, regressions: changes.filter((change) => change.regression) };
}

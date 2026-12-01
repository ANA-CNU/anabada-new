import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { performanceStage, verifyFixture } from "./performance-stage.mjs";
import { assertCases, cases, makeSchedule } from "../performance/cases.mjs";
import { getPhases } from "../performance/profiles.mjs";
import { budgetBreaches, compareBaseline, phaseVerdict, readWorkload } from "../performance/results.mjs";
import { sqlChanges } from "../performance/stage.mjs";
import { renderReport } from "../performance/report.mjs";

test("validates synthetic data and applies the same workload mix on every run", () => {
  const values = Object.values(performanceStage.counts);
  assert.equal(verifyFixture([performanceStage.fixture, ...values, "2026-12", "1796140800"].join("\t")).counts.solves, 200000);
  assert.throws(() => verifyFixture([performanceStage.fixture, 1000, 180, 100000, 2000, "2026-12", "1796140800"].join("\t")), /incomplete/u);
  assert.throws(() => assertCases([{ ...cases[0], path: "//outside.invalid" }]), /Invalid/u);
  const schedule = makeSchedule(assertCases(cases));
  const count = (id, device) => schedule.filter((item) => item.entry.id === id && (!device || item.device === device)).length;
  assert.equal(count("ranking"), cases[0].weight * 2);
  assert.equal(count("activity", "desktop"), count("activity", "mobile"));
  assert.deepEqual(schedule, makeSchedule(cases));
  assert.ok(schedule.slice(0, 40).some(({ entry }) => entry.id === "profile"));
});

test("aggregates real k6 metric shapes and keeps bad HTTP 200 samples out of latency percentiles", async () => {
  const directory = mkdtempSync(join(tmpdir(), "anabada-load-result-"));
  const path = join(directory, "metrics.json.gz");
  const point = (metric, value, phase, time) => ({
    type: "Point", metric, data: { value, time, tags: { phase, name: "candidate", device: "server", kind: "api", status: "200" } },
  });
  try {
    const time = "2026-12-01T00:00:00Z";
    writeFileSync(path, gzipSync([
      point("scheduled_requests", 1, "preflight", time),
      point("scheduled_requests", 1, "peak", time),
      point("scheduled_requests", 1, "peak", time),
      point("http_req_duration", 2, "peak", time),
      point("http_req_duration", 5010, "peak", time),
      point("verified_duration", 2, "peak", time),
      point("response_contract", 0, "peak", time),
      point("dropped_iterations", 3, "peak", time),
    ].map((value) => JSON.stringify(value)).join("\n")));
    const result = await readWorkload(path, getPhases("quick"), "quick");
    const peak = result.phases.find(({ id }) => id === "peak");
    assert.equal(peak.requests, 2);
    assert.equal(peak.responses, 1);
    assert.equal(peak.failures, 1);
    assert.equal(peak.p95Ms, 2);
    assert.equal(peak.dropped, 3);
    assert.equal(peak.verdict, "inconclusive");
    assert.equal(result.peakAt, null);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("fails slow held stages and flags a reproducible per-route regression", () => {
  const phase = (p95Ms) => ({
    id: "peak", check: true, responses: 55, dropped: 0, errorRate: 0, verdict: "pass",
    cases: [{ id: "candidate", device: "server", kind: "api", responses: 55, errorRate: 0, p95Ms }],
  });
  const config = { fixture: "load-perf-v1", month: "2026-12", profile: "standard", environment: { dockerCpus: 6 } };
  assert.equal(phaseVerdict(phase(501), "standard"), "fail");
  assert.equal(budgetBreaches([{ ...phase(501), verdict: "inconclusive", dropped: 1 }])[0]?.budgetMs, 500);
  assert.equal(phaseVerdict(phase(400), "standard"), "pass");
  const baseline = { config, phases: [phase(200)] };
  const current = { config, phases: [phase(300)] };
  assert.equal(compareBaseline(current, baseline).regressions[0]?.increaseMs, 100);
  assert.equal(compareBaseline({ ...current, config: { ...config, month: "2027-01" } }, baseline).comparable, false);
  assert.deepEqual(compareBaseline({ config, phases: [phase(260)] }, baseline).regressions, []);
});

test("reports SQL deltas and escapes SQL text in the standalone HTML report", () => {
  const row = { digest: "one", sql: "<script>", calls: 3, totalMs: 10, rowsExamined: 20 };
  const diff = sqlChanges([row], [{ ...row, calls: 5, totalMs: 30, rowsExamined: 120 }]);
  assert.equal(diff[0].rowsPerCall, 50);
  assert.equal(sqlChanges(null, [row]), null);
  const html = renderReport({
    config: {}, phases: [], trend: [], peakAt: null, recoveredAfter: null, errors: [], sql: diff, resources: [], browser: [],
  });
  assert.match(html, /&lt;script&gt;/u);
  assert.doesNotMatch(html, /<script>/u);
});

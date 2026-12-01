import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCpuClock, renderVerificationSvg } from "./verification-image.mjs";

const metadata = {
  source: { head: "a1b2c3d4e5f6", fingerprint: "06".repeat(32), matchesHead: false },
  sourceCheck: "unchanged",
  startedAt: "2026-12-02T09:30:17.000Z",
  host: {
    cpu: "CPU <model> & name",
    clock: "Not reported by the OS",
    resources: "15 logical CPUs / 48 GiB RAM",
    system: "macOS (Darwin 25.5.0) / arm64",
    runtime: "Node 22.22.3 / Bun 1.4.2",
  },
};

test("shows the executed suite, total duration, and the working-tree state", () => {
  const svg = renderVerificationSvg({
    ...metadata,
    suite: "auth",
    docker: "15 logical CPUs / 15.7 GiB RAM",
    steps: [{ name: "auth", status: "passed", durationMs: 1250 }],
  });

  assert.match(svg, /npm run test:auth/u);
  assert.match(svg, /1 of 1 stages passed/u);
  assert.match(svg, /1\.3 s total/u);
  assert.match(svg, /HEAD a1b2c3d4e5f6/u);
  assert.match(svg, /Local files differ from HEAD/u);
  assert.match(svg, /Source SHA-256/u);
  assert.ok(svg.includes(metadata.source.fingerprint));
  assert.match(svg, /Source unchanged at end/u);
  assert.match(svg, /CPU &lt;model&gt; &amp; name/u);
  assert.match(svg, /Not reported by the OS/u);
  assert.match(svg, /15 logical CPUs \/ 48 GiB RAM/u);
  assert.match(svg, /Docker engine[\s\S]*15 logical CPUs \/ 15\.7 GiB RAM/u);
  assert.doesNotMatch(svg, /Retry:/u);
});

test("distinguishes a failed step from steps that never ran", () => {
  const svg = renderVerificationSvg({
    ...metadata,
    suite: "all",
    steps: [
      { name: "auth", status: "passed", durationMs: 200 },
      { name: "unit", status: "failed", durationMs: 400 },
      { name: "static", status: "not-run" },
    ],
  });

  assert.match(svg, /1 of 3 stages passed/u);
  assert.match(svg, />FAILED<\/text>/u);
  assert.match(svg, /Unit tests[\s\S]*>Failed<\/text>/u);
  assert.match(svg, /Types and lint[\s\S]*>Not run<\/text>[\s\S]*>—<\/text>/u);
  assert.match(svg, /Retry: npm run test:step -- unit/u);
  assert.doesNotMatch(svg, /Docker engine/u);
});

test("formats reported CPU clock values and ignores unavailable readings", () => {
  assert.equal(formatCpuClock([0, NaN, -1]), "Not reported by the OS");
  assert.equal(formatCpuClock([2400, 2400]), "2.40 GHz (OS reported)");
  assert.equal(formatCpuClock([0, 1800, 3700]), "1.80–3.70 GHz (OS reported)");
});

test("marks a passing run as unverified when the source changes", () => {
  const svg = renderVerificationSvg({
    ...metadata,
    suite: "auth",
    sourceCheck: "changed",
    steps: [{ name: "auth", status: "passed", durationMs: 200 }],
  });

  assert.match(svg, />UNVERIFIED<\/text>/u);
  assert.match(svg, /Source changed during tests/u);
  assert.match(svg, /1 of 1 stages passed/u);
});

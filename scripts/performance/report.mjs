import { percentile } from "./results.mjs";

const escape = (value) => String(value ?? "—").replace(/[&<>"']/gu, (character) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]
));
const number = (value, digits = 1) => Number.isFinite(value) ? value.toFixed(digits) : "—";
const percent = (value) => Number.isFinite(value) ? `${number(value * 100)}%` : "—";

function table(headers, rows) {
  return `<div class="table"><table><thead><tr>${headers.map((heading) => `<th scope="col">${escape(heading)}</th>`).join("")}</tr></thead><tbody>${
    rows.length ? rows.map((row) => `<tr>${row.map((cell, index) => index === 0
      ? `<th scope="row">${escape(cell)}</th>` : `<td>${escape(cell)}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${headers.length}">No measurements</td></tr>`
  }</tbody></table></div>`;
}

function browserRows(samples) {
  const groups = new Map();
  for (const sample of samples) {
    const key = `${sample.case} / ${sample.device} / ${sample.phase}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(sample);
  }
  return [...groups].map(([key, entries]) => [
    key, entries.filter((entry) => !entry.error).length, ...["ttfbMs", "fcpMs", "lcpMs", "readyMs"].map(
      (metric) => number(percentile(entries.map((entry) => entry[metric]).filter(Number.isFinite), 0.5)),
    ), entries.filter((entry) => entry.error).map((entry) => entry.error).join(" · ") || "—",
  ]);
}

function resourcesRows(points) {
  const byService = new Map();
  for (const sample of points.flatMap((point) => point.samples ?? [])) {
    if (!byService.has(sample.service)) byService.set(sample.service, []);
    byService.get(sample.service).push(sample);
  }
  return [...byService].map(([service, samples]) => {
    const peak = samples.reduce((maximum, item) => item.memoryPercent > maximum.memoryPercent ? item : maximum);
    return [service, samples.length, `${number(Math.max(...samples.map((item) => item.cpuPercent)))}%`, peak.memory, `${number(peak.memoryPercent)}%`];
  });
}

export function renderReport(summary) {
  const { config } = summary;
  const high = Math.max(1, ...summary.trend.map((point) => point.requests));
  const chart = summary.trend.map((point) => `<span style="--height:${Math.round(point.requests / high * 100)}%" title="${
    escape(`${point.second}s · ${point.requests} responses · p95 ${number(point.p95Ms)}ms · ${point.errors} errors`)
  }"></span>`).join("");
  const configLabel = `${config.fixture} · ${config.profile} · ${config.entrypoint} · ${config.month}`;
  const comparison = summary.comparison;
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ANABADA load test</title>
<style>
:root{color-scheme:light dark;font:15px/1.5 system-ui,sans-serif;--line:color-mix(in srgb,CanvasText 18%,Canvas);--trace:#287dcc}
body{max-width:78rem;margin:0 auto;padding:1.5rem}h1{margin:0;font-size:2rem}h2{margin:2rem 0 .65rem;font-size:1.25rem}
p{margin:.5rem 0}dl{display:flex;flex-wrap:wrap;gap:.8rem 1.2rem;margin:1.1rem 0}dl div{border:1px solid var(--line);border-radius:.5rem;padding:.55rem .8rem}
dt{font-size:.85rem}dd{margin:0;font-size:1.18rem;font-weight:650}.table{overflow:auto;border:1px solid var(--line);border-radius:.5rem}
table{width:100%;border-collapse:collapse;text-align:left;font-variant-numeric:tabular-nums}td,th{padding:.5rem .75rem;border-bottom:1px solid var(--line);vertical-align:top}
thead th{background:color-mix(in srgb,CanvasText 5%,Canvas);white-space:nowrap}tbody th{font-weight:500}tr:last-child td{border-bottom:0}.chart{display:flex;align-items:end;gap:1px;height:6rem;border-bottom:1px solid var(--line)}.chart span{flex:1;height:var(--height);background:var(--trace)}
details{margin-top:.75rem}summary{cursor:pointer}
</style><body>
<h1>ANABADA load test</h1><p>${escape(configLabel)} · <time>${escape(summary.createdAt)}</time> · revision ${escape(summary.revision)}</p>
<dl>
<div><dt>Result</dt><dd>${escape(summary.verdict)}</dd></div><div><dt>Highest passing target</dt><dd>${summary.highestPassedRps} RPS</dd></div>
<div><dt>Confirmed peak</dt><dd>${summary.peakAt === null ? "Not observed" : `${summary.peakAt}s`}</dd></div>
<div><dt>Recovery after ramp-down</dt><dd>${summary.recoveredAfter === null ? "Not observed" : `${summary.recoveredAfter}s`}</dd></div>
<div><dt>First failing stage</dt><dd>${escape(summary.firstFailure)}</dd></div></dl>
${summary.errors.length ? `<ul>${summary.errors.map((error) => `<li>${escape(error)}</li>`).join("")}</ul>` : ""}
<h2>Request timeline</h2><p>Responses per second · highest observed second ${summary.trend.length ? high : 0}</p>
<div class="chart" role="img" aria-label="Responses per second across the test">${chart}</div>
<h2>Load stages</h2>
${table(["Stage", "Target RPS", "Started RPS", "Successful RPS", "Failures", "Dropped", "p50 ms", "p95 ms", "p99 ms", "Result"], summary.phases.map(
  (phase) => [phase.id, phase.to, number(phase.rps), number(phase.successfulRps), phase.failures, phase.dropped, number(phase.p50Ms), number(phase.p95Ms), number(phase.p99Ms), phase.check ? phase.verdict : "warm-up / transition"],
))}
${summary.breaches?.length ? `<h2>Routes exceeding the latency budget</h2>${table(["Stage / route", "p95 ms", "Budget ms", "Samples"], summary.breaches.map(
  (entry) => [`${entry.phase} / ${entry.id} / ${entry.device}`, number(entry.p95Ms), entry.budgetMs, entry.responses],
))}` : ""}
<details><summary>Per-route timings and status codes</summary>
${table(["Stage / route", "Requests", "Error rate", "p50 ms", "p95 ms", "p99 ms", "Status counts"], summary.phases.flatMap((phase) => phase.cases.map(
  (entry) => [`${phase.id} / ${entry.id} / ${entry.device}`, entry.requests, percent(entry.errorRate), number(entry.p50Ms), number(entry.p95Ms), number(entry.p99Ms),
    Object.entries(entry.statuses).map(([status, count]) => `${status}: ${count}`).join(", ")],
)))}</details>
<h2>Baseline comparison</h2>
${!comparison ? "<p>Supply a previous summary.json with --baseline to compare results.</p>" : !comparison.comparable
    ? `<p>Comparison unavailable · ${escape(comparison.reasons.join(", "))}</p>`
    : table(["Stage / route", "Before p95", "After p95", "Change", "Result"], comparison.changes.map((row) => [
      `${row.phase} / ${row.id} / ${row.device}`, number(row.beforeMs), number(row.afterMs), percent(row.relative), row.regression ? "Regression" : "Within threshold",
    ]))}
<h2>Browser navigation</h2><p>Median laboratory measurements in milliseconds from fresh browser contexts. Content ready measures the configured page landmark.</p>
${table(["Page / device / phase", "Samples", "TTFB", "FCP", "LCP", "Content ready", "Measurement errors"], browserRows(summary.browser))}
<h2>SQL statement digests</h2>
${summary.sql === null ? "<p>Performance Schema measurements unavailable.</p>" : table(
  ["Normalized statement", "Calls", "Total ms", "Rows examined", "Rows per call"], summary.sql.slice(0, 20).map(
    (row) => [row.sql, row.calls, number(row.totalMs), row.rowsExamined, number(row.rowsPerCall)],
  ),
)}
<h2>Stage container resources</h2>
${table(["Service", "Samples", "Peak CPU", "Peak memory", "Peak memory %"], resourcesRows(summary.resources))}
</body></html>`;
}

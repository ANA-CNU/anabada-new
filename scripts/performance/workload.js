import http from "k6/http";
import exec from "k6/execution";
import { Counter, Rate, Trend } from "k6/metrics";
import { assertCases, cases, makeSchedule, matchesData, mobileUserAgent } from "./cases.mjs";
import { getPhases } from "./profiles.mjs";

const origin = "http://bada-nginx";
const entries = assertCases(cases).filter((entry) => !__ENV.LOAD_CASE || entry.id === __ENV.LOAD_CASE);
const schedule = makeSchedule(entries);
const contract = new Rate("response_contract");
const requested = new Counter("scheduled_requests");
const validDuration = new Trend("verified_duration", true);
const thresholds = { response_contract: ["rate>=0.99"] };

function request(entry, phase, device) {
  const tags = { name: entry.id, phase, kind: entry.kind, device };
  requested.add(1, tags);
  const response = http.get(origin + entry.path, {
    tags, redirects: 0, timeout: "10s",
    headers: device === "mobile" ? { "User-Agent": mobileUserAgent } : {},
  });
  let valid = false;
  if (response.status === 200) {
    if (entry.kind === "page") {
      valid = typeof response.body === "string" && response.body.includes(entry.text);
    } else {
      try {
        const body = response.json();
        valid = body?.success !== false && matchesData(body?.data, entry.data);
      } catch {
        valid = false;
      }
    }
  }
  contract.add(valid, tags);
  if (valid) validDuration.add(response.timings.duration, tags);
  return valid;
}

export const options = {
  systemTags: ["status", "name", "scenario", "error_code", "expected_response"],
  thresholds,
  scenarios: Object.fromEntries(getPhases(__ENV.LOAD_PROFILE).map((phase) => [
    phase.id,
    {
      executor: "ramping-arrival-rate", startRate: phase.from, timeUnit: "1s",
      startTime: `${phase.start}s`, stages: [{ target: phase.to, duration: `${phase.seconds}s` }],
      preAllocatedVUs: Math.max(4, phase.to), maxVUs: Math.max(12, phase.to * 3),
      gracefulStop: "10s", tags: { phase: phase.id },
    },
  ])),
};

export function setup() {
  if (!entries.length) throw new Error("No performance cases selected.");
  for (const entry of entries) {
    for (const device of entry.devices ?? ["server"]) {
      if (!request(entry, "preflight", device)) throw new Error(`Preflight failed: ${entry.id} (${device})`);
    }
  }
}

export default function () {
  const iteration = exec.scenario.iterationInTest;
  const phase = exec.scenario.name;
  if (iteration === 0) console.log(`ANABADA_PHASE ${phase}`);
  const { entry, device } = schedule[iteration % schedule.length];
  request(entry, phase, device);
}

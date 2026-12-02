// Each k6 iteration selects exactly one entry. Weights are relative to the entire mix.
export const cases = [
  { id: "ranking", path: "/api/v2/ranking/bias", kind: "api", weight: 18, data: "nonempty-array" },
  { id: "recent-solves", path: "/api/statistics/recently-solved?page=1&limit=20", kind: "api", weight: 15, data: "nonempty-array" },
  { id: "recent-solves-deep", path: "/api/statistics/recently-solved?page=50&limit=20", kind: "api", weight: 10, data: "nonempty-array" },
  { id: "hardest-solve", path: "/api/statistics/hardest-solve", kind: "api", weight: 5, data: "nullable-object" },
  { id: "member-month", path: "/api/user/200001/monthly-summary", kind: "api", weight: 10, data: "object" },
  { id: "ongoing-events", path: "/api/events/ongoing", kind: "api", weight: 5, data: "array" },
  { id: "home", path: "/", kind: "page", weight: 16, text: "ANABADA.", ready: "perf1000", devices: ["desktop", "mobile"] },
  { id: "ranking-mobile", path: "/ranking", kind: "page", weight: 8, text: "월간 랭킹", ready: "perf1000", devices: ["mobile"] },
  { id: "activity", path: "/activity", kind: "page", weight: 5, text: "최근 푼 문제", ready: "성능 문제", devices: ["desktop", "mobile"] },
  { id: "board", path: "/board", kind: "page", weight: 4, text: "블로그", ready: "Performance ", devices: ["desktop", "mobile"] },
  { id: "board-search", path: "/board?q=Graph", kind: "page", weight: 3, text: "블로그", ready: "Performance Graph", devices: ["desktop", "mobile"] },
  { id: "contest", path: "/contest", kind: "page", weight: 3, text: "SW-IT Contest", ready: "SW-IT Contest", devices: ["desktop", "mobile"] },
  { id: "profile", path: "/user/200001", kind: "page", weight: 3, text: "성능 회원 0001", ready: "성능 회원 0001", deviceReady: { desktop: "perf0001" }, devices: ["desktop", "mobile"] },
];

export const mobileUserAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

export function assertCases(entries) {
  const ids = new Set();
  for (const entry of entries) {
    if (!/^[a-z][a-z0-9-]+$/u.test(entry.id) || ids.has(entry.id) ||
      !entry.path.startsWith("/") || entry.path.startsWith("//") || entry.path.includes("\\") ||
      /[\r\n]/u.test(entry.path) || !Number.isInteger(entry.weight) || entry.weight < 1) {
      throw new Error(`Invalid performance case: ${entry.id}`);
    }
    if (entry.kind === "api" ? !["array", "nonempty-array", "object", "nullable-object"].includes(entry.data)
      : entry.kind !== "page" || !entry.text || !entry.ready || !entry.devices?.length ||
        entry.devices.some((device) => !["desktop", "mobile"].includes(device))) {
      throw new Error(`Missing response contract: ${entry.id}`);
    }
    ids.add(entry.id);
  }
  return entries;
}

export function matchesData(data, expected) {
  if (expected === "nullable-object" && data === null) return true;
  if (expected === "object" || expected === "nullable-object") return data !== null && typeof data === "object" && !Array.isArray(data);
  return Array.isArray(data) && (expected !== "nonempty-array" || data.length > 0);
}

export function makeSchedule(entries) {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  const weighted = entries.map((entry) => ({ entry, credit: 0, count: 0 }));
  // Spread each route across the cycle so short windows also exercise lower-weight cases.
  return Array.from({ length: total * 2 }, () => {
    for (const item of weighted) item.credit += item.entry.weight;
    const next = weighted.reduce((best, item) => item.credit > best.credit ? item : best);
    next.credit -= total;
    const devices = next.entry.devices ?? ["server"];
    return { entry: next.entry, device: devices[next.count++ % devices.length] };
  });
}

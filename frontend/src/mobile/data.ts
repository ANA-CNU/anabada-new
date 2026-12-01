import "server-only";
import { loadRanking, loadRecentSolves, loadTotalProblems } from "@/home/server-data";

export type MobileRankingEntry = Awaited<ReturnType<typeof loadRanking>>[number];
export type MobileSolve = Awaited<ReturnType<typeof loadRecentSolves>>["entries"][number];

function latestByMember(entries: readonly MobileSolve[], limit: number) {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.size >= limit || seen.has(entry.jungol_name)) return false;
    seen.add(entry.jungol_name);
    return true;
  });
}

export function loadMobileHome() {
  return {
    ranking: loadRanking().then((entries) => entries.slice(0, 3)).catch(() => null),
    solves: loadRecentSolves({ page: 1, limit: 100 }).then(({ entries }) => latestByMember(entries, 8)).catch(() => null),
    total: loadTotalProblems().catch(() => null),
  };
}

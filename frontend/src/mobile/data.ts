import "server-only";
import { z } from "zod";
import { rankingResponse, recentProblemResponse } from "@/home/api-schemas";
import { parseMonthlyDrawResponse } from "@/home/components/monthly-draw/data";
import { backendJson } from "@/server/backend";

type RankingResponse = z.infer<typeof rankingResponse>;
type RecentResponse = z.infer<typeof recentProblemResponse>;

export type MobileRankingEntry = RankingResponse["data"][number];
export type MobileSolve = RecentResponse["data"][number];

const totalResponse = z.object({ data: z.object({ total_problems: z.number().int().nonnegative() }) });

export async function loadMobileRanking() {
  const response = await backendJson<unknown>("/api/v2/ranking/bias");
  return rankingResponse.parse(response).data;
}

export async function loadMobileMonthlyDraw() {
  return parseMonthlyDrawResponse(await backendJson<unknown>("/api/ranking/selected-month-board"));
}

export async function loadRecentSolves(page: number, limit: number) {
  const response = await backendJson<unknown>(`/api/statistics/recently-solved?page=${page}&limit=${limit}`);
  const { data, summary } = recentProblemResponse.parse(response);
  return { entries: data, hasMore: summary?.has_more ?? data.length === limit };
}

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
    ranking: loadMobileRanking().then((entries) => entries.slice(0, 3)).catch(() => null),
    solves: loadRecentSolves(1, 100).then(({ entries }) => latestByMember(entries, 8)).catch(() => null),
    total: backendJson<unknown>("/api/statistics/total-problems")
      .then((body) => totalResponse.parse(body).data.total_problems)
      .catch(() => null),
  };
}

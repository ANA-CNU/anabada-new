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

export async function loadMobileHome() {
  const [ranking, solves, total] = await Promise.allSettled([
    loadMobileRanking(),
    backendJson<unknown>("/api/statistics/recently-solved").then((body) => recentProblemResponse.parse(body).data),
    backendJson<unknown>("/api/statistics/total-problems").then((body) => totalResponse.parse(body).data.total_problems),
  ]);

  return {
    ranking: ranking.status === "fulfilled" ? ranking.value.slice(0, 3) : null,
    solves: solves.status === "fulfilled" ? solves.value.slice(0, 5) : null,
    total: total.status === "fulfilled" ? total.value : null,
    capturedAt: Date.now(),
  };
}

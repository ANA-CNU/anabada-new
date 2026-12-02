import "server-only";
import { z } from "zod";
import { backendJson } from "@/server/backend";
import { parseMonthlyDrawResponse } from "./components/monthly-draw/data";
import { parseUpdateTime, type UpdateTime } from "./update-time";
import {
  rankingResponse, recentScoreResponse, recentProblemResponse, monthlyResponse,
  userResponse, scoreSchema, problemsSchema, ranksSchema, summaryResponse, homeEventResponse, hardestSolveResponse,
} from "./api-schemas";

const totalResponse = z.object({ data: z.object({ total_problems: z.number().int().nonnegative() }) });

export async function loadRanking() {
  return rankingResponse.parse(await backendJson<unknown>("/api/v2/ranking/bias")).data;
}

export async function loadMonthlyDraw() {
  return parseMonthlyDrawResponse(await backendJson<unknown>("/api/ranking/selected-month-board"));
}

export async function loadTotalProblems() {
  return totalResponse.parse(await backendJson<unknown>("/api/statistics/total-problems")).data.total_problems;
}

export async function loadRecentSolves(pagination?: { readonly page: number; readonly limit: number }) {
  const query = pagination ? `?page=${pagination.page}&limit=${pagination.limit}` : "";
  const { data, summary } = recentProblemResponse.parse(await backendJson<unknown>(`/api/statistics/recently-solved${query}`));
  return { entries: data, hasMore: summary?.has_more ?? data.length === pagination?.limit };
}

export type RecentSolve = Awaited<ReturnType<typeof loadRecentSolves>>["entries"][number];

export async function loadHardestSolve() {
  return hardestSolveResponse.parse(await backendJson<unknown>("/api/statistics/hardest-solve")).data;
}

export type HardestSolve = NonNullable<Awaited<ReturnType<typeof loadHardestSolve>>>;

export async function loadHomeEventList(status: "ongoing" | "past") {
  const response = await backendJson<unknown>(`/api/events/${status}`);
  return homeEventResponse.parse(response).data;
}

export async function loadDashboard() {
  const [ranking, scores, monthly, initialUpdateTime] = await Promise.all([
    loadRanking(),
    backendJson<unknown>("/api/statistics/recently-score?page=1&limit=10").then(value => recentScoreResponse.parse(value)),
    backendJson<unknown>("/api/ranking/monthly-solved").then(value => monthlyResponse.parse(value)),
    backendJson<unknown>("/api/board/recently-date")
      .then(value => parseUpdateTime(value, Date.now()))
      .catch((): UpdateTime => ({ kind: "error" })),
  ]);
  return {
    initialRanking: ranking,
    initialUpdateTime,
    initialActivity: {
      capturedAt: Date.now(),
      scores: scores.data.map((entry, index) => ({ id: `1-${index}-${entry.id}-${entry.created_at}`, user: entry.display_name, reason: entry.desc ?? "", score: entry.bias, time: entry.created_at })),
      monthly: monthly.data.map((entry, index) => ({ id: String(index + 1), user: entry.display_name, problemCount: entry.solved, totalSolved: entry.total_solved })),
    },
  };
}

function fulfilled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

export async function loadProfile(id: string, historyLimit?: number) {
  const profile = userResponse.parse(await backendJson<unknown>(`/api/users/${encodeURIComponent(id)}`));
  const userId = profile.data.id;
  const historyQuery = historyLimit === undefined ? "" : `?limit=${historyLimit}`;
  const [scores, problems, ranks, monthly] = await Promise.allSettled([
    backendJson<unknown>(`/api/score_history/user/${userId}${historyQuery}`).then(value => scoreSchema.array().parse(value)),
    backendJson<unknown>(`/api/user/${userId}/problems${historyQuery}`).then(value => problemsSchema.parse(value)),
    backendJson<unknown>(`/api/board/user/${userId}/rank-history${historyQuery}`).then(value => ranksSchema.parse(value)),
    backendJson<unknown>(`/api/user/${userId}/monthly-summary`).then(value => summaryResponse.parse(value).data),
  ]);
  return {
    initialUser: profile.data,
    initialActivity: { scores: fulfilled(scores), problems: fulfilled(problems), ranks: fulfilled(ranks), monthly: fulfilled(monthly) },
  };
}

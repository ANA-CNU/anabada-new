import type { RecentSolve } from "@/home/server-data";
import { highestProblemTier, solveTime } from "./solve-details";

export const spotlightPoolSize = 30;
const spotlightSize = 3;
const recencyWindow = 48 * 60 * 60 * 1_000;

export function spotlightWeight(entry: RecentSolve, now: number) {
  const solvedAt = solveTime(entry);
  const age = solvedAt === null ? recencyWindow : Math.max(0, now - solvedAt);
  const agePenalty = 50 * Math.min(age / recencyWindow, 1);
  const level = entry.problem_tier ?? 0;
  const tier = level >= 1 && level <= highestProblemTier ? level : 0;
  const tierPenalty = 50 * (1 - tier / highestProblemTier);
  return Math.max(1, 100 - agePenalty - tierPenalty);
}

export function selectSpotlightSolves(entries: readonly RecentSolve[], now: number, random = Math.random) {
  const candidates = new Map<string, { readonly entry: RecentSolve; readonly weight: number }>();
  for (const entry of entries.slice(0, spotlightPoolSize)) {
    const handle = entry.jungol_name.toLowerCase();
    const weight = spotlightWeight(entry, now);
    if (weight > (candidates.get(handle)?.weight ?? 0)) candidates.set(handle, { entry, weight });
  }

  const pool = [...candidates.values()];
  const selected: RecentSolve[] = [];
  while (pool.length > 0 && selected.length < spotlightSize) {
    const total = pool.reduce((sum, candidate) => sum + candidate.weight, 0);
    let ticket = random() * total;
    const index = pool.findIndex(({ weight }) => {
      ticket -= weight;
      return ticket < 0;
    });
    const [picked] = pool.splice(index, 1);
    if (picked) selected.push(picked.entry);
  }
  return selected;
}

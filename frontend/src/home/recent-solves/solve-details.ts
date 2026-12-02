import type { RecentSolve } from "@/home/server-data";

const tierGroups = [
  { family: "bronze", label: "브론즈" },
  { family: "silver", label: "실버" },
  { family: "gold", label: "골드" },
  { family: "platinum", label: "플래티넘" },
  { family: "diamond", label: "다이아몬드" },
  { family: "ruby", label: "루비" },
] as const;

const steps = ["V", "IV", "III", "II", "I"] as const;
export const highestProblemTier = tierGroups.length * steps.length;
const legacyTimestamp = Date.parse("1970-01-01T00:00:01Z");

export function problemTier(level: RecentSolve["problem_tier"]) {
  const group = level == null ? undefined : tierGroups[Math.floor((level - 1) / 5)];
  if (group && level != null) {
    return { ...group, step: steps[(level - 1) % 5] };
  }
  return { family: "unrated", label: "미분류", step: undefined } as const;
}

export function problemTitle(entry: RecentSolve) {
  return entry.problem_name?.trim() || `백준 ${entry.problem}번`;
}

export function solveTime(entry: RecentSolve) {
  const timestamp = Date.parse(entry.submitted_at);
  return Number.isFinite(timestamp) && timestamp > legacyTimestamp ? timestamp : null;
}

export function formatRelativeSolveTime(timestamp: number, now: number) {
  const minutes = Math.floor((now - timestamp) / 60_000);
  if (minutes < 1) return "방금 전";
  if (minutes <= 300) return `${minutes}분 전`;
  return `${Math.floor(minutes / 60)}시간 전`;
}

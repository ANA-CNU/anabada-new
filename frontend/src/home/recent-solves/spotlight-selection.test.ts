import { expect, test } from "bun:test";
import type { RecentSolve } from "@/home/server-data";
import { problemTier } from "./solve-details";
import { selectSpotlightSolves, spotlightPoolSize, spotlightWeight } from "./spotlight-selection";

const now = Date.parse("2026-12-02T06:00:00Z");

function solve(handle: string, tier: number | null, hoursAgo = 0): RecentSolve {
  return {
    display_name: handle,
    jungol_name: handle,
    korean_name: null,
    problem: 1753,
    problem_name: "최단경로",
    problem_tier: tier,
    submitted_at: new Date(now - hoursAgo * 3_600_000).toISOString(),
  };
}

test("gives newer and harder solves larger ranges in the draw", () => {
  const bronze = solve("bronze", 1);
  const ruby = solve("ruby", 30);
  expect(spotlightWeight(ruby, now)).toBe(100);
  expect(spotlightWeight(ruby, now) - spotlightWeight(solve("ruby", 30, 24), now)).toBe(25);
  expect(spotlightWeight(solve("legacy", 100), now)).toBe(50);
  expect(spotlightWeight(solve("unrated", null, 72), now)).toBe(1);
  expect(selectSpotlightSolves([bronze, ruby], now, () => 0.4)[0]).toBe(ruby);
  expect(selectSpotlightSolves([bronze, ruby], now, () => 0.2)[0]).toBe(bronze);
});

test("treats level 31 as unrated for both display and selection", () => {
  expect(problemTier(31).family).toBe("unrated");
  expect(spotlightWeight(solve("unknown", 31), now)).toBe(spotlightWeight(solve("unrated", null), now));
});

test("draws one representative per handle and stops after three members", () => {
  const representative = solve("Member", 25, 1);
  const second = solve("second", 18);
  const third = solve("third", 12);
  const pool = [solve("member", 1), representative, second, third, solve("fourth", 5)];
  expect(selectSpotlightSolves(pool, now, () => 0)).toEqual([representative, second, third]);
  expect(selectSpotlightSolves(pool.slice(0, 2), now, () => 0)).toEqual([representative]);
  expect(selectSpotlightSolves([], now)).toEqual([]);
});

test("ignores entries beyond the thirty most recent and accepts old missing times", () => {
  const unknownTime = { ...solve("legacy", null), submitted_at: "1970-01-01T00:00:01Z" };
  const entries = Array.from({ length: spotlightPoolSize }, () => unknownTime);
  expect(selectSpotlightSolves([...entries, solve("outside", 30)], now, () => 0.99)).toEqual([unknownTime]);
});

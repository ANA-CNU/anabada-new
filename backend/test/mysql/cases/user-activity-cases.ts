import { expect } from "bun:test";
import type { MysqlTestContext } from "../context.js";
import { runUserMutationCases } from "./user-mutation-cases.js";
import { canonicalUserFields, userRequest } from "./user-test-support.js";

export async function runUserActivityCases(
  context: MysqlTestContext,
): Promise<void> {
  await context.seed();

  const all = await userRequest(context, "/api/users/all");
  expect(all.status).toBe(200);
  expect(await all.json()).toEqual({
    success: true,
    count: 3,
    data: [
      {
        id: 1,
        jungol_name: "alpha",
        korean_name: "가나다",
        corrects: 3,
        submissions: 4,
        solution: "1001",
        tier: 12,
        ignored: false,
        jungol_account_id: "9001",
        rank_wrong_count: 1,
      },
      {
        id: 2,
        jungol_name: "beta",
        korean_name: null,
        corrects: 2,
        submissions: 2,
        solution: "1002",
        tier: 8,
        ignored: false,
        jungol_account_id: "9002",
        rank_wrong_count: 0,
      },
      {
        id: 3,
        jungol_name: "ignored",
        korean_name: "무시",
        corrects: 1,
        submissions: 1,
        solution: "1003",
        tier: 1,
        ignored: true,
        jungol_account_id: "9003",
        rank_wrong_count: 0,
      },
    ],
    message: "전체 사용자 조회 성공",
  });

  const detail = await userRequest(context, "/api/users/1");
  expect(detail.status).toBe(200);
  const detailBody = await detail.json();
  expect(detailBody).toEqual({
    success: true,
    data: expect.objectContaining({ id: 1, jungol_name: "alpha" }),
  });
  expect(Object.keys(detailBody.data).sort()).toEqual([...canonicalUserFields]);
  expect(detailBody.data).not.toHaveProperty("name");
  expect(detailBody.data).not.toHaveProperty("kr_name");
  expect(detailBody.data).not.toHaveProperty("time");

  const search = await userRequest(context, "/api/user/search?q=%25");
  expect(search.status).toBe(200);
  expect(await search.json()).toEqual([]);

  const problems = await userRequest(context, "/api/user/1/problems");
  expect(problems.status).toBe(200);
  expect(await problems.json()).toEqual([
    {
      id: "101",
      user_id: 1,
      problem: 1000,
      problem_name: "현재월",
      problem_tier: 12,
      submitted_at: "2026-09-01T00:00:00.000Z",
      level: 12,
      repeatation: 0,
      verdict: "accepted",
      external_submission_id: "5001",
      score: 12.5,
    },
  ]);
  const limitedProblems = await userRequest(
    context,
    "/api/user/2/problems?limit=1",
  );
  expect(limitedProblems.status).toBe(200);
  expect(await limitedProblems.json()).toEqual([
    expect.objectContaining({ id: "103" }),
  ]);
  const invalidLimit = await userRequest(
    context,
    "/api/user/2/problems?limit=51",
  );
  expect(invalidLimit.status).toBe(400);

  const summary = await userRequest(context, "/api/user/1/monthly-summary");
  expect(summary.status).toBe(200);
  expect(await summary.json()).toEqual({
    data: {
      start_date: "2026-09-01",
      end_date: "2026-09-08",
      total_solved: 1,
      total_score: -1,
    },
  });

  // Given 무시 사용자의 정답 풀이
  // When 공개 최근 풀이 목록을 요청하면
  // Then 해당 활동도 노출된다.
  await context.rawPool.execute(
    "INSERT INTO problem (id, user_id, problem, problem_name, problem_tier, submitted_at, level, repeatation, verdict, external_submission_id, score) VALUES (107, 3, 3000, '무시 사용자 최근 해결', 1, '2026-09-03 00:00:00.000', 1, 0, 'accepted', 5007, NULL)",
  );
  const recent = await userRequest(
    context,
    "/api/statistics/recently-solved?limit=10",
  );
  expect(recent.status).toBe(200);
  expect(await recent.json()).toEqual({
    success: true,
    data: [
      {
        display_name: "ignored",
        jungol_name: "ignored",
        korean_name: "무시",
        problem: 3000,
        problem_name: "무시 사용자 최근 해결",
        problem_tier: 1,
        submitted_at: "2026-09-03T00:00:00.000Z",
      },
      {
        display_name: "alpha",
        jungol_name: "alpha",
        korean_name: "가나다",
        problem: 1000,
        problem_name: "현재월",
        problem_tier: 12,
        submitted_at: "2026-09-01T00:00:00.000Z",
      },
      {
        display_name: "beta",
        jungol_name: "beta",
        korean_name: null,
        problem: 2000,
        problem_name: "지난달",
        problem_tier: 8,
        submitted_at: "2026-08-15T00:00:00.000Z",
      },
      {
        display_name: "beta",
        jungol_name: "beta",
        korean_name: null,
        problem: 1970,
        problem_name: "요약 기준선",
        problem_tier: 0,
        submitted_at: "1970-01-01T00:00:00.000Z",
      },
    ],
    message: "최근 해결된 문제 페이지 1 조회 성공",
    summary: {
      count: 4,
      has_more: false,
      description: "중복 제거된 최근 해결된 문제 목록",
      order: "해결 시간 기준 내림차순",
    },
  });

  // Pagination keeps the requested page size and knows when the last page is full.
  const firstPage = await userRequest(
    context,
    "/api/statistics/recently-solved?limit=2",
  );
  expect(firstPage.status).toBe(200);
  expect(await firstPage.json()).toMatchObject({
    data: [{ problem: 3000 }, { problem: 1000 }],
    summary: { count: 2, has_more: true },
  });
  const secondPage = await userRequest(
    context,
    "/api/statistics/recently-solved?limit=2&page=2",
  );
  expect(secondPage.status).toBe(200);
  expect(await secondPage.json()).toMatchObject({
    data: [{ problem: 2000 }, { problem: 1970 }],
    summary: { count: 2, has_more: false },
  });

  await context.rawPool.execute(
    "INSERT INTO problem (id, user_id, problem, problem_name, problem_tier, submitted_at, level, repeatation, verdict, external_submission_id, score) VALUES (105, 2, 2001, 'KST 직전', 8, '2026-08-31 14:59:59.999', 8, 0, 'accepted', 5005, NULL), (106, 2, 2002, 'KST 시작', 8, '2026-08-31 15:00:00.000', 8, 0, 'accepted', 5006, NULL)",
  );
  const monthly = await userRequest(
    context,
    "/api/statistics/monthly-problems",
  );
  expect(monthly.status).toBe(200);
  expect(await monthly.json()).toEqual({
    success: true,
    data: [
      { date: "2025-10", solved_problem: 0 },
      { date: "2025-11", solved_problem: 0 },
      { date: "2025-12", solved_problem: 0 },
      { date: "2026-01", solved_problem: 0 },
      { date: "2026-02", solved_problem: 0 },
      { date: "2026-03", solved_problem: 0 },
      { date: "2026-04", solved_problem: 0 },
      { date: "2026-05", solved_problem: 0 },
      { date: "2026-06", solved_problem: 0 },
      { date: "2026-07", solved_problem: 0 },
      { date: "2026-08", solved_problem: 2 },
      { date: "2026-09", solved_problem: 3 },
    ],
    message: "월별 문제 해결 통계 조회 성공",
    summary: { total_months: 12, total_problems: 5, period: "최근 1년" },
  });

  const total = await userRequest(context, "/api/statistics/total-problems");
  expect(total.status).toBe(200);
  expect(await total.json()).toEqual({
    success: true,
    data: { total_problems: 6 },
    message: "전체 문제 수 조회 성공",
  });

  const daily = "/api/statistics/hardest-solve";
  expect(await (await userRequest(context, daily)).json()).toMatchObject({
    success: true,
    data: { day: "earlier", solve: { problem: 3000, problem_tier: 1 } },
  });
  await context.rawPool.execute(
    `INSERT INTO problem (id, user_id, problem, problem_tier, submitted_at, level, repeatation, verdict)
     VALUES (115, 1, 4098, 20, '2026-09-03 08:00:00.000', 20, 0, 'accepted'),
       (116, 2, 4099, 6, '2026-09-03 14:59:59.999', 6, 0, 'accepted'),
       (117, 2, 4199, 30, '2026-09-08 07:00:00.000', 30, 0, 'accepted')`,
  );
  expect(await (await userRequest(context, daily)).json()).toMatchObject({
    data: { day: "earlier", solve: { problem: 4098, problem_tier: 20 } },
  });
  await context.rawPool.execute(
    `INSERT INTO problem (id, user_id, problem, problem_tier, submitted_at, level, repeatation, verdict)
     VALUES (108, 1, 4100, 30, '2026-09-07 14:59:59.999', 30, 0, 'accepted'),
       (109, 1, 4101, 30, '2026-09-08 15:00:00.000', 30, 0, 'accepted'),
       (110, 2, 4102, 30, '2026-09-08 00:00:00.000', 30, 1, 'accepted')`,
  );
  expect(await (await userRequest(context, daily)).json()).toMatchObject({
    success: true,
    data: { day: "yesterday", solve: { problem: 4100, problem_tier: 30 } },
  });
  await context.rawPool.execute(
    `INSERT INTO problem (id, user_id, problem, problem_tier, submitted_at, level, repeatation, verdict)
     VALUES (111, 1, 4200, 31, '2026-09-08 01:00:00.000', 0, 0, 'accepted')`,
  );
  expect(await (await userRequest(context, daily)).json()).toMatchObject({
    data: { day: "today", solve: { problem: 4200 } },
  });
  await context.rawPool.execute(
    `INSERT INTO problem (id, user_id, problem, problem_tier, submitted_at, level, repeatation, verdict)
     VALUES (112, 1, 4201, 24, '2026-09-07 15:00:00.000', 24, 0, 'accepted')`,
  );
  expect(await (await userRequest(context, daily)).json()).toMatchObject({
    data: { day: "today", solve: { problem: 4201, problem_tier: 24 } },
  });
  await context.rawPool.execute(
    `INSERT INTO problem (id, user_id, problem, problem_tier, submitted_at, level, repeatation, verdict)
     VALUES (113, 2, 4201, 24, '2026-09-08 02:00:00.000', 24, 0, 'accepted'),
       (114, 2, 4202, 24, '2026-09-08 02:15:00.000', 24, 0, 'accepted')`,
  );
  const tied = await userRequest(context, daily);
  expect(tied.status).toBe(200);
  const tiedResult = await tied.json();
  expect(tiedResult).toMatchObject({
    data: { day: "today", solve: { problem_tier: 24 } },
  });
  expect([4201, 4202]).toContain(tiedResult.data.solve.problem);

  await context.rawPool.execute(
    "UPDATE problem SET submitted_at = '1970-01-01 00:00:01' WHERE verdict = 'accepted'",
  );
  expect(await (await userRequest(context, daily)).json()).toEqual({
    success: true,
    data: null,
  });

  await runUserMutationCases(context);
}

import { readFileSync } from "node:fs";

export const performanceStage = {
  project: "anabada-local-stage-perf",
  envFile: ".env.stage-perf",
  fixture: "load-perf-v1",
  origin: "http://bada-nginx",
  memberId: 200001,
  counts: { members: 1000, solves: 200000, scores: 100000, posts: 2000 },
};

export const inspectFixtureSql = `
SELECT IF(EXISTS (SELECT 1 FROM anabada.local_fixture_state WHERE name='${performanceStage.fixture}'), '${performanceStage.fixture}', 'missing'),
  (SELECT COUNT(*) FROM boj_bada.user WHERE id BETWEEN 200001 AND 201000),
  (SELECT COUNT(*) FROM boj_bada.problem WHERE id BETWEEN 2000001 AND 2200000),
  (SELECT COUNT(*) FROM boj_bada.score_history WHERE id BETWEEN 3000001 AND 3100000),
  (SELECT COUNT(*) FROM boj_bada.board_post WHERE id BETWEEN 'bada0000-0000-4000-8000-000000000001' AND 'bada0000-0000-4000-8000-000000002000'),
  DATE_FORMAT(UTC_TIMESTAMP() + INTERVAL 9 HOUR, '%Y-%m'),
  (SELECT UNIX_TIMESTAMP(created_at) FROM boj_bada.ranking_boards WHERE id = 4000002);
`;

export function verifyFixture(row) {
  const [fixture, members, solves, scores, posts, month, anchor] = row.split("\t");
  const counts = { members: Number(members), solves: Number(solves), scores: Number(scores), posts: Number(posts) };
  if (fixture !== performanceStage.fixture || !/^\d{4}-\d{2}$/u.test(month ?? "") || !/^\d+$/u.test(anchor ?? "")
    || Object.entries(performanceStage.counts).some(([key, value]) => counts[key] !== value)) {
    throw new Error("The stage fixture is missing or incomplete. Start it with npm run stage -- --dataset perf.");
  }
  return { fixture, counts, month, anchor };
}

export function createPerformanceSeedSql() {
  return readFileSync(new URL("../../seeds/performance.sql", import.meta.url), "utf8");
}

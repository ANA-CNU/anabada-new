import { z } from "zod";
import type { KstMonthBucket } from "../../time.js";
import type { DatabaseExecutor } from "../database-session.js";
import { sqlOperations } from "../database-session.js";
import {
  type MonthlySummaryDto,
  type ProblemDto,
  type RecentSolvedDto,
  monthlySummarySchema,
  problemDtoSchema,
  recentSolvedDtoSchema,
} from "./contracts.js";
import type { UserHandleColumn } from "./user-repository.js";

const operations = {
  userProblems: sqlOperations.activityUserProblems,
  recent: sqlOperations.activityRecent,
  hardest: sqlOperations.activityHardest,
  monthly: sqlOperations.activityMonthly,
  monthlyStats: sqlOperations.activityMonthlyStats,
  total: sqlOperations.activityTotal,
} as const;
const monthlyStatSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}$/),
  solved_problem: z.coerce.number().int().nonnegative(),
});
const totalSchema = z.object({
  total_problems: z.coerce.number().int().nonnegative(),
});
const legacySolvedAt = "1970-01-01 00:00:01";

export class ActivityRepository {
  constructor(
    private readonly database: DatabaseExecutor,
    private readonly handleColumn: UserHandleColumn = "jungol_name",
  ) {}
  async problemsForUser(
    userId: number,
    limit: number,
  ): Promise<readonly ProblemDto[]> {
    return this.database.select(
      operations.userProblems,
      "SELECT CAST(p.id AS CHAR) AS id, p.user_id, p.problem, p.problem_name, p.problem_tier, p.submitted_at, p.level, p.repeatation, p.verdict, CAST(p.external_submission_id AS CHAR) AS external_submission_id, p.score FROM problem p WHERE p.user_id = ? AND p.repeatation = 0 AND p.verdict = 'accepted' ORDER BY p.submitted_at DESC, p.id DESC LIMIT ?",
      [userId, limit],
      problemDtoSchema,
    );
  }
  async recentlySolved(
    limit: number,
    offset: number,
  ): Promise<readonly RecentSolvedDto[]> {
    return this.database.select(
      operations.recent,
      `SELECT u.${this.handleColumn} AS display_name, u.${this.handleColumn} AS jungol_name, u.korean_name, p.problem, p.problem_name, p.problem_tier, p.submitted_at FROM problem p JOIN user u ON p.user_id = u.id WHERE p.repeatation = 0 AND p.verdict = 'accepted' ORDER BY p.submitted_at DESC, p.id DESC LIMIT ? OFFSET ?`,
      [limit, offset],
      recentSolvedDtoSchema,
    );
  }
  async hardestSolve(now: Date): Promise<RecentSolvedDto | undefined> {
    return this.database.selectOne(
      operations.hardest,
      `WITH latest_day AS (
        SELECT p.submitted_at AS latest_solve,
          DATE(p.submitted_at + INTERVAL 9 HOUR) - INTERVAL 9 HOUR AS start_utc
        FROM problem p
        WHERE p.repeatation = 0 AND p.verdict = 'accepted'
          AND p.submitted_at > ? AND p.submitted_at <= ?
          AND EXISTS (SELECT 1 FROM user u WHERE u.id = p.user_id)
        ORDER BY p.submitted_at DESC LIMIT 1
      ), candidates AS (
        SELECT p.id, p.problem,
          CASE WHEN p.problem_tier BETWEEN 1 AND 30 THEN p.problem_tier ELSE 0 END AS difficulty
        FROM problem p
        WHERE p.repeatation = 0 AND p.verdict = 'accepted'
          AND p.submitted_at >= (SELECT start_utc FROM latest_day)
          AND p.submitted_at <= (SELECT latest_solve FROM latest_day)
          AND p.submitted_at > ?
          AND EXISTS (SELECT 1 FROM user u WHERE u.id = p.user_id)
      ), picked AS (
        SELECT MAX(id) AS solve_id FROM candidates
        GROUP BY difficulty, problem
        ORDER BY difficulty DESC, RAND() LIMIT 1
      )
      SELECT u.${this.handleColumn} AS display_name, u.${this.handleColumn} AS jungol_name, u.korean_name,
        p.problem, p.problem_name, p.problem_tier, p.submitted_at
      FROM picked JOIN problem p ON p.id = picked.solve_id JOIN user u ON u.id = p.user_id`,
      [legacySolvedAt, now, legacySolvedAt],
      recentSolvedDtoSchema,
    );
  }
  async monthlySummary(
    userId: number,
    start: Date,
    end: Date,
    startDate: string,
    endDate: string,
  ): Promise<MonthlySummaryDto> {
    const row = await this.database.selectOne(
      operations.monthly,
      "SELECT ? AS start_date, ? AS end_date, COUNT(p.id) AS total_solved, COALESCE((SELECT SUM(s.bias) FROM score_history s WHERE s.user_id = ? AND s.created_at >= ? AND s.created_at < ?), 0) AS total_score FROM problem p WHERE p.user_id = ? AND p.repeatation = 0 AND p.verdict = 'accepted' AND p.submitted_at >= ? AND p.submitted_at < ?",
      [startDate, endDate, userId, start, end, userId, start, end],
      monthlySummarySchema,
    );
    return (
      row ?? {
        start_date: startDate,
        end_date: endDate,
        total_solved: 0,
        total_score: 0,
      }
    );
  }
  async monthlyStats(
    buckets: readonly KstMonthBucket[],
  ): Promise<readonly z.output<typeof monthlyStatSchema>[]> {
    const bucketSql = buckets
      .map((_, index) =>
        index === 0
          ? "SELECT ? AS date, ? AS start_at, ? AS end_at"
          : "UNION ALL SELECT ?, ?, ?",
      )
      .join(" ");
    const values = buckets.flatMap((bucket) => [
      bucket.key,
      bucket.start,
      bucket.end,
    ]);
    return this.database.select(
      operations.monthlyStats,
      `SELECT buckets.date, COUNT(p.id) AS solved_problem FROM (${bucketSql}) AS buckets LEFT JOIN problem p ON p.repeatation = 0 AND p.verdict = 'accepted' AND p.submitted_at >= buckets.start_at AND p.submitted_at < buckets.end_at GROUP BY buckets.date, buckets.start_at ORDER BY buckets.start_at`,
      values,
      monthlyStatSchema,
    );
  }
  async totalProblems(): Promise<number> {
    return (
      (
        await this.database.selectOne(
          operations.total,
          "SELECT COUNT(*) AS total_problems FROM problem WHERE repeatation = 0 AND verdict = 'accepted'",
          [],
          totalSchema,
        )
      )?.total_problems ?? 0
    );
  }
}

import { Elysia } from "elysia";
import { z } from "zod";
import type { RecentSolvedDto } from "../../infrastructure/mysql/repositories/contracts.js";
import type { Clock, KstCalendar } from "../../infrastructure/time.js";
const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
export interface RecentSolvedService {
  recentlySolved(
    limit: number,
    offset: number,
  ): Promise<readonly RecentSolvedDto[]>;
  hardestSolve(now: Date): Promise<RecentSolvedDto | undefined>;
}
export const createActivityRoutes = ({
  service,
  calendar,
  clock,
}: {
  readonly service: RecentSolvedService;
  readonly calendar: KstCalendar;
  readonly clock: Clock;
}) =>
  new Elysia()
    .get("/api/statistics/recently-solved", async ({ query }) => {
      const parsed = querySchema.safeParse(query);
      if (!parsed.success)
        return new Response(
          JSON.stringify({ error: "유효하지 않은 페이지입니다." }),
          { status: 400 },
        );
      const { page, limit } = parsed.data;
      const rows = await service.recentlySolved(limit + 1, (page - 1) * limit);
      const data = rows.slice(0, limit);
      return {
        success: true,
        data,
        message: `최근 해결된 문제 페이지 ${page} 조회 성공`,
        summary: {
          count: data.length,
          has_more: rows.length > limit,
          description: "중복 제거된 최근 해결된 문제 목록",
          order: "해결 시간 기준 내림차순",
        },
      };
    })
    .get("/api/statistics/hardest-solve", async () => {
      const now = clock.now();
      const solve = await service.hardestSolve(now);
      if (!solve) return { success: true, data: null };
      const submittedAt = Date.parse(solve.submitted_at);
      const day =
        submittedAt >= calendar.dayStart(now).getTime()
          ? "today"
          : submittedAt >= calendar.dayStart(now, -1).getTime()
            ? "yesterday"
            : "earlier";
      return { success: true, data: { day, solve } };
    });

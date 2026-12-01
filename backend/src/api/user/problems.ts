import { Elysia } from "elysia";
import { z } from "zod";
import type { ProblemDto } from "../../infrastructure/mysql/repositories/contracts.js";
const idSchema = z.coerce.number().int().positive();
const limitSchema = z.coerce.number().int().min(1).max(50).default(50);
export interface UserProblemsService {
  findUser(id: number): Promise<unknown>;
  problemsForUser(id: number, limit: number): Promise<readonly ProblemDto[]>;
}
export const createUserProblemRoutes = (service: UserProblemsService) =>
  new Elysia().get("/api/user/:userId/problems", async ({ params, query }) => {
    const parsed = idSchema.safeParse(params.userId);
    if (!parsed.success)
      return new Response(
        JSON.stringify({ error: "유효한 사용자 ID가 필요합니다." }),
        { status: 400 },
      );
    const limit = limitSchema.safeParse(query.limit);
    if (!limit.success)
      return new Response(
        JSON.stringify({ error: "유효한 조회 개수가 필요합니다." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    if (!(await service.findUser(parsed.data)))
      return new Response(
        JSON.stringify({ error: "사용자를 찾을 수 없습니다." }),
        { status: 404 },
      );
    return service.problemsForUser(parsed.data, limit.data);
  });

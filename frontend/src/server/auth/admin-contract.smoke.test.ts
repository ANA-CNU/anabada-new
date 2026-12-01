import { afterAll, beforeAll, expect, mock, test } from "bun:test";
import { NextRequest } from "next/server";
import { z } from "zod";
import { exchangeIdentity } from "./provider";
import { createFakeProvider } from "./solved-ac.fixture";

mock.module("server-only", () => ({}));

// The harness supplies every connection setting before the real pool is loaded.
const settings = z.object({
	SMOKE_BASE_URL: z.string().url(),
	APP_ORIGIN: z.string().url(),
	JWT_SECRET: z.string().min(32),
	SOLVED_AC_CLIENT_ID: z.string().min(1),
	SOLVED_AC_CLIENT_SECRET: z.string().min(1),
	DB_HOST: z.literal("127.0.0.1"),
	DB_PORT: z.coerce.number().int().positive(),
	DB_USER: z.literal("root"),
	DB_PASSWORD: z.literal("browser-smoke-only"),
	DB_NAME: z.literal("boj_bada"),
}).parse(process.env);
const { db } = await import("../db");
const { bindExistingMember } = await import("./accounts");
const { handleCallback, startLogin } = await import("./handlers");
const { verifySession } = await import("./tokens");
const provider = createFakeProvider({
	clientId: settings.SOLVED_AC_CLIENT_ID,
	clientSecret: settings.SOLVED_AC_CLIENT_SECRET,
	redirectUri: `${settings.APP_ORIGIN}/auth/solved-ac/callback`,
});
const key = new TextEncoder().encode(settings.JWT_SECRET);
let adminCookie = "";
let memberCookie = "";

async function login(member: Readonly<{ userId: number; solvedAcId: number; handle: string }>) {
	Object.assign(provider.state, {
		id: member.solvedAcId,
		profileId: member.solvedAcId,
		handle: member.handle,
		bojHandle: member.handle,
	});
	const loginResponse = await startLogin();
	const authorization = new URL(loginResponse.headers.get("location") ?? "");
	provider.state.expectedChallenge = authorization.searchParams.get("code_challenge") ?? "";
	const response = await handleCallback(new NextRequest(
		`${provider.state.redirectUri}?code=provider-code&state=${authorization.searchParams.get("state")}`,
		{ headers: { cookie: `anabada_oauth=${loginResponse.cookies.get("anabada_oauth")?.value}` } },
	), {
		exchangeIdentity: (config, code, verifier) =>
			exchangeIdentity(config, code, verifier, provider.server.url.origin),
		bindExistingMember,
	});
	expect(response.status).toBe(303);
	const token = response.cookies.get("anabada_session")?.value ?? "";
	expect(await verifySession(token, key)).toEqual({
		userId: member.userId,
		solvedAcId: String(member.solvedAcId),
	});
	return `anabada_session=${token}`;
}

function get(path: string, cookie: string) {
	return fetch(`${settings.SMOKE_BASE_URL}${path}`, {
		headers: { cookie },
		redirect: "manual",
		signal: AbortSignal.timeout(15_000),
	});
}

beforeAll(async () => {
	adminCookie = await login({ userId: 1, solvedAcId: 7001, handle: "alpha" });
	memberCookie = await login({ userId: 2, solvedAcId: 7002, handle: "beta" });
});
afterAll(async () => {
	provider.server.stop(true);
	await db.end();
});

test("opens the production admin page with the real callback-issued admin cookie", async () => {
	// Given the seeded admin's real OAuth session.
	// When the cookie crosses Nginx into the production Next server.
	const response = await get("/admin", adminCookie);
	// Then server-side authorization permits the page.
	expect(response.status).toBe(200);
	expect(response.headers.get("content-type")).toContain("text/html");
	await response.text();
});

test("opens the backend admin API with the same callback-issued admin cookie", async () => {
	// Given the exact cookie used for the admin page.
	// When it crosses the Next API proxy and backend authorizer.
	const response = await get("/api/admin/ranking-boards", adminCookie);
	// Then the real backend returns seeded ranking boards.
	expect(response.status).toBe(200);
	expect(await response.json()).toMatchObject({ success: true, data: expect.any(Array) });
});

test("redirects a callback-authenticated member away from the admin page", async () => {
	// Given a registered member with no admin grant.
	// When requesting the production admin page.
	const response = await get("/admin", memberCookie);
	// Then the server redirects to the admin-required login result.
	expect(response.status).toBe(307);
	expect(new URL(response.headers.get("location") ?? "", settings.SMOKE_BASE_URL).pathname).toBe("/login");
	expect(response.headers.get("location")).toContain("error=admin_required");
	await response.text();
});

test("rejects the callback-authenticated member at the backend admin API", async () => {
	// Given the same member cookie used for the page.
	// When the request crosses the API proxy.
	const response = await get("/api/admin/ranking-boards", memberCookie);
	// Then the backend denies access.
	expect(response.status).toBe(401);
	await response.text();
});

test("blocks an admin write carrying a foreign Origin", async () => {
	// Given a genuine administrator cookie and a foreign website.
	// When it attempts an active-board mutation.
	const response = await fetch(`${settings.SMOKE_BASE_URL}/api/admin/ranking-boards/1505/active`, {
		method: "PATCH",
		headers: { cookie: adminCookie, origin: "https://attacker.invalid", "content-type": "application/json" },
		body: JSON.stringify({ is_active: false }),
		redirect: "manual",
		signal: AbortSignal.timeout(15_000),
	});
	// Then the gateway rejects the write before it reaches the backend.
	expect(response.status).toBe(403);
	await response.text();
});

test("revokes page and API access immediately for the already-issued admin cookie", async () => {
	// Given a previously accepted session and an isolated smoke database.
	try {
		await db.execute("DELETE FROM admin_users WHERE user_id = ?", [1]);
		// When the same cookie is reused after its database grant is revoked.
		const page = await get("/admin", adminCookie);
		const api = await get("/api/admin/ranking-boards", adminCookie);
		// Then both independently consult current database authority.
		expect(page.status).toBe(307);
		expect(page.headers.get("location")).toContain("error=admin_required");
		expect(api.status).toBe(401);
		await Promise.all([page.text(), api.text()]);
	} finally {
		await db.execute("INSERT IGNORE INTO admin_users (user_id) VALUES (?)", [1]);
	}
});

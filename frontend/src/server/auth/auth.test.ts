import { afterAll, beforeAll, expect, mock, test } from "bun:test";
import { createHash } from "node:crypto";
import { createFakeProvider } from "./solved-ac.fixture";
import { SignJWT, decodeJwt, decodeProtectedHeader } from "jose";
import { NextRequest } from "next/server";
import { exchangeIdentity, ProviderIdentityError } from "./provider";

mock.module("server-only", () => ({}));
const { signOAuthState, verifyOAuthState, verifySession } =
	await import("./tokens");
const { handleCallback, logout, startLogin } = await import("./handlers");
const secret = "auth-test-key-with-at-least-32-characters";
const key = new TextEncoder().encode(secret);
const config = {
	clientId: "app-id",
	clientSecret: "app-secret",
	redirectUri: "http://localhost:20030/auth/solved-ac/callback",
};
const state = "s".repeat(43);
const verifier = "v".repeat(43);
const challenge = createHash("sha256").update(verifier).digest("base64url");
const previous = {
	JWT_SECRET: process.env.JWT_SECRET,
	APP_ORIGIN: process.env.APP_ORIGIN,
	SOLVED_AC_CLIENT_ID: process.env.SOLVED_AC_CLIENT_ID,
	SOLVED_AC_CLIENT_SECRET: process.env.SOLVED_AC_CLIENT_SECRET,
};
const provider = createFakeProvider(config);
provider.state.expectedChallenge = challenge;
beforeAll(() => {
	Object.assign(process.env, {
		JWT_SECRET: secret,
		APP_ORIGIN: "http://localhost:20030",
		SOLVED_AC_CLIENT_ID: config.clientId,
		SOLVED_AC_CLIENT_SECRET: config.clientSecret,
	});
});
afterAll(() => {
	provider.server.stop(true);
	for (const [name, value] of Object.entries(previous)) {
		if (value === undefined) delete process.env[name];
		else process.env[name] = value;
	}
});

async function callback(receivedState = state) {
	return new NextRequest(
		`${config.redirectUri}?code=provider-code&state=${receivedState}`,
		{
			headers: {
				cookie: `anabada_oauth=${await signOAuthState(state, verifier, key)}`,
			},
		},
	);
}
const providerExchange: typeof exchangeIdentity = (
	settings,
	code,
	codeVerifier,
) => exchangeIdentity(settings, code, codeVerifier, provider.server.url.origin);

test("creates a PKCE authorization redirect and HttpOnly state when login begins", async () => {
	// Given configured credentials.
	// When the login route starts.
	const response = await startLogin();
	// Then the browser receives PKCE and a protected state cookie.
	const target = new URL(response.headers.get("location") ?? "");
	expect(target.origin + target.pathname).toBe(
		"https://solved.ac/oauth/authorize",
	);
	expect(target.searchParams.get("code_challenge_method")).toBe("S256");
	expect(target.searchParams.get("scope")).toBe("profile");
	expect(response.cookies.get("anabada_oauth")?.httpOnly).toBe(true);
	expect(response.cookies.get("anabada_oauth")?.maxAge).toBe(600);
	expect(response.headers.get("location")).not.toContain(config.clientSecret);
});

test("issues a seven-day local session when trusted OAuth identifies an existing member", async () => {
	// Given a real login redirect and its cookie plus an existing member.
	const login = await startLogin();
	const authorization = new URL(login.headers.get("location") ?? "");
	provider.state.expectedChallenge = authorization.searchParams.get("code_challenge") ?? "";
	const request = new NextRequest(
		`${config.redirectUri}?code=provider-code&state=${authorization.searchParams.get("state")}`,
		{
			headers: {
				cookie: `anabada_oauth=${login.cookies.get("anabada_oauth")?.value}`,
			},
		},
	);
	// When the callback completes over HTTP with the fake provider.
	const response = await handleCallback(request, {
		exchangeIdentity: providerExchange,
		bindExistingMember: async (identity) =>
			identity.bojHandle === "existing-boj"
				? { userId: 41, solvedAcId: identity.solvedAcId }
				: null,
	});
	// Then the signed cookie contains stable identity and no provider credential.
	const session = response.cookies.get("anabada_session");
	const token = session?.value;
	expect(response.status).toBe(303);
	expect(response.headers.get("location")).toBe("http://localhost:20030/");
	expect(await verifySession(token ?? "", key)).toEqual({
		userId: 41,
		solvedAcId: "871",
	});
	expect(session?.httpOnly).toBe(true);
	expect(session?.sameSite).toBe("lax");
	expect(session?.path).toBe("/");
	const maxAge = 7 * 24 * 60 * 60;
	expect(session?.maxAge).toBe(maxAge);
	const claims = decodeJwt(token ?? "");
	expect(decodeProtectedHeader(token ?? "")).toEqual({ alg: "HS256" });
	expect(claims).toMatchObject({
		iss: "anabada", aud: "anabada-web", sub: "41", solvedAcId: "871",
	});
	expect(Object.keys(claims).sort()).toEqual(["aud", "exp", "iat", "iss", "solvedAcId", "sub"]);
	expect((claims.exp ?? 0) - (claims.iat ?? 0)).toBe(maxAge);
	expect(JSON.stringify(claims)).not.toContain("server-only-provider-token");
	expect(response.cookies.get("anabada_oauth")?.maxAge).toBe(0);
	provider.state.expectedChallenge = challenge;
});

test("denies unregistered members without issuing a session when OAuth succeeds", async () => {
	// Given an authenticated provider identity absent from membership storage.
	const request = await callback();
	// When the callback resolves membership.
	const response = await handleCallback(request, {
		exchangeIdentity: providerExchange,
		bindExistingMember: async () => null,
	});
	// Then it routes to enrollment guidance without an auth cookie.
	expect(response.headers.get("location")).toBe(
		"http://localhost:20030/login?error=not_member",
	);
	expect(response.cookies.has("anabada_session")).toBe(false);
});

test("rejects a mismatched state before contacting the provider", async () => {
	// Given a callback with a different state.
	const request = await callback("x".repeat(43));
	const before = provider.state.tokenCalls;
	// When processing it.
	const response = await handleCallback(request, {
		exchangeIdentity: providerExchange,
		bindExistingMember: async () => ({ userId: 41, solvedAcId: "871" }),
	});
	// Then the provider was never called and no session exists.
	expect(provider.state.tokenCalls).toBe(before);
	expect(response.headers.get("location")).toContain("error=invalid_state");
	expect(response.cookies.has("anabada_session")).toBe(false);
});

test("rejects unverified BOJ ownership when the provider profile is read", async () => {
	// Given an unverified BOJ link.
	provider.state.verified = false;
	// When identity is exchanged.
	const result = exchangeIdentity(
		config,
		"provider-code",
		verifier,
		provider.server.url.origin,
	);
	// Then it cannot authenticate membership.
	await expect(result).rejects.toBeInstanceOf(ProviderIdentityError);
	provider.state.verified = true;
});

test("rejects a different profile id when a handle changes during login", async () => {
	// Given the handle now resolves to a different account.
	provider.state.profileId = 872;
	// When the profile is read.
	const result = exchangeIdentity(
		config,
		"provider-code",
		verifier,
		provider.server.url.origin,
	);
	// Then the stable identity mismatch fails closed.
	await expect(result).rejects.toBeInstanceOf(ProviderIdentityError);
	provider.state.profileId = 871;
});

test.each([
	{ failure: "signature", issuer: "anabada", audience: "anabada-web", signingKey: "attacker-key", expiry: "1h" },
	{ failure: "issuer", issuer: "another-app", audience: "anabada-web", signingKey: secret, expiry: "1h" },
	{ failure: "audience", issuer: "anabada", audience: "another-client", signingKey: secret, expiry: "1h" },
	{ failure: "expiry", issuer: "anabada", audience: "anabada-web", signingKey: secret, expiry: 2 },
])("rejects invalid $failure when verifying a session", async ({ issuer, audience, signingKey, expiry }) => {
	// Given a token with one invalid trust condition.
	const token = await new SignJWT({ solvedAcId: "871" })
		.setProtectedHeader({ alg: "HS256" })
		.setSubject("41").setIssuer(issuer).setAudience(audience)
		.setIssuedAt(1).setExpirationTime(expiry)
		.sign(new TextEncoder().encode(signingKey));
	// When verifying the session.
	const identity = await verifySession(token, key);
	// Then no identity crosses the trust boundary.
	expect(identity).toBeNull();
});

test("sets Secure on the session when OAuth completes for an HTTPS origin", async () => {
	// Given an HTTPS app and matching provider redirect configuration.
	process.env.APP_ORIGIN = "https://anabada.example";
	provider.state.redirectUri = "https://anabada.example/auth/solved-ac/callback";
	try {
		// When the real callback exchanges the provider identity.
		const response = await handleCallback(await callback(), {
			exchangeIdentity: providerExchange,
			bindExistingMember: async () => ({ userId: 41, solvedAcId: "871" }),
		});
		// Then the browser can send the session only over HTTPS.
		expect(response.status).toBe(303);
		expect(response.cookies.get("anabada_session")?.secure).toBe(true);
	} finally {
		process.env.APP_ORIGIN = "http://localhost:20030";
		provider.state.redirectUri = config.redirectUri;
	}
});

test("rejects expired OAuth state when the callback arrives too late", async () => {
	// Given an expired state cookie.
	const token = await new SignJWT({ state, verifier })
		.setProtectedHeader({ alg: "HS256" })
		.setIssuer("anabada")
		.setAudience("anabada-oauth")
		.setIssuedAt(1)
		.setExpirationTime(2)
		.sign(key);
	// When checking state.
	const result = await verifyOAuthState(token, state, key);
	// Then no verifier is exposed.
	expect(result).toBeNull();
});

test("rejects cross-origin logout when another site posts", async () => {
	// Given a cross-origin request.
	const request = new Request("http://localhost:20030/auth/logout", {
		method: "POST",
		headers: { origin: "https://attacker.invalid" },
	});
	// When logout is requested.
	const response = await logout(request);
	// Then cookies are unchanged.
	expect(response.status).toBe(403);
	expect(response.headers.has("set-cookie")).toBe(false);
});

test("clears session and old admin cookies when same-origin logout succeeds", async () => {
	// Given a same-origin request.
	const request = new Request("http://localhost:20030/auth/logout", {
		method: "POST",
		headers: { origin: "http://localhost:20030" },
	});
	// When logout is requested.
	const response = await logout(request);
	// Then all local authentication cookies are expired.
	expect(response.status).toBe(303);
	expect(response.headers.get("set-cookie")).toContain(
		"anabada_session=; Path=/; Max-Age=0",
	);
	expect(response.headers.get("set-cookie")).toContain(
		"accessToken=; Path=/; Max-Age=0",
	);
});

test("enables demo login only on an opted-in local development server", async () => {
	const { localLoginOrigin, devIdentity, devRole } = await import("./dev-login");
	const local = {
		NODE_ENV: "development",
		ANABADA_DEV_LOGIN: "1",
		DB_HOST: "127.0.0.1",
		APP_ORIGIN: "http://localhost:8080",
	};
	expect(localLoginOrigin(local)).toBe("http://localhost:8080");
	for (const env of [
		{ ...local, NODE_ENV: "production" },
		{ ...local, NODE_ENV: "test" },
		{ ...local, ANABADA_DEV_LOGIN: "0" },
		{ ...local, DB_HOST: "anabada-mysql" },
		{ ...local, APP_ORIGIN: "https://bada.anacnu.com" },
		{ ...local, APP_ORIGIN: "http://localhost.attacker.invalid:8080" },
	]) expect(localLoginOrigin(env)).toBeNull();
	expect(devRole.safeParse("demo01").success).toBe(false);
	expect(devIdentity("member").userId).not.toBe(devIdentity("admin").userId);
});

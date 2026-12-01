import { createHash } from "node:crypto";
import type { OAuthConfig } from "./provider";

export function createFakeProvider(config: OAuthConfig) {
	// Tests mutate these values to exercise provider identity and PKCE failures.
	const state = {
		id: 871,
		profileId: 871,
		handle: "renamable",
		bojHandle: "existing-boj",
		verified: true,
		tokenCalls: 0,
		expectedChallenge: "",
		redirectUri: config.redirectUri,
	};
	const server = Bun.serve({
		hostname: "127.0.0.1",
		port: 0,
		async fetch(request) {
			if (
				request.headers.get("x-client-id") !== config.clientId ||
				request.headers.get("x-client-secret") !== config.clientSecret
			) return new Response(null, { status: 401 });
			const path = new URL(request.url).pathname;
			if (path === "/api/v4/oauth/token") {
				state.tokenCalls++;
				const body = new URLSearchParams(await request.text());
				if (
					request.method !== "POST" ||
					body.get("grant_type") !== "authorization_code" ||
					body.get("code") !== "provider-code" ||
					body.get("redirect_uri") !== state.redirectUri ||
					createHash("sha256").update(body.get("code_verifier") ?? "")
						.digest("base64url") !== state.expectedChallenge
				) return new Response(null, { status: 400 });
				return Response.json({
					access_token: "server-only-provider-token",
					token_type: "Bearer",
					expires_in: 3600,
					scope: "profile",
				});
			}
			if (request.headers.get("authorization") !== "Bearer server-only-provider-token")
				return new Response(null, { status: 401 });
			if (path === "/api/v4/me")
				return Response.json({ id: state.id, handle: state.handle });
			if (path === `/api/v4/users/${state.handle}`)
				return Response.json({
					id: state.profileId,
					handle: state.handle,
					ojAccounts: [{ ojId: "boj", handle: state.bojHandle, verified: state.verified }],
				});
			return new Response(null, { status: 404 });
		},
	});
	return { server, state };
}

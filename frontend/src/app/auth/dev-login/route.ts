import { NextResponse } from "next/server";
import { findSession } from "@/server/auth/accounts";
import { cookieOptions, sessionCookie, sessionKey, sessionSeconds } from "@/server/auth/config";
import { devIdentity, devLoginOrigin, devRole } from "@/server/auth/dev-login";
import { signSession } from "@/server/auth/tokens";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = devLoginOrigin();
  if (!origin) return new Response(null, { status: 404 });
  if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 });

  const format = request.headers.get("content-type")?.split(";")[0];
  if (format !== "application/x-www-form-urlencoded") return new Response(null, { status: 415 });
  const form = new URLSearchParams(await request.text());
  const role = devRole.safeParse(form.get("role"));
  if (!role.success) return new Response(null, { status: 400 });

  const identity = devIdentity(role.data);
  const session = await findSession(identity);
  if (!session || session.isAdmin !== (role.data === "admin")) return new Response(null, { status: 404 });

  const response = NextResponse.redirect(new URL(role.data === "admin" ? "/admin" : "/settings", origin), 303);
  response.cookies.set(sessionCookie, await signSession(identity, sessionKey()), cookieOptions(sessionSeconds));
  response.headers.set("Cache-Control", "no-store");
  return response;
}

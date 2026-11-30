import { NextResponse, userAgent, type NextRequest } from "next/server";

const mobilePrefix = "/mobile-view";
const postPath = /^\/board\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:\/edit)?$/i;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === mobilePrefix || pathname.startsWith(`${mobilePrefix}/`)) {
    const canonical = request.nextUrl.clone();
    canonical.pathname = pathname.slice(mobilePrefix.length) || "/";
    return NextResponse.redirect(canonical);
  }

  const isPage = !pathname.startsWith("/board/")
    || pathname === "/board/new" || pathname === "/board/mine" || postPath.test(pathname);
  const { device, isBot } = userAgent(request);
  const phone = isPage && !isBot && device.type !== "tablet"
    && (device.type === "mobile" || request.headers.get("sec-ch-ua-mobile") === "?1");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-bada-phone", phone ? "1" : "0");
  return NextResponse.next({
    request: { headers: requestHeaders },
    ...(isPage ? { headers: { "Cache-Control": "private, no-store" } } : {}),
  });
}

export const config = {
  matcher: [
    "/", "/enter", "/ranking", "/activity", "/login", "/settings", "/privacy", "/terms",
    "/contest", "/contest/2025", "/contest/2026", "/board", "/board/:id", "/board/:id/edit",
    "/user/:id", "/mobile-view/:path*",
  ],
};

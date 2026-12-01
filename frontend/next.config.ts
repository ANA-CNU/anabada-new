import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  agentRules: false,
  async redirects() {
    return [{ source: "/dashboard", destination: "/", permanent: true }];
  },
  async rewrites() {
    const phone = [{ type: "header" as const, key: "x-bada-phone", value: "1" }];
    const pages = [
      "/", "/enter", "/ranking", "/activity", "/login", "/settings", "/privacy", "/terms",
      "/contest", "/contest/2025", "/contest/2026", "/board", "/board/new", "/board/mine",
    ];
    const post = "/board/:id([0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12})";
    return {
      beforeFiles: [
        ...pages.map((source) => ({ source, destination: "/mobile-view" + (source === "/" ? "" : source), has: phone })),
        { source: post, destination: "/mobile-view/board/:id", has: phone },
        { source: post + "/edit", destination: "/mobile-view/board/:id/edit", has: phone },
        { source: "/user/:id", destination: "/mobile-view/user/:id", has: phone },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  logging: { fetches: { fullUrl: false } },
  experimental: { serverActions: { bodySizeLimit: "256kb" } },
};

export default config;

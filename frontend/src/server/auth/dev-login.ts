import "server-only";
import { z } from "zod";

const accounts = {
  member: { userId: 80001, solvedAcId: "8000001" },
  admin: { userId: 80002, solvedAcId: "8000002" },
} as const;

export const devRole = z.enum(["member", "admin"]);

export function devIdentity(role: z.infer<typeof devRole>) {
  return accounts[role];
}

export function localLoginOrigin(env: Readonly<Record<string, string | undefined>>) {
  if (env.NODE_ENV !== "development" || env.ANABADA_DEV_LOGIN !== "1" || env.DB_HOST !== "127.0.0.1")
    return null;
  if (!env.APP_ORIGIN || !URL.canParse(env.APP_ORIGIN)) return null;
  const origin = new URL(env.APP_ORIGIN);
  return origin.protocol === "http:" && origin.hostname === "localhost" && origin.origin === env.APP_ORIGIN
    ? origin.origin
    : null;
}

export function devLoginOrigin() {
  return localLoginOrigin({
    NODE_ENV: process.env.NODE_ENV,
    ANABADA_DEV_LOGIN: process.env.ANABADA_DEV_LOGIN,
    DB_HOST: process.env.DB_HOST,
    APP_ORIGIN: process.env.APP_ORIGIN,
  });
}

import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const secret = () => randomBytes(32).toString("hex");

export function createEnvironment(mode) {
  return {
    DB_PASSWORD: secret(),
    JWT_SECRET: secret(),
    MINIO_ACCESS_KEY: "anabada-local",
    MINIO_SECRET_KEY: secret(),
    SOLVED_AC_CLIENT_ID: "",
    SOLVED_AC_CLIENT_SECRET: "",
    NEXT_PUBLIC_KAKAO_MAP_API_KEY: "",
    WEBHOOK_URL: "",
    ...(mode === "dev" ? { DEV_MYSQL_PORT: "3307", DEV_MINIO_PORT: "9001", ANABADA_DEV_LOGIN: "1" } : {}),
  };
}

export function loadEnvironment(file, mode) {
  try {
    const values = createEnvironment(mode);
    writeFileSync(file, Object.entries(values).map(([key, value]) => `${key}=${value}\n`).join(""), {
      flag: "wx",
      mode: 0o600,
    });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const env = parseEnv(readFileSync(file, "utf8"));
  for (const [key, min] of [["DB_PASSWORD", 1], ["JWT_SECRET", 32], ["MINIO_ACCESS_KEY", 3], ["MINIO_SECRET_KEY", 8]]) {
    if ((env[key]?.length ?? 0) < min) throw new Error(`${file}: ${key} must be at least ${min} characters`);
  }
  return env;
}

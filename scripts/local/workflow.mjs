import { spawn, spawnSync } from "node:child_process";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { loadEnvironment } from "./env.mjs";
import { createSeedSql } from "./seed.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(file, args, { cwd = root, env = process.env, input, capture = false } = {}) {
  const result = spawnSync(file, args, {
    cwd, env, input, encoding: "utf8", stdio: [input === undefined ? "inherit" : "pipe", capture ? "pipe" : "inherit", "inherit"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${file} ${args.join(" ")} exited with ${result.status ?? result.signal}`);
  return result.stdout?.trim();
}

function verifyLocalDocker() {
  const context = run("docker", ["context", "show"], { capture: true });
  const endpoint = process.env.DOCKER_HOST || run("docker", ["context", "inspect", context, "--format", "{{.Endpoints.docker.Host}}"], { capture: true });
  if (!/^(unix|npipe):\/\//.test(endpoint)) throw new Error("Use a local Docker context for this workflow.");
}

function composeFor(mode, values) {
  const options = { env: { ...process.env, ...values, COMPOSE_BAKE: "false" } };
  return (args, settings) => run("docker", [
    "compose", "--project-name", `anabada-local-${mode}`, "--env-file", `.env.${mode}`,
    "-f", `docker-compose.${mode}.yaml`, ...args,
  ], { ...options, ...settings });
}

function provision(compose) {
  compose(["up", "-d", "--wait", "--wait-timeout", "120", "anabada-mysql", "minio"]);
  compose(["run", "--build", "--rm", "database-migrator"]);
  const query = (sql) => compose([
    "exec", "-T", "anabada-mysql", "sh", "-ec",
    'export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"; exec mysql --default-character-set=utf8mb4 -uroot -N',
  ], { input: sql, capture: true });
  if (!query("SHOW TABLES FROM anabada LIKE 'local_fixture_state';\n")) query(createSeedSql());
}

const apps = {
  frontend: { lock: "package-lock.json", command: npm, args: ["ci", "--include=optional", "--ignore-scripts", "--no-audit", "--no-fund"] },
  backend: { lock: "bun.lock", command: "bun", args: ["install", "--frozen-lockfile"] },
  migrations: { lock: "package-lock.json", command: npm, args: ["ci", "--ignore-scripts", "--no-audit", "--no-fund"] },
  collector: { lock: "package-lock.json", command: npm, args: ["ci", "--ignore-scripts", "--no-audit", "--no-fund"] },
};

function install(name) {
  const { lock, command, args } = apps[name];
  const cwd = resolve(root, name);
  const stamp = resolve(cwd, "node_modules", ".anabada-lock-sha256");
  const digest = createHash("sha256").update(readFileSync(resolve(cwd, lock))).digest("hex");
  if (!existsSync(stamp) || readFileSync(stamp, "utf8") !== digest) {
    run(command, args, { cwd });
    mkdirSync(resolve(cwd, "node_modules"), { recursive: true });
    writeFileSync(stamp, digest);
  }
}

async function dev(values) {
  for (const app of ["frontend", "backend"]) install(app);
  const env = {
    ...process.env,
    ...values,
    NODE_ENV: "development",
    APP_ORIGIN: "http://localhost:8080",
    ALLOWED_ORIGIN: "http://localhost:8080",
    JWT_SECRET: values.JWT_SECRET,
    ANABADA_DEV_LOGIN: values.ANABADA_DEV_LOGIN ?? "1",
    DB_HOST: "127.0.0.1",
    DB_PORT: values.DEV_MYSQL_PORT ?? "3307",
    DB_USER: "root",
    DB_NAME: "boj_bada",
    MINIO_ENDPOINT: "127.0.0.1",
    MINIO_PORT: values.DEV_MINIO_PORT ?? "9001",
    MINIO_USE_SSL: "false",
    MINIO_BUCKET: "anabada-board",
    HOST: "127.0.0.1",
    PORT: "3000",
    BACKEND_URL: "http://127.0.0.1:3000",
    SOLVED_AC_CLIENT_ID: values.SOLVED_AC_CLIENT_ID ?? "",
    SOLVED_AC_CLIENT_SECRET: values.SOLVED_AC_CLIENT_SECRET ?? "",
    WEBHOOK_URL: "",
  };
  const programs = [
    ["backend", "bun", ["run", "--watch", "src/cli.ts", "--api-only"]],
    ["frontend", process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "8080"]],
  ];
  const children = programs.map(([name, file, args]) =>
    spawn(file, args, { cwd: resolve(root, name), env, stdio: "inherit" }));
  let stopping = false;
  const stop = () => {
    stopping = true;
    for (const child of children) child.kill("SIGTERM");
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    console.log("ANABADA development: http://localhost:8080");
    await Promise.race(children.map((child) => new Promise((done, reject) => {
      child.once("error", reject);
      child.once("exit", (code, signal) => {
        if (stopping) done();
        else reject(new Error(`A development server exited (${code ?? signal}).`));
      });
    })));
  } finally {
    stop();
    process.removeListener("SIGINT", stop);
    process.removeListener("SIGTERM", stop);
  }
}

function test() {
  for (const app of Object.keys(apps)) install(app);
  run(process.execPath, ["--test", "scripts/local/env.test.mjs"]);
  const backend = { cwd: resolve(root, "backend") };
  run("bun", ["run", "test:unit"], backend);
  run("bun", ["run", "typecheck"], backend);
  run("bun", ["run", "lint"], backend);
  run(npm, ["test"], { cwd: resolve(root, "migrations") });
  run(process.execPath, ["node_modules/playwright/cli.js", "install", "chromium"], { cwd: resolve(root, "collector") });
  run(npm, ["test"], { cwd: resolve(root, "collector") });
  const frontend = { cwd: resolve(root, "frontend") };
  run(process.execPath, ["scripts/problem-reason-links.test.mjs"], frontend);
  run(process.execPath, ["scripts/contest-landing.test.mjs"], frontend);
  run(process.execPath, ["--experimental-strip-types", "--test", "scripts/admin-dashboard.test.mjs", "scripts/board/board.test.ts", "scripts/last-update-time.test.mjs"], frontend);
  run("bun", ["test", "src/server/auth/auth.test.ts", "scripts/hero/sequence.test.ts"], frontend);
  run(npm, ["run", "typecheck"], frontend);
  run(npm, ["run", "lint"], frontend);
  run(npm, ["run", "check:corners"], frontend);
}

async function main() {
  const action = process.argv[2];
  if (action === "test") return test();
  verifyLocalDocker();
  if (action === "test:integration") {
    install("collector");
    run(npm, ["run", "test:group:mysql"], { cwd: resolve(root, "collector") });
    run("sh", ["backend/test/run-mysql.sh"]);
    run("sh", ["backend/test/run-browser-smoke.sh"]);
    return;
  }
  if (!["dev", "stage", "dev:stop", "stage:stop"].includes(action)) throw new Error("Unknown local workflow");
  const [mode, operation] = action.split(":");
  const values = loadEnvironment(resolve(root, `.env.${mode}`), mode);
  const compose = composeFor(mode, values);
  if (operation === "stop") {
    compose(["stop"]);
    return;
  }
  provision(compose);
  if (mode === "dev") await dev(values);
  else {
    compose(["up", "-d", "--build", "--wait", "--wait-timeout", "180"]);
    console.log("ANABADA production-like staging: http://localhost:8081");
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

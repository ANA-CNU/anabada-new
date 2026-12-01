import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { loadEnvironment } from "./env.mjs";
import { createSeedSql } from "./seed.mjs";
import { install, root, run, verifyLocalDocker } from "./commands.mjs";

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

async function main() {
  const action = process.argv[2];
  verifyLocalDocker();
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

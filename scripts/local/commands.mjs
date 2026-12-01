import { spawnSync } from "node:child_process";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const npm = process.platform === "win32" ? "npm.cmd" : "npm";

export function run(file, args, { cwd = root, env = process.env, input, capture = false } = {}) {
  const result = spawnSync(file, args, {
    cwd, env, input, encoding: "utf8", stdio: [input === undefined ? "inherit" : "pipe", capture ? "pipe" : "inherit", "inherit"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${file} ${args.join(" ")} exited with ${result.status ?? result.signal}`);
  return result.stdout?.trim();
}

export function verifyLocalDocker() {
  const context = run("docker", ["context", "show"], { capture: true });
  const endpoint = process.env.DOCKER_HOST || run("docker", ["context", "inspect", context, "--format", "{{.Endpoints.docker.Host}}"], { capture: true });
  if (!/^(unix|npipe):\/\//.test(endpoint)) throw new Error("Use a local Docker context for this workflow.");
}

const apps = {
  frontend: { lock: "package-lock.json", command: npm, args: ["ci", "--include=optional", "--ignore-scripts", "--no-audit", "--no-fund"] },
  backend: { lock: "bun.lock", command: "bun", args: ["install", "--frozen-lockfile"] },
  migrations: { lock: "package-lock.json", command: npm, args: ["ci", "--ignore-scripts", "--no-audit", "--no-fund"] },
  collector: { lock: "package-lock.json", command: npm, args: ["ci", "--ignore-scripts", "--no-audit", "--no-fund"] },
};

export function install(name) {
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

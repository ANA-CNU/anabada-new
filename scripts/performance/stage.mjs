import { existsSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { root, run, verifyLocalDocker } from "../local/commands.mjs";
import { inspectFixtureSql, performanceStage, verifyFixture } from "../local/performance-stage.mjs";

const services = ["bada-nginx", "anabada-frontend", "anabada-backend", "anabada-mysql", "minio"];
const stagePort = "8081";
const startHint = "Start the performance stage with npm run stage -- --dataset perf.";

function mysql(container, sql, { capture = true } = {}) {
  return run("docker", ["exec", "-i", container, "sh", "-ec",
    'export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"; exec mysql --default-character-set=utf8mb4 -uroot --batch --raw --skip-column-names',
  ], { input: sql + "\n", capture });
}

export async function checkStage() {
  verifyLocalDocker();
  if (!existsSync(resolve(root, performanceStage.envFile))) throw new Error(startHint);
  const ids = run("docker", ["compose", "--project-name", performanceStage.project,
    "--env-file", performanceStage.envFile, "-f", "docker-compose.stage.yaml",
    "ps", "--status", "running", "-q", ...services,
  ], { capture: true });
  if (!ids) throw new Error(startHint);
  const containers = JSON.parse(run("docker", ["inspect", ...ids.split(/\r?\n/u)], { capture: true }));
  const byService = new Map(containers.map((container) => [container.Config.Labels["com.docker.compose.service"], container]));
  if (services.some((name) => byService.get(name)?.Config.Labels["com.docker.compose.project"] !== performanceStage.project)) {
    throw new Error(startHint);
  }
  const proxy = byService.get("bada-nginx");
  const workingDirectory = proxy.Config.Labels["com.docker.compose.project.working_dir"];
  const pathKey = (path) => process.platform === "win32" ? realpathSync(path).toLowerCase() : realpathSync(path);
  if (!workingDirectory || !existsSync(workingDirectory) || pathKey(workingDirectory) !== pathKey(root)) {
    throw new Error("The performance stack belongs to another checkout. Start it from this repository.");
  }
  const bindings = proxy.NetworkSettings.Ports["80/tcp"] ?? [];
  if (bindings.length !== 1 || bindings[0].HostIp !== "127.0.0.1" || bindings[0].HostPort !== stagePort) {
    throw new Error("The performance stage must publish Nginx on 127.0.0.1:8081.");
  }
  const network = `${performanceStage.project}_bada-network`;
  if (containers.some((container) => !container.NetworkSettings.Networks[network])) throw new Error(startHint);
  let health;
  try {
    health = await fetch(`http://127.0.0.1:${stagePort}/health`, { redirect: "error", signal: AbortSignal.timeout(5000) });
  } catch (error) {
    throw new Error(`Performance stage health check failed. ${startHint}`, { cause: error });
  }
  if (!health.ok || (await health.json()).status !== "ok") throw new Error(`Performance stage health check failed. ${startHint}`);
  const database = byService.get("anabada-mysql").Id;
  const fixture = verifyFixture(mysql(database, inspectFixtureSql));
  return {
    network, database, fixture,
    containers: Object.fromEntries(services.map((name) => [name, byService.get(name).Id])),
    images: Object.fromEntries(services.map((name) => [name, byService.get(name).Image])),
  };
}

export function takeSqlSnapshot(database) {
  try {
    const output = mysql(database, `
SELECT JSON_OBJECT('digest', DIGEST, 'sql', DIGEST_TEXT, 'calls', COUNT_STAR,
  'totalMs', SUM_TIMER_WAIT / 1000000000, 'rowsExamined', SUM_ROWS_EXAMINED)
FROM performance_schema.events_statements_summary_by_digest
WHERE SCHEMA_NAME = 'boj_bada' AND DIGEST IS NOT NULL AND DIGEST_TEXT IS NOT NULL;
`);
    return output ? output.split("\n").map((line) => JSON.parse(line)) : [];
  } catch {
    return null;
  }
}

export function sqlChanges(before, after) {
  if (!before || !after) return null;
  const previous = new Map(before.map((row) => [row.digest, row]));
  return after.flatMap((row) => {
    const old = previous.get(row.digest);
    const calls = row.calls - (old?.calls ?? 0);
    const totalMs = row.totalMs - (old?.totalMs ?? 0);
    const rowsExamined = row.rowsExamined - (old?.rowsExamined ?? 0);
    if (calls <= 0 || totalMs < 0 || rowsExamined < 0) return [];
    return [{ digest: row.digest, sql: row.sql, calls, totalMs, rowsExamined, rowsPerCall: rowsExamined / calls }];
  }).sort((left, right) => right.totalMs - left.totalMs);
}

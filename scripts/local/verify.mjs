import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { install, npm, root, run, verifyLocalDocker } from "./commands.mjs";

const environment = { ...process.env, COMPOSE_BAKE: "false", NEXT_TELEMETRY_DISABLED: "1" };
const installed = new Set();
let dockerVerified = false;

function command(file, args, directory = ".") {
  run(file, args, { cwd: resolve(root, directory), env: environment });
}

function node(args, directory) {
  command(process.execPath, args, directory);
}

function npmRun(name, directory) {
  command(npm, ["run", name], directory);
}

function installBrowser(args = []) {
  node(["node_modules/playwright/cli.js", "install", ...args, "chromium"], "collector");
}

const stages = {
  auth: {
    apps: ["frontend", "backend"],
    run() {
      command("bun", ["test", "src/server/auth/auth.test.ts"], "frontend");
      command("bun", ["test", "tests/auth.test.ts"], "backend");
    },
  },
  unit: {
    apps: ["frontend", "backend", "migrations", "collector"],
    run() {
      node(["--test", "scripts/local/*.test.mjs"]);
      command("bun", ["run", "test:unit", "--path-ignore-patterns=**/tests/auth.test.ts"], "backend");
      npmRun("test", "migrations");
      npmRun("test:unit", "collector");
      node(["scripts/problem-reason-links.test.mjs"], "frontend");
      node(["scripts/contest-landing.test.mjs"], "frontend");
      node(["--experimental-strip-types", "--test", "scripts/admin-dashboard.test.mjs", "scripts/board/board.test.ts", "scripts/last-update-time.test.mjs"], "frontend");
      command("bun", ["test", "scripts/hero/sequence.test.ts"], "frontend");
    },
  },
  static: {
    apps: ["frontend", "backend", "migrations", "collector"],
    run() {
      command("bun", ["run", "typecheck"], "backend");
      command("bun", ["run", "lint"], "backend");
      for (const app of ["frontend", "migrations", "collector"]) {
        npmRun("typecheck", app);
        npmRun("lint", app);
      }
      npmRun("check:corners", "frontend");
    },
  },
  "collector-browser": {
    apps: ["collector"],
    run() {
      installBrowser();
      npmRun("test:browser", "collector");
    },
  },
  database: {
    apps: ["collector"],
    docker: true,
    run() {
      node(["scripts/database/test-migrator-integration.mjs"]);
      node(["scripts/database/test-compose-startup-order.mjs"]);
      node(["seeds/test.mjs"]);
      npmRun("test:group:mysql", "collector");
      command("sh", ["backend/test/run-mysql.sh"]);
    },
  },
  "browser-smoke": {
    apps: ["frontend"],
    docker: true,
    run() {
      command("sh", ["backend/test/run-browser-smoke.sh"]);
    },
  },
  build: {
    apps: ["frontend", "backend", "migrations", "collector"],
    run() {
      command("bun", ["run", "build"], "backend");
      for (const app of ["frontend", "migrations", "collector"]) npmRun("build", app);
    },
  },
  deploy: {
    docker: true,
    run() {
      for (const path of ["render-production-env.sh", "test-render-production-env.sh", "test-compose-topology.sh"]) {
        command("bash", ["-n", `scripts/deploy/${path}`]);
      }
      command("bash", ["scripts/deploy/test-render-production-env.sh"]);
      command("ruby", ["scripts/deploy/test-workflow-contract.rb"]);
      command("bash", ["scripts/deploy/test-compose-topology.sh"]);
    },
  },
};

const fast = ["auth", "unit", "static"];
const integration = ["collector-browser", "database", "browser-smoke"];
const suites = { fast, auth: ["auth"], integration, all: [...fast, ...integration, "build", "deploy"] };

function setupApps(apps) {
  for (const app of apps) {
    if (installed.has(app)) continue;
    install(app);
    installed.add(app);
  }
}

function runStage(name) {
  const stage = stages[name];
  const started = performance.now();
  console.log(`\n▶ ${name}`);
  try {
    setupApps(stage.apps ?? []);
    if (stage.docker && !dockerVerified) {
      verifyLocalDocker();
      command("docker", ["compose", "version", "--short"]);
      dockerVerified = true;
    }
    stage.run();
    console.log(`✓ ${name} (${((performance.now() - started) / 1000).toFixed(1)}s)`);
  } catch (error) {
    console.error(`✗ ${name} (${((performance.now() - started) / 1000).toFixed(1)}s)`);
    console.error(`다시 실행  npm run test:step -- ${name}`);
    throw error;
  }
}

try {
  const [suite, ...args] = process.argv.slice(2);
  if (suite === "install-browser") {
    if (args.length > 1 || (args.length === 1 && args[0] !== "--with-deps")) {
      throw new Error("Usage: npm run test:browser:install -- [--with-deps]");
    }
    setupApps(["collector"]);
    installBrowser(args);
  } else if (suite === "step") {
    const [stage] = args;
    if (args.length !== 1 || !Object.hasOwn(stages, stage)) {
      throw new Error(`Choose a test step: ${Object.keys(stages).join(", ")}`);
    }
    runStage(stage);
  } else {
    if (args.length !== 0 || !Object.hasOwn(suites, suite)) {
      throw new Error(`Choose a test suite: ${Object.keys(suites).join(", ")}`);
    }
    for (const step of suites[suite]) runStage(step);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

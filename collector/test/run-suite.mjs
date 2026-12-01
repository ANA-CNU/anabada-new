import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const suite = process.argv[2];
if (suite !== "unit" && suite !== "browser") {
  throw new Error("Choose the collector unit or browser suite.");
}

const files = readdirSync(new URL(".", import.meta.url))
  .filter((file) => {
    if (!file.endsWith(".test.ts") || file.endsWith(".integration.test.ts"))
      return false;
    const requiresBrowser = /[.-]browser\.test\.ts$/u.test(file);
    return suite === "browser" ? requiresBrowser : !requiresBrowser;
  })
  .sort();
if (files.length === 0) throw new Error(`No collector ${suite} tests found.`);

if (suite === "browser") {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  await browser.close();
}

const result = spawnSync(
  process.execPath,
  [
    "--import",
    "tsx",
    "--test",
    ...process.argv.slice(3),
    ...files.map((file) => `test/${file}`),
  ],
  { stdio: "inherit" },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

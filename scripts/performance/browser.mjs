import { chromium, devices } from "playwright";
import { cases, mobileUserAgent } from "./cases.mjs";

const origin = "http://bada-nginx";
const phase = process.argv[2];
const selected = process.argv[3];
const deadline = Number(process.argv[4] ?? Infinity);
const entries = cases.filter((entry) => entry.kind === "page" && (!selected || selected === entry.id));
const browser = await chromium.launch();
const tasks = entries.flatMap((entry) => entry.devices.flatMap(
  (device) => Array.from({ length: 3 }, (_, index) => ({ entry, device, sample: index + 1 })),
));

async function measure({ entry, device, sample }) {
  const startedAt = Date.now();
  const identity = { phase, case: entry.id, device, sample, startedAt };
  const timeout = (limit) => Math.max(1, Math.min(limit, deadline - Date.now()));
  if (startedAt >= deadline) return { ...identity, error: "Peak observation window ended" };
  const context = await browser.newContext(device === "mobile"
    ? { ...devices["iPhone 13"], userAgent: mobileUserAgent }
    : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  try {
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.origin === origin || ["data:", "blob:"].includes(url.protocol) ? route.continue() : route.abort();
    });
    await context.addInitScript(() => {
      window.loadTestLcp = null;
      new PerformanceObserver((list) => {
        window.loadTestLcp = list.getEntries().at(-1)?.startTime ?? window.loadTestLcp;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    const page = await context.newPage();
    const response = await page.goto(origin + entry.path, { waitUntil: "commit", timeout: timeout(8000) });
    if (response?.status() !== 200 || page.url() !== origin + entry.path) throw new Error("Unexpected navigation response");
    // Text prefixes mark seeded content instead of the heading or an SSR skeleton.
    const readyText = entry.deviceReady?.[device] ?? entry.ready;
    const locator = page.getByText(readyText.trim(), { exact: readyText === entry.text })
      .and(page.locator(":visible")).first();
    await locator.waitFor({ state: "visible", timeout: timeout(8000) });
    const readyMs = await page.evaluate(() => performance.now());
    // Keep the timings already observed if paint metrics do not arrive during this sample.
    await page.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length > 0, null, { timeout: timeout(4000) }).catch((error) => {
      if (error.name !== "TimeoutError") throw error;
    });
    const metrics = await page.evaluate(() => ({
      ttfbMs: performance.getEntriesByType("navigation")[0]?.responseStart ?? null,
      fcpMs: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null,
      lcpMs: window.loadTestLcp,
    }));
    if (Date.now() >= deadline) throw new Error("Peak observation window ended");
    return { ...identity, finishedAt: Date.now(), readyMs, ...metrics };
  } catch (error) {
    return { ...identity, finishedAt: Date.now(), error: String(error).split("\n")[0] };
  } finally {
    await context.close();
  }
}

try {
  async function worker() {
    while (tasks.length > 0) {
      const sample = await measure(tasks.shift());
      console.log(JSON.stringify(sample));
    }
  }
  await Promise.all([worker(), worker()]);
} finally {
  await browser.close();
}

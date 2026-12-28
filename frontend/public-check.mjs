import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 4189, strictPort: true },
});
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage();
page.setDefaultTimeout(7000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) errors.push(m.text());
});
await page.route("**/api/**", (r) => {
  errors.push(r.request().url());
  return r.abort();
});
const go = (path) => page.goto("http://127.0.0.1:4189/" + path);
try {
  for (const path of [
    "",
    "demo",
    "about",
    "tools",
    "learn",
    "learn/budget",
    "help",
    "security",
    "privacy",
    "contact",
    "terms",
  ]) {
    await go(path);
    await page
      .locator(path ? "main" : "#features")
      .first()
      .waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (!path) {
      await page.waitForFunction(
        () => document.querySelector(".orbit g").getAnimations().length > 0,
      );
      assert(
        await page.evaluate(
          () =>
            document.querySelector(".art").src ===
            document.querySelector("header img").src,
        ),
      );
    }
    for (const [width, height] of [
      [1366, 768],
      [360, 800],
      [390, 844],
      [768, 1024],
      [1440, 900],
      [1536, 864],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      for (const theme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: theme });
        await page.waitForFunction(
          (t) =>
            document.documentElement.classList.contains("dark") ===
            (t === "dark"),
          theme,
        );
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            ),
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (overflow > 0) errors.push([path, width, theme, overflow]);
        if (
          process.env.SHOTS &&
          [1366, 360].includes(width) &&
          ["", "demo", "about"].includes(path)
        )
          await page
            .waitForTimeout(300)
            .then(() =>
              page.screenshot({
                path: join(tmpdir(), "v" + path + width + theme + ".png"),
              }),
            );
      }
    }
    if (path === "demo") {
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).click();
      await click("Review transfer");
      await click("Confirm demo transfer");
      await page.getByText("Simulated transfer complete").waitFor();
      await page.getByText("₹33,750", { exact: true }).first().waitFor();
      await click("Reset demo");
      await page.getByText("₹35,000", { exact: true }).first().waitFor();
      await click("Calculators");
      await click("EMI");
      await click("Compare scenarios");
      await page.getByText(/Baseline/).waitFor();
    }
    console.log(path || "Home", errors.length);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}

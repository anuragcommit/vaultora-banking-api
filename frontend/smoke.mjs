import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 4188, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let signedIn = false,
    checks = 0,
    offline = false,
    opened = 0;
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/login")) signedIn = true;
    if (path.endsWith("/current-user")) {
      checks++;
      if (offline) return route.abort();
    }
    if (path.endsWith("/create-account")) {
      if (opened < 2)
        return route.fulfill({
          status: 201,
          json: {
            success: true,
            data: {
              _id: "a".repeat(23) + ++opened,
              status: "ACTIVE",
              currency: "INR",
              createdAt: new Date(),
            },
            message: "Created",
          },
        });
      signedIn = false;
    }
    const status =
      path === "/api/users/register"
        ? 201
        : path.endsWith("/login") ||
            path.endsWith("/send-otp") ||
            (signedIn && path.endsWith("/current-user"))
          ? 200
          : 401;
    return route.fulfill({
      status,
      json: {
        success: status < 400,
        data: {
          resendAfter: 60,
          name: "Test",
          email: "test@example.invalid",
          userId: "test",
        },
        message: "Test response",
      },
    });
  });
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
    [360, 820],
  ]) {
    checks = 0;
    opened = 0;
    const fit = async (label) => {
      await page.evaluate(() => document.fonts.ready);
      const size = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]);
      console.log(label, ...size);
      assert(size[0] <= width);
      if (label === "Home") assert(size[1] > height);
      else if (width >= 1366) assert(size[1] <= height);
    };
    await page.setViewportSize({ width, height });
    await page.goto("http://127.0.0.1:4188");
    await page.locator("h1").waitFor();
    const check = async () =>
      assert(
        await page.evaluate(() => {
          if (document.documentElement.scrollWidth > innerWidth)
            throw Error(
              [...document.querySelectorAll("*")]
                .filter((e) => e.getBoundingClientRect().right > innerWidth)
                .map(
                  (e) =>
                    e.tagName +
                    ":" +
                    e.className +
                    ":" +
                    e.getBoundingClientRect().right,
                )
                .join(","),
            );
          return true;
        }),
      );
    await check();
    await fit("Home");
    await page.locator(".faq summary").first().click();
    await page.locator(".faq details[open] p").waitFor();
    const loan = page.locator(".loan-result output");
    const before = await loan.innerText();
    await page.locator("#loan").press("ArrowRight");
    assert.notEqual(await loan.innerText(), before);
    await page.getByRole("button", { name: "10Y" }).click();
    assert.equal(checks, 0);
    const toggle = page.getByRole("switch");
    const dark = await toggle.isChecked();
    await toggle.click();
    assert.equal(await toggle.isChecked(), !dark);
    await toggle.locator(dark ? ".lucide-sun" : ".lucide-moon").waitFor();
    await page.locator('header a[href="/register"]').click();
    await page.fill("#name", "Test");
    for (const signup of [true, false]) {
      await page.fill("#email", "test@example.invalid");
      await page.fill("#password", "example");
      if (signup) await page.fill("#confirm", "example");
      await check();
      if (signup) {
        await page.locator("form .btn").click();
        await page.fill("#otp", "123456");
        await check();
      }
      if (width >= 1366)
        await page.waitForFunction(
          () => document.documentElement.scrollHeight <= innerHeight,
        );
      await page.locator("form .btn").click();
      await page.waitForURL("**/" + (signup ? "login" : "dashboard"));
    }
    await check();
    const emi = page.getByRole("region", { name: "EMI calculator" });
    const sip = page.getByRole("region", { name: "SIP calculator" });
    await sip.waitFor();
    assert.equal(checks, 0);
    await fit("Dashboard");
    assert.equal(await page.title(), "Dashboard | Vaultura");
    assert.equal(await sip.locator("output").innerText(), "₹11,61,695");
    assert.equal(
      await sip.locator(".estimate b").last().innerText(),
      "₹5,61,695",
    );
    await sip.getByRole("slider").nth(1).press("Home");
    assert.equal(await sip.locator("output").innerText(), "₹6,00,000");
    await sip.getByRole("button", { name: "EMI" }).click();
    assert.equal(await emi.locator("output").innerText(), "₹10,379");
    await emi.getByRole("slider").nth(1).press("Home");
    assert.equal(await emi.locator("output").innerText(), "₹8,333");
    for (let i = 1; i <= 2; i++) {
      await page.getByRole("button", { name: "New account" }).click();
      await page.locator("dialog .btn").click();
      await page.locator("dialog").waitFor({ state: "hidden" });
    }
    await fit("With accounts");
    await page.getByRole("combobox").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Privacy mode" }).click();
    assert.equal(await page.locator("code").innerText(), "••••••••");
    await check();
    await page.locator('a.shortcut[href="/accounts"]').click();
    await page.waitForURL("**/accounts");
    await page.reload();
    await page
      .getByRole("heading", { name: "Accounts", exact: true })
      .waitFor();
    assert(page.url().endsWith("/accounts"));
    assert.equal(checks, 1);
    offline = true;
    await page.reload();
    await page.getByRole("button", { name: "Try again" }).waitFor();
    assert(page.url().endsWith("/accounts"));
    offline = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await page.locator(".bank").waitFor();
    assert.equal(checks, 3);
    await page.getByRole("button", { name: "New account" }).click();
    await page.locator("dialog .btn").click();
    await page.waitForURL("**/login");
    await page.locator("#email").waitFor();
    assert.equal(checks, 3);
    await page.goto("http://127.0.0.1:4188/dashboard");
    await page.waitForURL("**/login");
    assert.equal(checks, 4);
    console.log("Passed", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.httpServer.close();
}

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
  let keys = [],
    systemUser = false;
  let signedIn = false,
    checks = 0,
    offline = false,
    opened = 0;
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON() || {};
    const ok = (data = {}) =>
      route.fulfill({ json: { success: true, data, message: "OK" } });
    if (path.endsWith("/logout") || path.endsWith("/update-password")) {
      signedIn = false;
      return ok();
    }
    if (path.endsWith("/update-profile")) return ok({ name: body.name });
    if (path.endsWith("/forgot-password") || path.endsWith("/reset-password"))
      return ok();
    if (path.startsWith("/api/transactions")) {
      keys.push(body.idempotencyKey);
      if (keys.length === 1) return route.abort();
      return ok({
        ...body,
        fromAccount: body.fromAccount || "d".repeat(24),
        _id: "c".repeat(24),
        createdAt: new Date(),
        status: "COMPLETED",
      });
    }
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
          systemUser,
        },
        message: "Test response",
      },
    });
  });
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
    [768, 1024],
    [390, 844],
  ]) {
    keys = [];
    systemUser = false;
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
      await page.locator("dialog[open] .btn").click();
      await page.locator("dialog[open]").waitFor({ state: "hidden" });
    }
    await fit("With accounts");
    await page.getByRole("combobox").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Privacy mode" }).click();
    assert.equal(await page.locator("code").innerText(), "••••••••");
    await check();
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const nav = (path) => page.locator('nav a[href="/' + path + '"]').click();
    await click("Privacy mode");
    await page.locator('a.shortcut[href="/transfer"]').click();
    await page.fill("#receiver", "b".repeat(24));
    await page.fill("#amount", "1200");
    await click("Review transfer");
    await check();
    await click("Confirm");
    await click("Retry");
    await page.locator(".receipt").waitFor();
    await check();
    assert(keys[0] && keys[0] === keys[1]);
    await click("New transfer");
    await page.fill("#receiver", "b".repeat(24));
    await page.fill("#amount", "1200");
    await click("Review transfer");
    await click("Confirm");
    await page.locator(".receipt").waitFor();
    assert.notEqual(keys[2], keys[0]);
    await page.getByText("View activity").click();
    await page.locator(".movement").first().click();
    await click("Close");
    await nav("profile");
    await click("Edit name");
    await page.fill("#name", "New Name");
    await click("Save changes");
    await page.getByText("New Name", { exact: true }).waitFor();
    await check();
    await nav("accounts");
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
    await page.locator("dialog[open] .btn").click();
    await page.waitForURL("**/login");
    await page.locator("#email").waitFor();
    assert.equal(checks, 3);
    await page.goto("http://127.0.0.1:4188/dashboard");
    await page.waitForURL("**/login");
    assert.equal(checks, 4);
    await page.getByText("Forgot password?").click();
    await page.locator(".recovery").waitFor();
    await page.fill("#email", "mock@example.invalid");
    await click("Send code");
    await page.fill("#reset-code", "123456");
    await click("Continue");
    async function passwords() {
      await page.fill("#newPassword", "password2");
      await page.fill("#confirmPassword", "password2");
      await check();
    }
    await passwords();
    await click("Reset password");
    await page.getByText("Password reset", { exact: true }).waitFor();
    await page.getByText("Back to sign in").click();
    await page.waitForURL("**/login");
    async function login() {
      await page.fill("#email", "mock@example.invalid");
      await page.fill("#password", "password2");
      await click("Sign in");
      await page.locator(".bank").waitFor();
    }
    await login();
    assert.equal(await page.locator('a[href="/funding"]').count(), 0);
    await nav("settings");
    await page.fill("#oldPassword", "password1");
    await passwords();
    await click("Change password");
    await page.waitForURL("**/login");
    systemUser = true;
    await login();
    await page.locator("summary.avatar").click();
    await page.getByText("Initial funding", { exact: true }).click();
    await page.fill("#receiver", "b".repeat(24));
    await page.fill("#amount", "1000");
    await click("Review funding");
    await click("Confirm");
    await page.locator(".receipt").waitFor();
    await page.locator("summary.avatar").click();
    await click("Sign out");
    await click("Confirm sign out");
    await page.waitForURL("**/login");
    console.log("Passed", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.httpServer.close();
}

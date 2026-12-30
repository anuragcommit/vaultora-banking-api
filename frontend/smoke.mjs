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
  await page.addInitScript(() => {
    window.clips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.clips.push(Math.round(this.buffer.duration * 100));
      return start.apply(this, args);
    };
  });
  let sends = 0;
  let application,
    expired = false;
  let keys = [],
    systemUser = false;
  let accounts = [],
    reads = 0;
  let signedIn = false,
    checks = 0,
    offline = false,
    opened = 0;
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const body =
      route.request().method() === "GET"
        ? {}
        : route.request().postDataJSON() || {};
    const ok = (data = {}) =>
      route.fulfill({ json: { success: true, data, message: "OK" } });
    if (
      path.startsWith("/api/accounts") &&
      route.request().method() === "GET"
    ) {
      assert(signedIn);
      if (path === "/api/accounts") {
        reads++;
        return ok(accounts);
      }
      if (path.endsWith("/closure-request")) return ok(null);
      const details = accounts.find(a=>path==="/api/accounts/"+a.accountId)
      if(details)return ok({...details,financialSummary:{totalCredit:5000,totalDebit:5000-details.balance}})
      const a = accounts.find(
        (a) => path === "/api/accounts/" + a.accountId + "/balance",
      );
      assert(a);
      a.balance = 2750;
      return ok({
        accountId: a.accountId,
        accountNumber: a.accountNumber,
        currency: a.currency,
        balance: a.balance,
      });
    }
    if(path==="/api/profile/me") return ok({profileStatus:"COMPLETED",onboardingStep:2});
    if (path.endsWith("/logout") || path.endsWith("/update-password")) {
      signedIn = false;
      return ok();
    }
    if (path.endsWith("/update-profile")) return ok({ name: body.name });
    if (path.endsWith("/forgot-password") || path.endsWith("/reset-password"))
      return ok();
    if (path.startsWith("/api/transactions")) {
      if(route.request().method()==="GET"){
        const transactions=keys.slice(1).map((k,i)=>({ledgerEntryId:String(i),transactionId:k,type:"DEBIT",amount:1200,accountNumber:accounts[0].accountNumber,createdAt:new Date(),status:"COMPLETED",counterpartyAccountNumber:"VLT2011234567890"}))
        if(path==="/api/transactions")return ok({transactions,pagination:{totalTransactions:transactions.length,totalPages:1}})
        return ok(transactions[0])
      }
      const funding = path.endsWith("/initial-funds");
      assert.deepEqual(
        Object.keys(body).sort(),
        funding
          ? ["amount", "idempotencyKey", "toAccount"]
          : [
              "amount",
              "fromAccountNumber",
              "idempotencyKey",
              "toAccountNumber",
            ],
      );
      if (!funding) {
        assert.equal(body.toAccountNumber, "VLT2011234567890");
        assert.equal(body.fromAccountNumber, "VLT1011234567891");
        assert.equal(body.amount, 1200);
      }
      keys.push(body.idempotencyKey);
      if (keys.length === 1) return route.abort();
      if (!funding) accounts[0].balance = keys.length === 2 ? 3800 : 2600;
      return ok({
        ...body,
        ...(funding
          ? { fromAccount: "d".repeat(24), _id: "c".repeat(24) }
          : { transactionId: "c".repeat(23) + keys.length, currency: "INR" }),
        createdAt: new Date(),
        status: "COMPLETED",
      });
    }
    if (path.endsWith("/login")) signedIn = true;
    if (path.endsWith("/current-user")) {
      checks++;
      if (offline) return route.abort();
    }
    if (path.endsWith("/eligibility")) {
      if (expired) {
        signedIn = false;
        return route.fulfill({ status: 401, json: { success: false } });
      }
      return ok({
        totalAccounts: opened,
        maximumAccounts: 2,
        remainingAccounts: 2 - opened,
        canCreateAccount: opened < 2,
        savingsAvailable: opened === 0,
        currentAvailable: opened < 2,
      });
    }
    if (path === "/api/accounts/send-otp") {
      assert.deepEqual(body, {
        accountType: opened ? "CURRENT" : "SAVINGS",
        nickname: "Travel",
        purpose: opened ? "BUSINESS" : "EDUCATION",
        termsAccepted: true,
      });
      application = body;
      sends++;
      return ok({ ...body, resendAfter: sends === 1 ? 1 : 60, expiresIn: 300 });
    }
    if (path.endsWith("/create-account")) {
      assert.deepEqual(Object.keys(body), ["otp"]);
      if (body.otp === "000000")
        return route.fulfill({
          status: 422,
          json: { message: "Invalid or expired OTP, or attempt limit reached" },
        });
      assert.equal(body.otp, "123456");
      opened++;
      const account = {
        ...application,
        accountId: "a".repeat(23) + opened,
        accountNumber: "VLT" + opened + "01123456789" + opened,
        balance: 0,
        isPrimary: opened === 1,
        status: "ACTIVE",
        currency: "INR",
        createdAt: new Date(),
      };
      accounts.push({
        ...account,
        status: opened === 2 ? "FROZEN" : "ACTIVE",
        balance: opened === 1 ? 5000 : 100,
      });
      return ok(account);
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
    [1440, 900],
    [1536, 864],
    [360, 800],
    [1920, 1080],
    [768, 1024],
    [390, 844],
  ]) {
    keys = [];
    systemUser = false;
    checks = 0;
    opened = 0;
    accounts = [];
    reads = 0;
    expired = false;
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
    if (width === 1366) await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("http://127.0.0.1:4188");
    await page.locator("h1").waitFor();
    const checkLayout = async () =>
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
    const toggle = page.getByRole("switch", { name: "Dark mode" });
    if (width === 1366) {
      assert.equal(await toggle.isChecked(), true);
      await page.emulateMedia({ colorScheme: "light" });
      await page.waitForFunction(() => !document.documentElement.classList.contains("dark"));
    }
    const check = async () => {
      if (!(await toggle.isVisible())) return checkLayout();
      for (let i = 0; i < 2; i++) {
        const before = await toggle.isChecked();
        await toggle.evaluate(button => button.click());
        await page.waitForFunction(dark =>
          document.documentElement.classList.contains("dark") === dark &&
          localStorage.appearance === (dark ? "dark" : "light"), !before);
        assert.equal(await toggle.isChecked(), !before);
        await checkLayout();
      }
    };
    await check();
    await page.locator("#features").waitFor();
    await fit("Home");
    assert.equal(reads, 0);
    await page.locator(".faq summary").first().click();
    await page.locator(".faq details[open] p").waitFor();
    const tools = page.locator("#planning .savings:visible");
    await tools.getByText("20Y", { exact: true }).click();
    assert.equal(await tools.getByRole("slider").last().inputValue(), "240");
    await tools
      .getByRole("button", { name: "Edit Monthly investment" })
      .click();
    const manual = tools.getByRole("spinbutton");
    await manual.fill("50001");
    assert.equal(await manual.getAttribute("aria-invalid"), "true");
    await manual.fill("50000");
    await manual.press("Enter");
    assert.equal(await tools.getByRole("slider").first().inputValue(), "50000");
    await tools.getByRole("button", { name: "Edit Duration" }).click();
    await manual.fill("36");
    await manual.press("Enter");
    assert.equal(
      await tools.getByText("3Y", { exact: true }).getAttribute("aria-pressed"),
      "true",
    );
    await tools.getByText("EMI", { exact: true }).click();
    assert.equal(
      await tools.getByRole("slider").first().getAttribute("max"),
      "10000000",
    );
    assert.equal(
      await tools.getByRole("slider").last().getAttribute("max"),
      "240",
    );
    await page.getByRole("button", { name: "History", exact: true }).click();
    await page.getByRole("button", { name: "Hide demo amounts" }).click();
    await page.getByRole("button", { name: "Current", exact: true }).click();
    for (const name of [
      "Review demo",
      "Continue",
      "Confirm demo",
      "Replay demo",
    ])
      await page.getByRole("button", { name, exact: true }).click();
    assert.equal(keys.length, 0);
    await page.getByRole("button",{name:"Receipt",exact:true}).click();
    await page.getByText("Demo receipt · D001").first().waitFor();
    await page.getByText("Read Our Story").click();
    await page.locator(".about-lead").waitFor();
    await page.getByRole("heading",{name:"Anurag Singh"}).waitFor();
    await page.locator(".founder img").evaluate(photo=>photo.decode());
    assert.equal(await page.locator(".developer canvas").count(), 0);
    await check();
    await page.locator('header a[href="/"]').click();
    await page.locator(".intro").waitFor();
    await page.evaluate(() =>
      window.scrollTo({ top: innerHeight * 0.3, behavior: "instant" }),
    );
    await page.waitForFunction(
      () =>
        Number(
          window.getComputedStyle(document.querySelector(".signature strong"))
            .opacity,
        ) > 0.95,
    );
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(
      () =>
        Number(
          window.getComputedStyle(document.querySelector(".signature strong"))
            .opacity,
        ) < 0.05,
    );
    assert.equal(checks, 0);
    const dark = await toggle.isChecked();
    await toggle.click();
    assert.equal(await toggle.isChecked(), !dark);
    await toggle.locator(dark ? ".lucide-sun" : ".lucide-moon").waitFor();
    await page.reload();
    assert.equal(await toggle.isChecked(), !dark);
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
      if (!signup && width === 1366) {
        const puppy = page.locator(".vaulty");
        await puppy.waitFor();
        await puppy.hover();
        await page.mouse.move(30, 50, { steps: 10 });
        assert.deepEqual(await page.evaluate(() => window.clips), []);
        for (let i = 1; i <= 10; i++) {
          await puppy.click();
          await page.waitForFunction(n => window.clips.length >= n, i);
        }
        assert.equal(await page.inputValue("#password"), "example");
        assert.equal(await page.inputValue("#email"), "test@example.invalid");
        const loginPath = "**/api/users/login";
        await page.route(loginPath, route => route.fulfill({
          status: 401, json: { message: "Invalid credentials" },
        }));
        for (let i = 1; i <= 5; i++) {
          await page.locator("form .btn").click();
          await page.waitForFunction(n => window.clips.length >= n, 10 + i);
        }
        await page.unroute(loginPath);
        assert.deepEqual(await page.evaluate(() => window.clips),
          [...Array(10).fill(62), ...Array(5).fill(25)]);
      }
      if (width >= 1366)
        await page.waitForFunction(
          () => document.documentElement.scrollHeight <= innerHeight,
        );
      await page.locator("form .btn").click();
      await page.waitForURL("**/" + (signup ? "login" : "accounts"));
    }
    await check();
    assert.equal(await toggle.isChecked(), !dark);
    const emi = page.getByRole("region", { name: "EMI calculator" });
    const sip = page.getByRole("region", { name: "SIP calculator" });
    await page.locator(".dashboard-title").waitFor();
    assert.equal(checks, 0);
    await fit("Accounts");
    assert.equal(await page.title(), "Accounts | Vaultora");
    await page.locator('nav a[href="/calculators"]').click();
    await sip.waitFor();
    await check();
    assert.equal(await sip.locator("output").innerText(), "₹11,61,695");
    assert.equal(
      await sip.locator(".estimate b").last().innerText(),
      "₹5,61,695",
    );
    await sip.getByRole("slider").nth(1).press("Home");
    assert.equal(await sip.locator("output").innerText(), "₹6,00,000");
    await page.getByRole("button", { name: "EMI", exact: true }).click();
    assert.equal(await emi.locator("output").innerText(), "₹10,379");
    await emi.getByRole("slider").nth(1).press("Home");
    assert.equal(await emi.locator("output").innerText(), "₹8,333");
    for (const name of [
      "Fixed Deposit",
      "Recurring Deposit",
      "Lump Sum",
      "Compound Interest",
      "Savings Goal",
      "Inflation",
    ]) {
      await page.getByRole("button", { name, exact: true }).click();
      await page.getByRole("slider").nth(1).press("Home");
      assert.equal(await page.locator(".estimate b").last().innerText(), "₹0");
      await page.getByRole("button", { name: "Reset", exact: true }).click();
      await check();
    }
    await page.locator('nav a[href="/accounts"]').click();
    for (let i = 1; i <= 2; i++) {
      await page.getByRole("button", { name: "New account" }).click();
      const form = page.locator(".opening");
      if (i === 2)
        assert(await form.locator(".choices button").first().isDisabled());
      await form
        .locator(".choices button")
        .nth(i - 1)
        .click();
      await page.fill("#nickname", "Travel");
      await page.selectOption("#purpose", i === 1 ? "EDUCATION" : "BUSINESS");
      await form.getByText("Review application").click();
      await form.getByRole("checkbox").check();
      await form.getByText("Send code").click();
      if (width === 1366 && i === 1) {
        await form
          .getByRole("button", { name: "Resend code", exact: true })
          .click();
        await form.getByText(/Resend in/).waitFor();
        assert.equal(sends, 2);
      }
      await page.fill("#opening-otp", "000000");
      await form.getByText("Verify and open").click();
      await form.getByRole("alert").waitFor();
      await page.fill("#opening-otp", "123456");
      await form.getByText("Verify and open").click();
      await form.getByText("Account opened", { exact: true }).waitFor();
      await form.getByRole("button", { name: "Reveal account number" }).click();
      assert((await form.locator("code").innerText()).startsWith("VLT"));
      await check();
      await form.getByText("Accounts overview").click();
      await page.locator("dialog[open]").waitFor({ state: "hidden" });
    }
    await page.getByRole("button", { name: "New account" }).click();
    await page.getByText(/reached the account limit/).waitFor();
    await page
      .locator(".opening")
      .getByRole("button", { name: "Close" })
      .click();
    await page.getByText(/All accounts.*5,100/).waitFor();
    assert.equal(reads, 3);
    await fit("With accounts");
    await page.getByLabel("Select account").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Privacy mode" }).click();
    assert.equal(await page.locator("code").innerText(), "••••••••");
    await check();
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const nav = async (path) => {
      const link = page.locator('nav a[href="/' + path + '"]');
      if (await link.isVisible()) return link.click();
      await page.locator("summary.avatar").click();
      await page.locator('.profile-menu a[href="/' + path + '"]').click();
    };
    await click("Privacy mode");
    await page.locator('a.shortcut[href="/transfer"]').click();
    await page.locator(".payment select").waitFor();
    assert.equal(await page.locator(".payment option").count(), 1);
    await page.fill("#receiver", "vlt1011234567891");
    await page.fill("#amount", "1200");
    await click("Review transfer");
    await page
      .locator(".payment form")
      .getByText("Choose a different receiver account.")
      .waitFor();
    assert.equal(keys.length, 0);
    await page.fill("#receiver", "vlt2 0112 3456 7890");
    await page.fill("#amount", "1200");
    await click("Review transfer");
    await check();
    await click("Confirm");
    await click("Retry");
    await page.locator(".receipt").waitFor();
    await check();
    assert(keys[0] && keys[0] === keys[1]);
    await click("New transfer");
    await page.fill("#receiver", "VLT2011234567890");
    await page.fill("#amount", "1200");
    await click("Review transfer");
    await click("Confirm");
    await page.locator(".receipt").waitFor();
    assert.notEqual(keys[2], keys[0]);
    await page.getByText("View activity").click();
    await check();
    await page.getByLabel("Search activity").fill("missing-record");
    await page.getByText("No transfers match these filters.").waitFor();
    await page.getByLabel("Search activity").clear();
    await page.locator(".movement").first().click();
    await click("Close");
    await nav("accounts");
    await page.getByLabel("Select account").selectOption({index:0});
    const flow=page.locator(".session-flow");
    await flow.locator(".flow-values").getByText("₹2,400",{exact:true}).waitFor();
    await click("Credit"); await flow.locator(".flow-none").waitFor();
    await click("Debit"); await click("Custom");
    await flow.locator(".cash-bars button").last().focus();
    assert.match(await flow.getByRole("status").innerText(),/IST/);
    await check();
    await nav("profile");
    await page.locator("aside .exit").click();
    await click("Cancel");
    await click("Change password");
    await page.locator(".password-dialog #oldPassword").waitFor();
    await click("Close");
    await click("Edit name");
    await page.fill("#name", "New Name");
    await click("Save changes");
    await page.getByText("New Name", { exact: true }).waitFor();
    await check();
    await nav("accounts");
    await page.waitForURL("**/accounts");
    await page.getByText("Details", { exact: true }).click();
    await page.waitForURL("**/accounts?view=details");
    accounts[1] = {
      accountId: accounts[1].accountId,
      currency: "INR",
      balance: 100,
      status: "ACTIVE",
      createdAt: accounts[1].createdAt,
    };
    await page.reload();
    await page
      .getByRole("heading", { name: "Accounts", exact: true })
      .waitFor();
    assert(page.url().endsWith("/accounts?view=details"));
    await page.getByText(/2,700.00/).waitFor();
    assert.equal(reads, 6);
    await page
      .getByText("Account number unavailable", { exact: true })
      .waitFor();
    await nav("accounts");
    await page.getByLabel("Select account").selectOption({ index: 1 });
    await page
      .getByText("Account number unavailable", { exact: true })
      .waitFor();
    await page.getByText("Details", { exact: true }).click();
    await page.getByRole("button", { name: "Refresh balance" }).first().click();
    await page.getByText(/2,850.00/).waitFor();
    await check();
    assert.equal(checks, 1);
    offline = true;
    await page.reload();
    await page.getByRole("button", { name: "Try again" }).waitFor();
    assert(page.url().endsWith("/accounts?view=details"));
    offline = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await page.locator(".bank").waitFor();
    assert.equal(checks, 3);
    expired = true;
    await page.getByRole("button", { name: "New account" }).click();

    await page.waitForURL("**/login");
    await page.locator("#email").waitFor();
    assert.equal(checks, 3);
    await page.goto("http://127.0.0.1:4188/dashboard");
    await page.waitForURL("**/login");
    assert.equal(checks, 4);
    await page.getByText("Forgot password?").click();
    await page.locator(".recovery").waitFor();
    assert.equal(await toggle.isChecked(), !dark);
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
    await page.goto("http://127.0.0.1:4188/");
    await page.waitForURL("**/accounts");
    assert.equal(await page.locator('nav a[href="/dashboard"]').count(), 0);
    await nav("settings");
    await page.locator(".settings").waitFor();
    await click("Payments");await page.getByText("Manage favourites").waitFor();
    await click("Account preferences");await check();await click("Login & devices");
    await page.waitForFunction(() => {
      const footer = document
        .querySelector(".site-footer")
        .getBoundingClientRect();
      return (
        footer.bottom >= innerHeight - 90 &&
        footer.top >=
          document.querySelector(".settings").getBoundingClientRect().bottom - 1
      );
    });
    assert.equal(await page.locator("#oldPassword").count(), 0);
    assert.equal(
      await page
        .locator(".settings .action-row")
        .evaluate((el) => window.getComputedStyle(el).cursor),
      "pointer",
    );
    await click("Change password");
    await page.fill("#oldPassword", "password1");
    await passwords();
    await page.locator(".password-dialog form .btn").click();
    await page.waitForURL("**/login");
    systemUser = true;
    await login();
    await page.locator("summary.avatar").click();
    await page.getByText("Initial funding", { exact: true }).click();
    await page.fill("#receiver", "b".repeat(24));
    await page.fill("#amount", "1000");
    await check();
    await click("Review funding");
    await click("Confirm");
    await page.locator(".receipt").waitFor();
    await click("Logout");
    await click("Confirm sign out");
    await page.waitForURL("**/login");
    if (width === 390) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("http://127.0.0.1:4188/");
      await page.locator(".signature strong").waitFor();
      assert.equal(
        await page
          .locator(".signature strong")
          .evaluate((el) => window.getComputedStyle(el).opacity),
        "1",
      );
      await click("Menu");
      await page.locator(".menu-links").getByText("Our Story").click();
      await page.waitForURL("**/about");
      await check();
    }
    console.log("Passed", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.httpServer.close();
}

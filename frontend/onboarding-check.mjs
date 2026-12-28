import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 4194, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    colorScheme: "light",
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const base = "http://127.0.0.1:4194";
  let profile = { profileStatus: "INCOMPLETE", onboardingStep: 0 },
    reads = 0,
    saves = 0,
    checks = 0,
    completions = 0,
    updates = 0,
    signed = false;
  const user = {
    userId: "1",
    name: "Test Customer",
    email: "test@example.invalid",
  };
  const personal = ["dateOfBirth", "gender", "mobileNumber", "nationality"];
  const work = ["employmentType", "incomeRange", "occupation"];
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.slice(4);
    const ok = (data) => route.fulfill({ json: { success: true, data } });
    const fail = (status, message) =>
      route.fulfill({ status, json: { success: false, message } });
    if (path === "/users/login") signed = true;
    if (!signed) return fail(401, "Sign in");
    if (path === "/users/login" || path === "/users/current-user")
      return ok(user);
    if (path === "/accounts") return ok([]);
    if (path === "/profile/me" && req.method() === "GET") {
      reads++;
      return ok(profile);
    }
    if (path === "/profile/check-vaultora-id") {
      checks++;
      const vaultoraId = url.searchParams.get("vaultoraId");
      assert.match(vaultoraId, /^[a-z0-9._-]{3,30}@vaultora$/);
      return ok({ vaultoraId, available: vaultoraId !== "taken@vaultora" });
    }
    const body = req.postDataJSON();
    if (path === "/profile/complete") {
      assert.equal(req.method(), "POST");
      assert.deepEqual(body, {});
      if (++completions === 1) return fail(409, "Vaultora ID is already taken");
      profile.profileStatus = "COMPLETED";
      return ok(profile);
    }
    assert.equal(req.method(), "PATCH");
    if (path === "/profile/onboarding") {
      assert.deepEqual(
        Object.keys(body).sort(),
        body.gender ? personal : [...work, "vaultoraId"],
      );
      if (++saves === 1) return fail(503, "Retry");
      profile = {
        ...profile,
        ...body,
        customerId: "VLT-1234-5678",
        profileStatus: "IN_PROGRESS",
        onboardingStep: body.vaultoraId || profile.vaultoraId ? 2 : 1,
      };
      return ok(profile);
    }
    if (path === "/profile/me") {
      updates++;
      assert.deepEqual(Object.keys(body).sort(), work);
      Object.assign(profile, body);
      return ok(profile);
    }
    errors.push(path);
    return route.abort();
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  async function login() {
    await page.fill("#email", user.email);
    await page.fill("#password", "password1");
    await click("Sign in");
  }
  await page.goto(base + "/onboarding");
  await page.waitForURL("**/login");
  await login();
  await click("Get started");
  assert.equal(reads, 1);
  await page.fill("#dateOfBirth", "2020-01-01");
  await page.selectOption("#gender", "OTHER");
  await page.fill("#mobileNumber", "123");
  await click("Continue");
  await see("You must be at least 18 years old.");
  await see("Enter 10 digits starting with 6–9.");
  assert.equal(saves, 0);
  await page.fill("#dateOfBirth", "1998-12-20");
  await page.fill("#mobileNumber", "9876543210");
  await click("Continue");
  await see("Service unavailable. Please try again later.");
  await click("Continue");
  await page.waitForSelector("#occupation");
  await click("Complete Later");
  await see("Finish setting up your profile");
  await page.reload();
  await see("Finish setting up your profile");
  await page.getByText("New account", { exact: true }).click();
  await page.waitForSelector("#occupation");
  await click("Complete Later");
  await page.goto(base + "/transfer");
  await see("Complete your profile to transfer money");
  await page.getByText("Complete Profile", { exact: true }).click();
  await page.waitForSelector("#occupation");
  await click("Previous");
  assert.equal(await page.inputValue("#mobileNumber"), "9876543210");
  await click("Continue");
  await page.waitForSelector("#occupation");
  signed = false;
  await page.reload();
  await page.waitForURL("**/login");
  await login();
  await page.waitForSelector("#occupation");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole("switch").click();
  assert(await page.locator("html.dark").count());
  await page.fill("#occupation", "Engineer");
  await page.selectOption("#employmentType", "SALARIED");
  await page.selectOption("#incomeRange", "5L_TO_10L");
  await page.fill("#vaultoraId", "a@vaultora");
  await page.locator("small[role=alert]").waitFor();
  await page.fill("#vaultoraId", "taken@vaultora");
  await see("Already taken. Try another ID.");
  await page.fill("#vaultoraId", "Test@vaultora");
  await see("Available");
  await click("Continue");
  await see("Review your details");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.reload();
  await see("Review your details");
  await page.evaluate(() => document.fonts.ready);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight,
    ),
  );
  await page.setViewportSize({ width: 360, height: 800 });
  await click("Edit Personal details");
  await click("Continue");
  await click("Confirm & complete");
  await see("Already taken. Try another ID.");
  await page.fill("#vaultoraId", "test2@vaultora");
  await see("Available");
  await click("Continue");
  await click("Confirm & complete");
  await see("Profile complete");
  await see("VLT-1234-5678");
  await see("test2@vaultora");
  await page.waitForURL("**/accounts");
  await page.goto(base + "/profile");
  await click("Edit details");
  await page.fill("#occupation", "Designer");
  await click("Save details");
  await see("Designer");
  assert.equal(
    await page.evaluate(() =>
      JSON.stringify(localStorage).includes("9876543210"),
    ),
    false,
  );
  signed = false;
  await page.reload();
  await page.waitForURL("**/login");
  await login();
  await page.locator(".bank").waitFor();
  await page.waitForURL("**/accounts");
  assert.deepEqual(
    { reads, saves, checks, completions, updates },
    { reads: 7, saves: 6, checks: 3, completions: 2, updates: 1 },
  );
  assert.deepEqual(errors, []);
  console.log("Onboarding passed");
} finally {
  await browser?.close();
  server.httpServer.close();
}

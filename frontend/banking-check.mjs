import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 4215, strictPort: true },
});
const b = await chromium.launch(
  process.env.CHROME
    ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] }
    : { channel: "msedge" },
);
const p = await b.newPage(),
  errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(9000);
let a = {
    accountId: "a".repeat(24),
    accountNumber: "VLT1011234567891",
    nickname: "Daily",
    accountType: "SAVINGS",
    balance: 1100,
    status: "ACTIVE",
    currency: "INR",
    createdAt: new Date(),
    isPrimary: false,
  },
  items = [],
  sent, closure = null, resolutions = 0;
const t = {
  ...a,
  type: "DEBIT",
  amount: 100,
  status: "COMPLETED",
  counterpartyAccountNumber: "VLT2011234567890",
  ledgerEntryId: "1",
  transactionId: "ref123",
};
await p.route("**/api/**", (r) => {
  const req = r.request(),
    path = new URL(req.url()).pathname.slice(4),
    body = req.postDataJSON() || {},
    ok = (data) => r.fulfill({ json: { success: true, data, message: "OK" } });
  if (path === "/users/current-user")
    return ok({ userId: "abc", name: "Anu", email: "demo@example.org" });
  if (path === "/profile/me") return ok({ profileStatus: "COMPLETED" });
  if (path === "/accounts") return ok([a]);
  if (path.endsWith("/nickname")) {
    a.nickname = body.nickname;
    return ok(a);
  }
  if (path.endsWith("/primary")) {
    a.isPrimary = true;
    return ok(a);
  }
  if (path.endsWith("/closure-request/cancel")) {
    closure.status = "CANCELLED";
    return ok(closure);
  }
  if (path.endsWith("/closure-request")) {
    if (req.method() === "POST") closure = { status: "PENDING", requestId: "req123" };
    return ok(closure);
  }
  if (path.startsWith("/accounts/"))
    return ok({
      ...a,
      financialSummary: { totalCredit: 1200, totalDebit: 100 },
    });
  if (path === "/transactions/1")
    return ok({
      ...t,
      senderAccountNumber: a.accountNumber,
      receiverAccountNumber: t.counterpartyAccountNumber,
    });
  if (path.endsWith("resolve-vaultora-id"))
    return ok({
      recipientName: "Test Recipient",
      maskedAccountNumber: "••••7890",
      destinationReference: "verified-" + ++resolutions,
    });
  if (path === "/transactions" && req.method() === "GET")
    return ok({
      transactions: [t],
      pagination: { totalTransactions: 1, totalPages: 1 },
    });
  if (path === "/transactions") {
    if (!sent) {
      sent = body;
      return r.abort();
    }
    assert.deepEqual(body, sent);
    return ok({
      ...t,
      fromAccountNumber: a.accountNumber,
      toAccountNumber: t.counterpartyAccountNumber,
    });
  }
  if (path.startsWith("/favourites")) {
    if (req.method() === "POST")
      items = [{ ...body, available: true, favouriteId: "f" }];
    if (req.method() === "PATCH") items[0].nickname = body.nickname;
    if (req.method() === "DELETE") {
      items = [];
      return ok(null);
    }
    return ok(items);
  }
  return r.abort();
});
const goto = (path) => p.goto("http://127.0.0.1:4215/" + path),
  click = (name) => p.getByRole("button", { name, exact: true }).click(),
  see = (s) => p.getByText(s, { exact: false }).first().waitFor();
try {
  await goto("accounts");
  await see("Lifetime credit");
  await goto("accounts?view=details");
  await p.fill("[name=nickname]", "Spending");
  await click("Save");
  await see("Spending");
  await click("Make primary for Vaultora ID payments");
  await see("Primary account for");
  await click("Request account closure");
  await click("Submit request");
  await see("req123");
  await p.reload();
  await click("Cancel closure request");
  await see("CANCELLED");
  await goto("transactions");
  await p.locator(".movement").first().click();
  await see("ref123");
  await click("Close");
  await p.setViewportSize({ width: 375, height: 812 });
  await goto("favourites");
  await click("+ Add");
  await p.fill("[name=nickname]", "My friend");
  await p.selectOption("[name=kind]", "id");
  await p.fill("[name=receiver]", "friend");
  await click("Save");
  await click("Rename");
  await p.fill("[name=nickname]", "Friend two");
  await click("Save");
  await see("Friend two");
  await p.getByLabel("Search favourites").fill("Friend");
  await p.waitForResponse((r) => r.url().endsWith("/favourites?search=Friend"));
  await p.getByText("Pay", { exact: true }).click();
  await p.fill("#amount", "100");
  await click("Review transfer");
  await see("Test Recipient");
  await click("Confirm");
  await see("Outcome unconfirmed");
  await click("Cancel");
  await click("Review transfer");
  await click("Confirm");
  await p.locator(".receipt").waitFor();
  assert.equal(resolutions, 2);
  assert.equal(sent.destinationReference, "verified-1");
  assert.equal(sent.toVaultoraId, "friend@vaultora");
  assert(!sent.toAccountNumber);
  await goto("favourites");
  await click("Remove");
  await p.locator("dialog[open] button.btn").click();
  await see("Save an account number");
  assert.deepEqual(errors, []);
  console.log("Banking checks passed");
} catch (e) {
  console.log(errors, await p.locator("body").innerText());
  throw e;
} finally {
  await b.close();
  server.httpServer.close();
}

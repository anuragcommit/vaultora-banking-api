import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import jwt from "jsonwebtoken";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "isolated-test-key";
process.env.OTP_SECRET = "isolated-otp-key";

const emails = [];
nodemailer.createTransport = () => ({
    sendMail: async message => ({ messageId: emails.push(message), accepted: [message.to] })
});

const { default: app } = await import("../src/app.js");
const { User, Account, CustomerProfile, Ledger, Notification, NotificationPreference } = mongoose.models;

let server, db, directory, uri;
let alice, bob, carol, dave, system;
let sender, second, receiver, funding;

before(async () => {
    directory = mkdtempSync(join(tmpdir(), "vaultora-tests-"));
    const port = 30000 + Math.floor(Math.random() * 10000);
    const host = "127.0.0.1:" + port;
    const address = "mongodb://" + host + "/vaultora_test";

    db = spawn("mongod", [
        "--dbpath", directory, "--port", String(port), "--bind_ip", "127.0.0.1",
        "--replSet", "vaultoraTest", "--logpath", join(directory, "mongo.log")
    ], { windowsHide: true });

    await once(db, "spawn");
    const client = new mongoose.mongo.MongoClient(address + "?directConnection=true");

    try {
        const admin = client.db("admin");
        const options = await admin.command({ getCmdLineOpts: 1 });
        assert.equal(options.parsed.storage.dbPath, directory);
        await admin.command({
            replSetInitiate: { _id: "vaultoraTest", members: [{ _id: 0, host }] }
        });
    } finally {
        await client.close();
    }

    uri = address + "?replicaSet=vaultoraTest";
    await mongoose.connect(uri);
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));

    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    [alice, bob, carol, dave, system] = await User.create(
        ["alice", "bobby", "carol", "dave", "system"].map(name => ({
            name, email: name + "@example.test", password: " Password ", systemUser: name === "system"
        }))
    );

    await CustomerProfile.create([alice, bob].map(user => ({
        user: user.id, profileStatus: "COMPLETED", vaultoraId: user.name + "@vaultora"
    })));

    [sender, second, receiver, funding] = await Account.create(
        [alice, alice, bob, system].map((user, index) => ({
            user: user.id,
            accountType: ["SAVINGS", "CURRENT", "SAVINGS", "SYSTEM"][index],
            accountNumber: "VLT" + [1, 2, 1, 9][index] + "01123456789" + index,
            purpose: index === 3 ? "SYSTEM_FUNDING" : "OTHER",
            nickname: "Test account",
            termsAcceptedAt: new Date(),
            isPrimary: index === 0 || index === 2
        }))
    );
});

after(async () => {
    server?.close();
    await mongoose.disconnect();

    if (db?.pid && db.exitCode === null && !db.signalCode) {
        db.kill();
        await once(db, "exit");
    }

    if (directory) {
        rmSync(directory, { recursive: true, force: true, maxRetries: 5 });
    }
});

async function request(method, path, user, body, expected = 200) {
    const headers = { "Content-Type": "application/json" };

    if (user) {
        headers.Authorization = "Bearer " + jwt.sign({ userId: user.id }, process.env.JWT_SECRET);
    }

    const response = await fetch("http://127.0.0.1:" + server.address().port + "/api/" + path, {
        method, headers, body: JSON.stringify(body)
    });

    const result = await response.json();

    if (expected === null) {
        return response.status;
    }

    assert.equal(response.status, expected, path + " " + result.message);
    return { ...result.data, cookie: response.headers.get("set-cookie") };
}

async function waitFor(check) {
    for (let i = 0; i < 100; i++) {
        if (await check()) return;
        await delay(30);
    }

    assert.fail("Background notification missing");
}

test("login rejects invalid bodies and preserves password whitespace and cookie scope", async () => {
    const email = alice.email;

    for (const password of [undefined, [], {}, "   "]) {
        await request("POST", "users/login", null, { email, password }, 400);
    }

    await request("POST", "users/login", null, undefined, 400);
    await request("POST", "users/login", null, { email: [], password: "wrong" }, 400);
    await request("POST", "users/login", null, { email, password: "Password" }, 401);

    const login = await request("POST", "users/login", null, { email: email.toUpperCase(), password: " Password " });
    assert.equal(login.vaultoraId, "alice@vaultora");
    assert.match(login.cookie, /Max-Age=900; Path=\/.*HttpOnly; SameSite=Strict/);
    assert.doesNotMatch(login.cookie, /Secure/);
    const logout = await request("POST", "users/logout", alice);
    assert.match(logout.cookie, /Path=\/.*1970.*HttpOnly; SameSite=Strict/);
    assert.doesNotMatch(logout.cookie, /Max-Age/);
});

test("legacy draft migration defaults to dry run, skips completed users and is repeatable", async () => {
    await CustomerProfile.create({ user: carol.id, vaultoraId: "legacy@vaultora", customerId: "VLT-1111-2222" });
    const file = fileURLToPath(new URL("../scripts/migrateDraftVaultoraIds.js", import.meta.url));
    const migrate = (...args) => execFileSync(process.execPath, [file, ...args], {
        env: { ...process.env, MONGODB_URI: uri }, encoding: "utf8"
    });

    assert.match(migrate("--dry-run"), /migrate: 1/);
    assert.match(migrate("--apply"), /Migrated drafts: 1/);
    assert.match(migrate("--apply"), /Migrated drafts: 0/);
    const profile = await request("GET", "profile/me", carol);
    assert.equal(profile.vaultoraId, "legacy@vaultora");
    assert.equal(profile.customerId, "VLT-1111-2222");
    assert.equal((await request("GET", "profile/me", bob)).vaultoraId, "bobby@vaultora");
});

test("drafts share requested IDs and only one concurrent completion wins", async () => {
    const draft = {
        dateOfBirth: "1995-01-01", gender: "OTHER", mobileNumber: "9876543210", occupation: "Teacher",
        employmentType: "SALARIED", incomeRange: "2.5L_TO_5L", vaultoraId: " Shared@vaultora "
    };

    for (const user of [carol, dave]) {
        const saved = await request("PATCH", "profile/onboarding", user, draft);
        assert.equal(saved.onboardingStep, 2);
        assert.equal(saved.vaultoraId, "shared@vaultora");
        assert.equal(saved.requestedVaultoraId, undefined);
        assert.equal((await CustomerProfile.findOne({ user: user.id })).vaultoraId, undefined);
    }

    const path = "profile/check-vaultora-id?vaultoraId=Shared@vaultora";
    assert.equal((await request("GET", path, alice)).available, true);
    const statuses = await Promise.all([carol, dave].map(user =>
        request("POST", "profile/complete", user, {}, null)
    ));
    assert.deepEqual(statuses.sort(), [200, 409]);
    assert.equal((await request("GET", path, alice)).available, false);
    assert.equal(await CustomerProfile.countDocuments({ requestedVaultoraId: "shared@vaultora" }), 1);
    await request("PATCH", "profile/onboarding", alice, draft, 409);
});

test("account opening OTP and post-commit alerts respect independent preferences", async () => {
    const profile = await CustomerProfile.findOne({ vaultoraId: "shared@vaultora" });
    const user = profile.user.equals(carol.id) ? carol : dave;
    await waitFor(() => Notification.exists({ user: user.id, type: "ONBOARDING_COMPLETED" }));
    await request("PATCH", "notification-preferences", user, { accountActivityEmail: false });
    await request("POST", "accounts/send-otp", user, {
        accountType: "SAVINGS", nickname: "My savings", purpose: "SALARY", termsAccepted: true
    });
    const email = emails.find(mail => mail.to === user.email && mail.subject.includes("Account Opening"));
    const otp = email.text.match(/\b\d{6}\b/)[0];
    const account = await request("POST", "accounts/create-account", user, { otp }, 201);
    assert.equal(account.isPrimary, true);
    await waitFor(() => Notification.exists({ user: user.id, type: "ACCOUNT_CREATED", account: account.accountId }));
    assert.equal(emails.filter(mail => mail.to === user.email).length, 1);
});

test("closure status, ownership, concurrent cancellation and re-request", async () => {
    const path = "accounts/" + second.id + "/closure-request";
    await request("GET", path, bob, undefined, 404);
    assert.equal((await request("GET", path, alice)).requestId, undefined);
    await request("POST", path, alice, { reason: "test" }, 201);
    assert.equal((await request("GET", path, alice)).status, "PENDING");
    const statuses = await Promise.all([1, 2].map(() => request("PATCH", path + "/cancel", alice, {}, null)));
    assert.deepEqual(statuses.sort(), [200, 409]);
    const result = await request("GET", path, alice);
    assert.equal(result.status, "CANCELLED");
    assert.ok(result.cancelledAt);
    await request("POST", path, alice, {}, 201);
    await request("PATCH", path + "/cancel", alice);
});

test("primary changes only notify on a real switch", async () => {
    for (const account of [second, second, sender]) {
        await request("PATCH", "accounts/" + account.id + "/primary", alice);
    }

    const filter = { user: alice.id, type: "PRIMARY_ACCOUNT_CHANGED" };
    await waitFor(async () => await Notification.countDocuments(filter) === 2);
    assert.equal(await Notification.countDocuments({ user: alice.id, type: "ACCOUNT_CLOSURE_CANCELLED" }), 2);
});

test("system funding checks authorization, eligibility, locking and replay", async () => {
    const path = "transactions/system/initial-funds";
    const body = { toAccount: sender.id, amount: 100, idempotencyKey: "seed" };
    await request("POST", path, alice, body, 403);
    await request("POST", path, system, { ...body, toAccount: funding.id }, 400);
    await Account.updateOne({ _id: funding.id }, { status: "FROZEN" });
    await request("POST", path, system, body, 404);
    await Account.updateOne({ _id: funding.id }, { status: "ACTIVE" });
    await Account.updateOne({ _id: sender.id }, { status: "FROZEN" });
    await request("POST", path, system, body, 404);
    await Account.updateOne({ _id: sender.id }, { status: "ACTIVE" });
    const result = await request("POST", path, system, body, 201);
    assert.equal(result.idempotencyKey, undefined);
    assert.equal((await request("POST", path, system, body))._id, result._id);
    assert.equal(await sender.getBalance(), 100);
    await waitFor(() => Notification.exists({ user: alice.id, transaction: result._id }));
    assert.equal(await Notification.countDocuments({ transaction: result._id }), 1);
});

test("preferences default without writes, concurrent false updates and mandatory security alerts", async () => {
    const path = "notification-preferences";
    await request("GET", path, null, undefined, 401);
    assert.equal((await request("GET", path, bob)).loginEmail, true);
    assert.equal(await NotificationPreference.countDocuments({ user: bob.id }), 0);

    for (const body of [{}, { transactionEmail: "false" }, { otp: false }]) {
        await request("PATCH", path, bob, body, 400);
    }

    await Promise.all([
        request("PATCH", path, bob, { transactionEmail: false }),
        request("PATCH", path, bob, { loginEmail: false, inAppAccountActivity: false })
    ]);
    const saved = await request("GET", path, bob);
    assert.equal(saved.transactionEmail, false);
    assert.equal(saved.loginEmail, false);
    await request("POST", "users/update-password", bob, {
        oldPassword: " Password ", newPassword: "changed", confirmPassword: "changed"
    });
    await waitFor(() => Notification.exists({ user: bob.id, type: "PASSWORD_CHANGED" }));
    await request("POST", "users/forgot-password", null, { email: bob.email });
    const resetEmail = () => emails.find(mail => mail.to === bob.email && mail.subject.includes("Password Reset"));
    await waitFor(resetEmail);
    const otp = resetEmail().text.match(/\b\d{6}\b/)[0];
    await request("POST", "users/reset-password", null, {
        email: bob.email, otp, newPassword: "updated", confirmPassword: "updated"
    });
    await waitFor(() => Notification.exists({ user: bob.id, type: "PASSWORD_RESET" }));
});

test("Vaultora transfers mask counterparties, deduplicate notifications and isolate remarks", async () => {
    const vaultoraId = "bobby@vaultora";
    const { destinationReference } = await request("POST", "transactions/resolve-vaultora-id", alice, { vaultoraId });
    const body = {
        fromAccountNumber: sender.accountNumber, toVaultoraId: vaultoraId,
        destinationReference, amount: 15, idempotencyKey: "payment"
    };

    const result = await request("POST", "transactions", alice, body, 201);
    const replay = await request("POST", "transactions", alice, body);
    assert.equal(result.toAccountNumber, "VLT*********" + receiver.accountNumber.slice(-4));
    assert.equal(replay.toAccountNumber, result.toAccountNumber);
    assert.equal(result.toVaultoraId, vaultoraId);
    assert.equal(result.destinationReferenceHash, undefined);
    assert.equal(result.idempotencyKey, undefined);
    const filter = { transaction: result.transactionId };
    await waitFor(async () => await Notification.countDocuments(filter) === 2);
    assert.equal(emails.filter(mail => mail.to === bob.email && mail.subject.includes("Credit")).length, 0);
    assert.equal(await sender.getBalance(), 85);
    const entries = await Ledger.find(filter).lean();
    assert.equal(entries.length, 2);
    const debit = "transactions/" + entries.find(entry => entry.type === "DEBIT")._id;
    const credit = "transactions/" + entries.find(entry => entry.type === "CREDIT")._id;
    await request("PATCH", debit + "/remarks", bob, { remarks: "other" }, 404);
    await request("PATCH", debit + "/remarks", alice, { remarks: "x".repeat(201) }, 400);
    await request("PATCH", debit + "/remarks", alice, { remarks: " rent " });
    await request("PATCH", credit + "/remarks", bob, { remarks: "income" });
    assert.equal((await request("GET", debit, alice)).remarks, "rent");
    const receipt = await request("GET", credit, bob);
    assert.equal(receipt.remarks, "income");
    assert.equal(receipt.receiverAccountNumber, receiver.accountNumber);
    assert.equal(receipt.senderAccountNumber, "VLT*********" + sender.accountNumber.slice(-4));
    const history = await request("GET", "transactions?type=DEBIT", alice);
    assert.equal(history.transactions[0].counterpartyAccountNumber, result.toAccountNumber);
    assert.equal(history.transactions[0].remarks, "rent");
    await request("PATCH", debit + "/remarks", alice, { remarks: "" });
    assert.equal((await request("GET", debit, alice)).remarks, null);
    assert.deepEqual(await Ledger.find(filter).lean(), entries);
    assert.equal(await Notification.countDocuments(filter), 2);
});

test("account transfers mask external numbers and preserve self-transfer sides", async () => {
    const body = { fromAccountNumber: sender.accountNumber, amount: 5 };
    for (const account of [receiver, second]) {
        const payment = { ...body, toAccountNumber: account.accountNumber, idempotencyKey: account.id };
        const result = await request("POST", "transactions", alice, payment, 201);
        const replay = await request("POST", "transactions", alice, payment);
        assert.equal(result.toAccountNumber === account.accountNumber, account === second);
        assert.equal(replay.toAccountNumber, result.toAccountNumber);

        if (account === second) {
            const entries = await Ledger.find({ transaction: result.transactionId });
            for (const entry of entries) {
                await request("PATCH", "transactions/" + entry.id + "/remarks", alice, { remarks: entry.type });
            }
            for (const entry of entries) {
                const receipt = await request("GET", "transactions/" + entry.id, alice);
                assert.equal(receipt.remarks, entry.type);
                assert.equal(receipt.receiverAccountNumber, second.accountNumber);
            }
        }
    }
});

test("notifications filter, paginate and retain original read timestamps", async () => {
    const path = "notifications";
    await waitFor(async () => await Notification.countDocuments({ user: alice.id, type: "TRANSACTION_DEBIT" }) === 3);
    await request("GET", path + "?isRead=0", alice, undefined, 400);
    await request("GET", path + "?limit=101", alice, undefined, 400);
    const page = await request("GET", path + "?isRead=false&limit=1&type=TRANSACTION_DEBIT", alice);
    assert.equal(page.pagination.totalPages, 3);
    const [item] = page.notifications;
    assert.equal(item.deduplicationKey, undefined);
    const read = path + "/" + item._id + "/read";
    await request("PATCH", read, bob, {}, 404);
    const first = await request("PATCH", read, alice);
    assert.ok(first.readAt);
    assert.equal((await request("PATCH", read, alice)).readAt, first.readAt);
    const count = await request("GET", path + "/unread-count", alice);
    assert.ok(count.unreadCount > 0);
    assert.equal((await request("PATCH", path + "/read-all", alice)).modifiedCount, count.unreadCount);
    assert.equal((await request("PATCH", path + "/read-all", alice)).modifiedCount, 0);
    assert.equal((await request("GET", path + "/unread-count", alice)).unreadCount, 0);
    assert.ok((await request("GET", path + "/unread-count", bob)).unreadCount > 0);
});

test("login throttles repeated attempts for the same normalized email", async () => {
    const body = { email: "missing@example.test", password: "unknown" };
    for (let i = 0; i < 10; i++) {
        await request("POST", "users/login", null, body, 401);
    }

    body.email = body.email.toUpperCase();
    await request("POST", "users/login", null, body, 429);
});

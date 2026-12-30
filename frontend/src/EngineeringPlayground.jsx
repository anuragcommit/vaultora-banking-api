import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Check,
  X,
  AlertTriangle,
  Copy,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  GitBranch,
  Zap,
  Lock,
  UserX,
  Ban,
  SearchX,
  ChevronDown,
  Code2,
} from "lucide-react";
import { toast } from "sonner";
import { money } from "./Projection";
import "./showcase.css";

const SIMPLE_STEPS = [
  {
    id: 0,
    title: "Request sent",
    short: "You tap Pay",
    plain: "Your browser sends the transfer details along with your login cookie and a unique retry key.",
    range: [0, 2],
  },
  {
    id: 1,
    title: "Accounts checked",
    short: "Who is sending & receiving",
    plain: "Vaultora checks that you own the sender account, the recipient exists, and both accounts are active.",
    range: [3, 5],
  },
  {
    id: 2,
    title: "Safety checks",
    short: "No duplicates or overdrafts",
    plain: "It checks whether this exact payment already ran, and recalculates your real balance from the ledger.",
    range: [6, 7],
  },
  {
    id: 3,
    title: "Saved together",
    short: "Debit + credit at once",
    plain: "Inside one database transaction, both accounts are locked and the debit and credit are saved together.",
    range: [8, 11],
  },
  {
    id: 4,
    title: "Final receipt",
    short: "Result sent back",
    plain: "Vaultora sends back a clear confirmation (or error) with masked account numbers.",
    range: [12, 12],
  },
];

const STAGES = [
  {
    name: "Request received",
    concept: "Express 5 router",
    why: "Parses JSON body & HTTP-only cookie via express.json() and cookieParser().",
    file: "backend/src/routes/transaction.routes.js",
    ms: 2,
  },
  {
    name: "Authentication",
    concept: "jwtVerify middleware",
    why: "Verifies the JWT cookie and attaches req.user.userId before any controller executes.",
    file: "backend/src/middleware/auth.middleware.js",
    ms: 6,
  },
  {
    name: "Request validation",
    concept: "Type & format guards",
    why: "Checks account regex /^VLT[12]01\\d{10}$/, safe-integer amount > 0, no self-transfer, and idempotencyKey.",
    file: "backend/src/controllers/transaction.controller.js",
    ms: 9,
  },
  {
    name: "Authorization",
    concept: "Account ownership",
    why: "Filters sender lookup with { accountNumber, user: req.user.userId } so users cannot debit someone else's account.",
    file: "backend/src/controllers/transaction.controller.js",
    ms: 14,
  },
  {
    name: "Recipient resolution",
    concept: "resolveReceiver & HMAC",
    why: "Resolves account number or @vaultora ID and binds an opaque HMAC-SHA256 destinationReference inside the transaction.",
    file: "backend/src/services/receiver.service.js",
    ms: 21,
  },
  {
    name: "Account status check",
    concept: "ACTIVE enforcement",
    why: "Confirms both sender and receiver statuses are ACTIVE; FROZEN or CLOSED throws HTTP 403.",
    file: "backend/src/controllers/transaction.controller.js",
    ms: 25,
  },
  {
    name: "Idempotency check",
    concept: "Triple-guard replay",
    why: "Unique index + pre-tx check + in-tx check + E11000 catch ensure retries return the original result without double debit.",
    file: "backend/src/models/transaction.model.js",
    ms: 31,
  },
  {
    name: "Balance verification",
    concept: "Ledger aggregation",
    why: "Computes balance dynamically via MongoDB $group (totalCredit - totalDebit) inside the active session.",
    file: "backend/src/models/account.model.js",
    ms: 42,
  },
  {
    name: "DB transaction start",
    concept: "Sorted write lock",
    why: "Sorts [fromAccount, toAccount] lexicographically and calls findOneAndUpdate($inc ledgerVersion) inside session.withTransaction().",
    file: "backend/src/controllers/transaction.controller.js",
    ms: 48,
  },
  {
    name: "Debit ledger entry",
    concept: "Immutable DEBIT",
    why: "Stages an immutable Ledger document deducting the amount from the sender (blocked from update/delete by pre-hooks).",
    file: "backend/src/models/ledger.model.js",
    ms: 56,
  },
  {
    name: "Credit ledger entry",
    concept: "Immutable CREDIT",
    why: "Stages the paired CREDIT entry for the receiver with unique compound index { transaction, type }.",
    file: "backend/src/models/ledger.model.js",
    ms: 63,
  },
  {
    name: "Commit / Rollback",
    concept: "ACID atomicity",
    why: "Commits both entries + COMPLETED status together, or aborts so zero partial financial change persists.",
    file: "backend/src/controllers/transaction.controller.js",
    ms: 74,
  },
  {
    name: "Transaction result",
    concept: "ApiResponse envelope",
    why: "Returns normalized receipt JSON with masked counterparty number and triggers non-blocking email notification.",
    file: "backend/src/utils/ApiResponse.js",
    ms: 79,
  },
];

const SCENARIOS = [
  {
    id: "success",
    title: "Normal transfer",
    icon: Check,
    http: "HTTP 201 · Completed",
    tone: "ok",
    tagline: "₹1,000 moved safely from Savings to Current.",
    whySimple:
      "Both accounts were updated in one single step. Money left Savings and arrived in Current at the exact same moment.",
    senderLabel: "Savings •••• 0412",
    senderStatus: "Active",
    receiverLabel: "Current •••• 9370",
    receiverStatus: "Active",
    senderStart: 10000,
    receiverStart: 5000,
    amount: 1000,
    senderEnd: 9000,
    receiverEnd: 6000,
    idempotencyKey: "idem-demo-success-01",
    failAt: -1,
    failSimpleAt: -1,
    rollback: false,
    note: "Verified in transaction.controller.js: sorted account write locks ($inc ledgerVersion), session.withTransaction(), paired immutable DEBIT/CREDIT Ledger entries, and clean commit.",
    request: {
      fromAccountNumber: "VLT1010000000412",
      toVaultoraId: "mira.sharma@vaultora",
      destinationReference: "1735536000000.hmac_sha256_ref",
      amount: 1000,
      idempotencyKey: "idem-demo-success-01",
    },
    response: {
      statusCode: 201,
      success: true,
      data: {
        transactionId: "TXN-SIM-1001",
        fromAccountNumber: "VLT1010000000412",
        toAccountNumber: "VLT*********9370",
        toVaultoraId: "mira.sharma@vaultora",
        amount: 1000,
        currency: "INR",
        status: "COMPLETED",
      },
    },
    ledger: [
      { account: "Savings •••• 0412", type: "DEBIT", amount: 1000, before: 10000, after: 9000, committed: true },
      { account: "Current •••• 9370", type: "CREDIT", amount: 1000, before: 5000, after: 6000, committed: true },
    ],
  },
  {
    id: "duplicate",
    title: "Clicked Pay twice",
    icon: RefreshCw,
    http: "HTTP 200 · Replayed",
    tone: "ok",
    tagline: "Charged only once — even if you retry.",
    whySimple:
      "Every retry sends the same request key. Vaultora sees the first payment already succeeded and returns that same receipt instead of charging again.",
    senderLabel: "Savings •••• 0412",
    senderStatus: "Active",
    receiverLabel: "Current •••• 9370",
    receiverStatus: "Active",
    senderStart: 10000,
    receiverStart: 5000,
    amount: 1000,
    senderEnd: 9000,
    receiverEnd: 6000,
    idempotencyKey: "idem-demo-retry-42",
    failAt: -1,
    failSimpleAt: -1,
    rollback: false,
    replayDemo: true,
    note: "Verified: unique idempotencyKey index + pre-tx lookup + in-tx re-check + E11000 duplicate-key catch. Replaying returns HTTP 200 with the original COMPLETED record and zero extra debit.",
    request: {
      fromAccountNumber: "VLT1010000000412",
      toAccountNumber: "VLT2010000009370",
      amount: 1000,
      idempotencyKey: "idem-demo-retry-42",
    },
    response: {
      statusCode: 200,
      success: true,
      message: "Transaction already processed",
      data: {
        transactionId: "TXN-SIM-1042",
        amount: 1000,
        status: "COMPLETED",
      },
    },
    ledger: [
      { account: "Savings •••• 0412", type: "DEBIT", amount: 1000, before: 10000, after: 9000, committed: true },
      { account: "Current •••• 9370", type: "CREDIT", amount: 1000, before: 5000, after: 6000, committed: true },
    ],
  },
  {
    id: "insufficient",
    title: "Not enough money",
    icon: AlertTriangle,
    http: "HTTP 400 · Stopped",
    tone: "fail",
    tagline: "Payment stopped before moving any money.",
    whySimple:
      "You tried to send ₹5,000, but your balance calculated from past records is only ₹2,000. Both balances stay unchanged.",
    senderLabel: "Savings •••• 0412",
    senderStatus: "Active",
    receiverLabel: "Current •••• 9370",
    receiverStatus: "Active",
    senderStart: 2000,
    receiverStart: 5000,
    amount: 5000,
    senderEnd: 2000,
    receiverEnd: 5000,
    idempotencyKey: "idem-demo-bal-03",
    failAt: 7,
    failSimpleAt: 2,
    rollback: true,
    note: "Verified: sender.getBalance(session) aggregates Ledger inside the transaction. When balance < amount, throws ApiError(400, 'Insufficient balance') and commits nothing.",
    request: {
      fromAccountNumber: "VLT1010000000412",
      toAccountNumber: "VLT2010000009370",
      amount: 5000,
      idempotencyKey: "idem-demo-bal-03",
    },
    response: {
      statusCode: 400,
      success: false,
      message: "Insufficient balance",
    },
    ledger: [],
  },
  {
    id: "frozen",
    title: "Frozen account",
    icon: Ban,
    http: "HTTP 403 · Blocked",
    tone: "fail",
    tagline: "Frozen accounts cannot send or receive money.",
    whySimple:
      "The sender account is frozen, so Vaultora blocks the transfer right away during account status checks.",
    senderLabel: "Savings •••• 0412",
    senderStatus: "Frozen",
    receiverLabel: "Current •••• 9370",
    receiverStatus: "Active",
    senderStart: 10000,
    receiverStart: 5000,
    amount: 1000,
    senderEnd: 10000,
    receiverEnd: 5000,
    idempotencyKey: "idem-demo-frz-04",
    failAt: 5,
    failSimpleAt: 1,
    rollback: false,
    note: "Verified: checks sender.status !== 'ACTIVE' || receiver.status !== 'ACTIVE' inside the transaction and throws ApiError(403, 'Both accounts must be active').",
    request: {
      fromAccountNumber: "VLT1010000000412",
      toAccountNumber: "VLT2010000009370",
      amount: 1000,
      idempotencyKey: "idem-demo-frz-04",
    },
    response: {
      statusCode: 403,
      success: false,
      message: "Both accounts must be active",
    },
    ledger: [],
  },
  {
    id: "invalid",
    title: "Wrong recipient",
    icon: SearchX,
    http: "HTTP 404 · Not found",
    tone: "fail",
    tagline: "Stopped safely because the recipient doesn’t exist.",
    whySimple:
      "Before touching your balance, Vaultora checks that the Vaultora ID belongs to a real account. Since it wasn’t found, nothing changed.",
    senderLabel: "Savings •••• 0412",
    senderStatus: "Active",
    receiverLabel: "unknown.user@vaultora",
    receiverStatus: "Missing",
    senderStart: 10000,
    receiverStart: 0,
    amount: 500,
    senderEnd: 10000,
    receiverEnd: 0,
    idempotencyKey: "idem-demo-inv-05",
    failAt: 4,
    failSimpleAt: 1,
    rollback: false,
    note: "Verified: resolveReceiver / Account.findOne rejects nonexistent handles or account numbers with HTTP 404 before opening a database transaction.",
    request: {
      fromAccountNumber: "VLT1010000000412",
      toVaultoraId: "unknown.user@vaultora",
      amount: 500,
      idempotencyKey: "idem-demo-inv-05",
    },
    response: {
      statusCode: 404,
      success: false,
      message: "Receiver account not found",
    },
    ledger: [],
  },
  {
    id: "rollback",
    title: "Server error",
    icon: GitBranch,
    http: "HTTP 500 · Undone",
    tone: "fail",
    tagline: "If something crashes halfway, everything is undone.",
    whySimple:
      "Imagine debiting Savings succeeded, then the server crashed before crediting Current. Vaultora cancels the whole transfer automatically so money never disappears.",
    senderLabel: "Savings •••• 0412",
    senderStatus: "Active",
    receiverLabel: "Current •••• 9370",
    receiverStatus: "Active",
    senderStart: 10000,
    receiverStart: 5000,
    amount: 1000,
    senderEnd: 10000,
    receiverEnd: 5000,
    idempotencyKey: "idem-demo-rb-06",
    failAt: 10,
    failSimpleAt: 3,
    rollback: true,
    note: "Verified: PENDING save, DEBIT entry, CREDIT entry, and COMPLETED update share one session.withTransaction(). A write failure aborts so staged entries never commit.",
    request: {
      fromAccountNumber: "VLT1010000000412",
      toAccountNumber: "VLT2010000009370",
      amount: 1000,
      idempotencyKey: "idem-demo-rb-06",
    },
    response: {
      statusCode: 500,
      success: false,
      message: "Internal server error",
    },
    ledger: [
      { account: "Savings •••• 0412", type: "DEBIT", amount: 1000, before: 10000, after: 10000, committed: false },
    ],
  },
  {
    id: "unauthorised",
    title: "Not your account",
    icon: UserX,
    http: "HTTP 404 · Blocked",
    tone: "fail",
    tagline: "You can only send money from accounts you own.",
    whySimple:
      "Even if someone guesses another customer’s account number, Vaultora only looks inside accounts belonging to the signed-in user.",
    senderLabel: "Other user •••• 9999",
    senderStatus: "Blocked",
    receiverLabel: "Current •••• 9370",
    receiverStatus: "Active",
    senderStart: 10000,
    receiverStart: 5000,
    amount: 1000,
    senderEnd: 10000,
    receiverEnd: 5000,
    idempotencyKey: "idem-demo-auth-07",
    failAt: 3,
    failSimpleAt: 1,
    rollback: false,
    note: "Verified: sender query strictly binds { accountNumber, user: req.user.userId }. Using another customer's account returns HTTP 404 without leaking whether it exists.",
    request: {
      fromAccountNumber: "VLT1999999999999",
      toAccountNumber: "VLT2010000009370",
      amount: 1000,
      idempotencyKey: "idem-demo-auth-07",
    },
    response: {
      statusCode: 404,
      success: false,
      message: "Sender account not found",
    },
    ledger: [],
  },
  {
    id: "concurrent",
    title: "Two at once",
    icon: Zap,
    http: "A: Paid · B: Stopped",
    tone: "ok",
    tagline: "Two ₹800 payments arrive at once on a ₹1,000 balance.",
    whySimple:
      "Vaultora handles them one at a time in order. Transfer A succeeds (₹200 left). Then Transfer B sees only ₹200 left and stops cleanly — no overdraft.",
    senderLabel: "Savings •••• 0412",
    senderStatus: "Active",
    receiverLabel: "Current •••• 9370",
    receiverStatus: "Active",
    senderStart: 1000,
    receiverStart: 5000,
    amount: 800,
    senderEnd: 200,
    receiverEnd: 5800,
    idempotencyKey: "idem-race-A / idem-race-B",
    failAt: -1,
    failSimpleAt: -1,
    rollback: false,
    concurrent: true,
    note: "Verified: account IDs are sorted before locking via findOneAndUpdate({ $inc: { ledgerVersion: 1 } }, { session }). MongoDB write locks serialize both requests so no overdraft occurs.",
    request: {
      transferA: { amount: 800, idempotencyKey: "idem-demo-race-A" },
      transferB: { amount: 800, idempotencyKey: "idem-demo-race-B" },
    },
    response: {
      transferA: { statusCode: 201, status: "COMPLETED", balanceAfter: 200 },
      transferB: { statusCode: 400, message: "Insufficient balance" },
    },
    ledger: [
      { account: "Savings •••• 0412", type: "DEBIT", amount: 800, before: 1000, after: 200, committed: true },
      { account: "Current •••• 9370", type: "CREDIT", amount: 800, before: 5000, after: 5800, committed: true },
    ],
  },
];

function renderJsonLine(line) {
  const match = line.match(/^(\s*)("([^"]+)":\s*)(.*)$/);
  if (!match) return line;
  const [, indent, keyPart, , valPart] = match;
  let valClass = "";
  if (/^"/.test(valPart)) valClass = "tok-str";
  else if (/^(true|false|null)/.test(valPart)) valClass = "tok-bool";
  else if (/^-?\d/.test(valPart)) valClass = "tok-num";
  return (
    <>
      {indent}
      <span className="tok-key">{keyPart}</span>
      {valClass ? <span className={valClass}>{valPart}</span> : valPart}
    </>
  );
}

export default function EngineeringPlayground() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [simpleStep, setSimpleStep] = useState(4);
  const [selectedStage, setSelectedStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [retries, setRetries] = useState(0);
  const [inspectorTab, setInspectorTab] = useState("request");
  const timerRef = useRef(null);
  const s = SCENARIOS[scenarioIdx];

  const stopStep = s.failSimpleAt >= 0 ? s.failSimpleAt : SIMPLE_STEPS.length - 1;
  const finished = simpleStep >= stopStep;

  useEffect(() => {
    if (!playing) return;
    timerRef.current = setInterval(() => {
      setSimpleStep((cur) => {
        if (cur >= stopStep) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 680);
    return () => clearInterval(timerRef.current);
  }, [playing, stopStep]);

  function pickScenario(i) {
    const next = SCENARIOS[i];
    setPlaying(false);
    setScenarioIdx(i);
    setRetries(0);
    setSimpleStep(next.failSimpleAt >= 0 ? next.failSimpleAt : SIMPLE_STEPS.length - 1);
    setSelectedStage(next.failAt >= 0 ? next.failAt : 8);
  }

  function stepStatus(idx) {
    if (s.failSimpleAt >= 0 && idx === s.failSimpleAt && simpleStep >= idx) return "failed";
    if (s.failSimpleAt >= 0 && idx > s.failSimpleAt) return "skipped";
    if (idx < simpleStep) return "done";
    if (idx === simpleStep) return playing ? "active" : "done";
    return "waiting";
  }

  const currentSimple = SIMPLE_STEPS[Math.min(simpleStep, SIMPLE_STEPS.length - 1)];
  const senderDisplay = finished ? s.senderEnd : s.senderStart;
  const receiverDisplay = finished ? s.receiverEnd : s.receiverStart;
  const rawJson = JSON.stringify(
    inspectorTab === "response" ? s.response : s.request,
    null,
    2,
  );
  const activeStage = STAGES[selectedStage];
  const progressPct = Math.round(((Math.min(simpleStep, stopStep) + 1) / (stopStep + 1)) * 100);

  return (
    <section className="eng-shell" aria-label="Engineering Playground">
      {/* Simple Friendly Header */}
      <div className="eng-hero">
        <div className="eng-hero-copy">
          <span className="eng-eyebrow">
            <ShieldCheck size={12} aria-hidden="true" /> Safe Local Simulation
          </span>
          <h2>Try a transfer and see what happens.</h2>
          <p>
            Pick any everyday scenario below — normal payments, double clicks,
            frozen accounts, or crashes — to see how Vaultora keeps money safe.
          </p>
        </div>
        <span
          className="eng-status-pill"
          data-state={playing ? "run" : !finished ? "idle" : s.tone === "ok" ? "ok" : "fail"}
          role="status"
        >
          <span className="eng-dot" aria-hidden="true" />
          {playing
            ? `Step ${simpleStep + 1} of ${SIMPLE_STEPS.length}`
            : !finished
              ? "Ready"
              : s.tone === "ok"
                ? "Money stayed safe"
                : "Stopped safely"}
        </span>
      </div>

      {/* Clean Scenario Picker + Simple Controls */}
      <div className="simp-controls">
        <div className="simp-scenarios" role="group" aria-label="Choose a transfer scenario">
          {SCENARIOS.map((item, i) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                className="simp-chip"
                aria-pressed={i === scenarioIdx}
                onClick={() => pickScenario(i)}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>

        <div className="simp-bar">
          <div className="simp-btn-group">
            <button
              type="button"
              className="btn compact-btn"
              onClick={() => {
                if (playing) {
                  setPlaying(false);
                } else {
                  if (finished) setSimpleStep(0);
                  setPlaying(true);
                }
              }}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? "Pause" : "Play scenario"}
            </button>
            <button
              type="button"
              className="btn secondary compact-btn"
              onClick={() => {
                setPlaying(false);
                setSimpleStep((c) => (c >= stopStep ? 0 : c + 1));
              }}
            >
              <SkipForward size={14} /> Next step
            </button>
            <button
              type="button"
              className="btn secondary compact-btn"
              onClick={() => {
                setPlaying(false);
                setRetries(0);
                setSimpleStep(0);
              }}
            >
              <RotateCcw size={14} /> Restart
            </button>
            {s.replayDemo && (
              <button
                type="button"
                className="btn secondary compact-btn"
                onClick={() => {
                  setPlaying(false);
                  setRetries((r) => r + 1);
                  setSimpleStep(SIMPLE_STEPS.length - 1);
                  toast.success("Retried with the same key — still charged once!");
                }}
              >
                <RefreshCw size={14} /> Click Pay again
              </button>
            )}
          </div>
          <span className="simp-step-count">
            Step {Math.min(simpleStep, stopStep) + 1} of {SIMPLE_STEPS.length}
          </span>
        </div>
      </div>

      {/* Calm 2-Column Main Story Stage */}
      <div className="simp-grid">
        {/* Left: Money Movement + Plain Result */}
        <div className="simp-card">
          <div className="simp-card-head">
            <h3>What happens to the money</h3>
            <span className="simp-amount-pill">{money(s.amount)}</span>
          </div>

          <div className="simp-transfer-visual">
            <div className="simp-acct">
              <div className="simp-acct-top">
                <small>{s.senderLabel}</small>
                <span className="badge" data-status={s.senderStatus === "Active" ? "ACTIVE" : "FROZEN"}>
                  {s.senderStatus}
                </span>
              </div>
              <strong>{money(senderDisplay)}</strong>
              {finished && s.senderEnd !== s.senderStart ? (
                <span className="simp-delta debit">−{money(s.senderStart - s.senderEnd)}</span>
              ) : (
                <span className="simp-delta neutral">No change</span>
              )}
            </div>

            <div className="simp-arrow" data-tone={finished ? s.tone : "idle"} aria-hidden="true">
              {finished && s.tone === "fail" ? <X size={18} /> : <ArrowRight size={18} />}
            </div>

            <div className="simp-acct">
              <div className="simp-acct-top">
                <small>{s.receiverLabel}</small>
                <span className="badge" data-status={s.receiverStatus === "Active" ? "ACTIVE" : "FROZEN"}>
                  {s.receiverStatus}
                </span>
              </div>
              <strong>{money(receiverDisplay)}</strong>
              {finished && s.receiverEnd !== s.receiverStart ? (
                <span className="simp-delta credit">+{money(s.receiverEnd - s.receiverStart)}</span>
              ) : (
                <span className="simp-delta neutral">No change</span>
              )}
            </div>
          </div>

          {s.replayDemo && (
            <div className="simp-mini-kpis">
              <div>
                <small>Times you clicked Pay</small>
                <strong>{1 + retries}</strong>
              </div>
              <div>
                <small>Times charged</small>
                <strong style={{ color: "var(--credit)" }}>Once ({money(1000)})</strong>
              </div>
            </div>
          )}

          {s.concurrent && (
            <div className="simp-race">
              <div className="simp-race-row">
                <div className="simp-race-top">
                  <strong>Transfer A · ₹800</strong>
                  <span className="tour-credit">Succeeded</span>
                </div>
                <div className="pgx-lane-bar">
                  <div className="pgx-lane-fill" style={{ transform: `scaleX(${finished ? 1 : 0.35})` }} />
                </div>
              </div>
              <div className="simp-race-row">
                <div className="simp-race-top">
                  <strong>Transfer B · ₹800</strong>
                  <span className="tour-debit">Stopped (low balance)</span>
                </div>
                <div className="pgx-lane-bar">
                  <div className="pgx-lane-fill rejected" style={{ transform: `scaleX(${finished ? 0.62 : 0.2})` }} />
                </div>
              </div>
            </div>
          )}

          <div className="simp-outcome" data-tone={finished ? s.tone : "idle"} aria-live="polite">
            <div className="simp-outcome-top">
              <strong>
                {!finished
                  ? "Walking through steps..."
                  : s.tone === "ok"
                    ? s.tagline
                    : s.tagline}
              </strong>
              <span className="simp-http-tag">
                {finished ? s.http : "In progress"}
              </span>
            </div>
            <p>
              {!finished
                ? "Press Play or Next step to see the final result."
                : s.whySimple}
            </p>
          </div>
        </div>

        {/* Right: Simple 5-Step Journey */}
        <div className="simp-card">
          <div className="simp-card-head">
            <h3>5 simple steps</h3>
            <small className="muted-note">Tap any step</small>
          </div>

          <div className="simp-progress-track" aria-hidden="true">
            <span style={{ width: `${progressPct}%` }} />
          </div>

          <ol className="simp-steps" aria-label="Simplified transfer steps">
            {SIMPLE_STEPS.map((st, idx) => {
              const status = stepStatus(idx);
              return (
                <li key={st.title}>
                  <button
                    type="button"
                    className={`simp-step ${status}${simpleStep === idx ? " is-selected" : ""}`}
                    aria-pressed={simpleStep === idx}
                    onClick={() => {
                      setPlaying(false);
                      setSimpleStep(Math.min(idx, stopStep));
                      setSelectedStage(st.range[0]);
                    }}
                  >
                    <span className="simp-step-dot" aria-hidden="true">
                      {status === "done" ? (
                        <Check size={13} />
                      ) : status === "failed" ? (
                        <X size={13} />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span className="simp-step-copy">
                      <strong>{st.title}</strong>
                      <small>{st.short}</small>
                    </span>
                    {status === "failed" && <span className="simp-tag fail">Stopped</span>}
                    {status === "skipped" && <span className="simp-tag">Skipped</span>}
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="simp-explain" aria-live="polite">
            <small>Step {currentSimple.id + 1}: {currentSimple.title}</small>
            <p>{currentSimple.plain}</p>
          </div>
        </div>
      </div>

      {/* Progressive Disclosure: Full Technical Inspector (collapsed by default) */}
      <details className="simp-dev-drawer">
        <summary>
          <span className="simp-dev-sum-left">
            <Code2 size={16} aria-hidden="true" />
            <span>
              <strong>Developer details</strong>
              <small>All 13 backend checks, Request/Response JSON &amp; ledger table</small>
            </span>
          </span>
          <ChevronDown size={18} aria-hidden="true" />
        </summary>

        <div className="simp-dev-body">
          <div className="simp-dev-cols">
            <div>
              <h4 className="simp-dev-h">13 backend pipeline checks</h4>
              <ol className="pgx-pipeline" aria-label="All 13 backend stages">
                {STAGES.map((stage, i) => {
                  const isFail = s.failAt === i;
                  return (
                    <li key={stage.name}>
                      <button
                        type="button"
                        className={`pgx-stage-btn ${isFail ? "failed" : s.failAt >= 0 && i > s.failAt ? "skipped" : "done"}${selectedStage === i ? " is-selected" : ""}`}
                        aria-pressed={selectedStage === i}
                        onClick={() => setSelectedStage(i)}
                      >
                        <span className="pgx-stage-node" aria-hidden="true">
                          {isFail ? <X size={11} /> : i + 1}
                        </span>
                        <span className="truncate">{stage.name}</span>
                        <span className="pgx-stage-status">+{stage.ms}ms</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="pgx-stage-detail" style={{ marginTop: 10 }}>
                <strong>
                  {selectedStage + 1}. {activeStage.name} — {activeStage.concept}
                </strong>
                <p>{activeStage.why}</p>
                <code>{activeStage.file}</code>
              </div>
              <div className="pgx-verify-box" style={{ marginTop: 10 }}>
                <strong>
                  <Lock size={12} aria-hidden="true" /> Verified in backend source
                </strong>
                <p>{s.note}</p>
              </div>
            </div>

            <div className="simp-dev-right">
              <div className="pgx-inspector-head">
                <div className="options" role="tablist" aria-label="Developer inspector">
                  {[
                    ["request", "Request"],
                    ["response", "Response"],
                    ["ledger", "Ledger"],
                  ].map(([id, label]) => (
                    <button
                      type="button"
                      key={id}
                      role="tab"
                      aria-selected={inspectorTab === id}
                      onClick={() => setInspectorTab(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {inspectorTab !== "ledger" && (
                  <button
                    type="button"
                    className="btn secondary compact-btn"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(rawJson);
                        toast.success("Copied simulated payload");
                      } catch {
                        toast.error("Copy unavailable");
                      }
                    }}
                  >
                    <Copy size={13} /> Copy
                  </button>
                )}
              </div>

              {inspectorTab === "ledger" ? (
                s.ledger.length ? (
                  <table className="pgx-ledger-table">
                    <thead>
                      <tr>
                        <th>Account</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.ledger.map((row, idx) => (
                        <tr key={idx}>
                          <td><strong>{row.account}</strong></td>
                          <td>
                            <span className="dir-pill" data-type={row.type}>
                              {row.type}
                            </span>
                          </td>
                          <td>{money(row.amount)}</td>
                          <td>
                            <span className="badge" data-status={row.committed ? "ACTIVE" : "FROZEN"}>
                              {row.committed ? "Saved" : "Undone"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="muted-note" style={{ margin: 0 }}>
                    No ledger rows were created because this transfer was stopped early.
                  </p>
                )
              ) : (
                <div className="pgx-code-wrap" role="region" aria-label={`${inspectorTab} JSON`}>
                  {rawJson.split("\n").map((line, idx) => (
                    <div className="pgx-json-line" key={idx}>
                      <span className="pgx-ln">{idx + 1}</span>
                      <span>{renderJsonLine(line)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </details>
    </section>
  );
}

import { useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, Check, Code2 } from "lucide-react";

const steps = [
  {
    num: "01",
    title: "Create a profile",
    summary: "Enter your full name, email and password to create a simulated Vaultora customer login.",
    behind:
      "POST /api/users/register validates inputs, normalises email to lowercase, enforces uniqueness in MongoDB, and hashes the password with bcrypt (10 salt rounds) inside the User pre-save hook.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>Full name</span><strong>Ananya Rao</strong></div>
        <div className="tour-row"><span>Email</span><strong>ananya@example.invalid</strong></div>
        <div className="tour-row"><span>Password</span><strong>••••••••••</strong></div>
      </div>
    ),
  },
  {
    num: "02",
    title: "Email verification",
    summary: "Confirm ownership of your email using a six-digit one-time code sent by email.",
    behind:
      "POST /api/users/send-otp stores the OTP record with expiry and attempt limits, applies rate limiters (rateLimiters.js), and sends email via nodemailer. Expired or repeatedly failed codes are rejected.",
    ui: (
      <div className="tour-mock tour-otp">
        {["4", "8", "2", "9", "1", "6"].map((d, i) => <span key={i}>{d}</span>)}
        <small>Expires in 5:00 · Demo OTP only</small>
      </div>
    ),
  },
  {
    num: "03",
    title: "Customer onboarding",
    summary: "Complete personal and professional details so your profile reaches Completed status.",
    behind:
      "PATCH /api/profile/onboarding saves drafts to CustomerProfile (linked 1:1 to User via unique ObjectId ref). POST /api/profile/complete validates required fields and calculates onboardingStep/profileStatus.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>DOB / Gender</span><strong>14 May 2000 · Female</strong></div>
        <div className="tour-row"><span>Occupation</span><strong>Software Engineer · Salaried</strong></div>
        <div className="tour-row"><span>Status</span><span className="badge primary-status-badge">Completed</span></div>
      </div>
    ),
  },
  {
    num: "04",
    title: "Create Vaultora ID",
    summary: "Pick a memorable payment handle ending in @vaultora instead of sharing long account numbers.",
    behind:
      "GET /api/profile/check-vaultora-id enforces rate limiting and checks partial unique index uniqueness on lowercase vaultoraId (/^[a-z0-9._-]{3,30}@vaultora$/). Final assignment occurs on completion.",
    ui: (
      <div className="tour-mock">
        <div className="tour-handle"><span>ananya.rao</span><b>@vaultora</b></div>
        <small className="tour-ok"><Check size={13} /> Available handle (simulated)</small>
      </div>
    ),
  },
  {
    num: "05",
    title: "Account opening",
    summary: "Choose a Savings or Current account (max one active/frozen of each) and verify via email code.",
    behind:
      "POST /api/accounts/eligibility checks limits from Account partial unique index ({ user, accountType } for ACTIVE/FROZEN). After OTP verification, generateAccountNumber creates an immutable VLT… number with ₹0 balance.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>Account</span><strong>Everyday Savings (INR)</strong></div>
        <div className="tour-row"><span>Number</span><code>VLT1 •••• •••• 0412</code></div>
        <div className="tour-row"><span>Opening balance</span><strong>₹0</strong></div>
      </div>
    ),
  },
  {
    num: "06",
    title: "Dashboard overview",
    summary: "See balances, primary account badge, quick actions, IST cash flow, and recent activity in one view.",
    behind:
      "Account balances and lifetime Credit/Debit totals are computed dynamically via MongoDB Ledger aggregation ($group totalCredit - totalDebit). No mutable balance field exists on Account.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>Primary balance</span><strong>₹10,000</strong></div>
        <div className="tour-row"><span>Lifetime Credit / Debit</span><strong>₹12,000 / ₹2,000</strong></div>
      </div>
    ),
  },
  {
    num: "07",
    title: "Initiate transfer",
    summary: "Select an active sender account, choose Account Number or Vaultora ID, and enter a whole INR amount.",
    behind:
      "The frontend normalises spaces/case and prevents self-transfers locally, while the API independently validates positive safe integers, account formats, and presence of a client idempotencyKey.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>From</span><strong>Everyday Savings (•••• 0412)</strong></div>
        <div className="tour-row"><span>To</span><strong>mira.sharma@vaultora</strong></div>
        <div className="tour-row"><span>Amount</span><strong>₹1,000</strong></div>
      </div>
    ),
  },
  {
    num: "08",
    title: "Verify recipient",
    summary: "Before confirming a Vaultora ID payment, see the verified recipient name and masked account number.",
    behind:
      "POST /api/transactions/resolve-vaultora-id returns recipientName, maskedAccountNumber, and an opaque HMAC-style destinationReference whose SHA-256 hash is later verified inside the transfer transaction.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>Verified recipient</span><strong>Mira Sharma</strong></div>
        <div className="tour-row"><span>Masked account</span><code>•••• 9370</code></div>
        <div className="tour-row"><span>Confirmation</span><code>dest_ref (SHA-256 bound)</code></div>
      </div>
    ),
  },
  {
    num: "09",
    title: "Confirm payment",
    summary: "One atomic backend transaction validates ownership, status, idempotency, and balance before committing.",
    behind:
      "createTransaction runs inside session.withTransaction(): locks accounts in sorted ID order ($inc ledgerVersion), verifies ACTIVE status and balance >= amount, creates PENDING Transaction + immutable DEBIT & CREDIT Ledger docs, and marks COMPLETED.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>Debit</span><strong className="tour-debit">−₹1,000</strong></div>
        <div className="tour-row"><span>Credit</span><strong className="tour-credit">+₹1,000</strong></div>
        <div className="tour-row"><span>Net across accounts</span><strong>₹0 (Balanced)</strong></div>
      </div>
    ),
  },
  {
    num: "10",
    title: "Transaction receipt",
    summary: "View the completed receipt, reference ID, updated balances, and printable record in Activity.",
    behind:
      "GET /api/transactions returns paginated ledger entries and receipts. Post-commit notifications run via notifyTransfer() and notification.service.js without blocking rollback safety.",
    ui: (
      <div className="tour-mock">
        <div className="tour-row"><span>Status</span><span className="badge" data-status="COMPLETED">Completed</span></div>
        <div className="tour-row"><span>Sender / Receiver</span><strong>₹9,000 / ₹6,000</strong></div>
        <div className="tour-row"><span>Receipt</span><code>TXN-DEMO-001</code></div>
      </div>
    ),
  },
];

export default function GuidedTour({ onNavigate }) {
  const [index, setIndex] = useState(0);
  const current = steps[index];
  const last = index === steps.length - 1;
  return (
    <section className="panel showcase-panel stack" aria-label="Guided Product Tour">
      <div className="row showcase-head">
        <div>
          <span className="badge primary-status-badge">
            Step {current.num} of {steps.length} · Simulated Tour
          </span>
          <h2>{current.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-link text-sm"
            onClick={() => onNavigate("sandbox")}
          >
            Skip to Demo
          </button>
          <button
            type="button"
            className="btn secondary compact-btn"
            onClick={() => setIndex(0)}
          >
            <RotateCcw size={14} /> Restart
          </button>
        </div>
      </div>
      <div className="tour-progress" aria-hidden="true">
        {steps.map((s, i) => (
          <button
            type="button"
            key={s.num}
            className={i <= index ? "is-done" : ""}
            aria-label={`Jump to step ${i + 1}: ${s.title}`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
      <div className="tour-grid">
        <div className="stack">
          <p className="tour-summary">{current.summary}</p>
          {current.ui}
        </div>
        <div className="tour-behind">
          <div className="flex items-center gap-2">
            <Code2 size={16} aria-hidden="true" />
            <strong>Behind the scenes</strong>
          </div>
          <p>{current.behind}</p>
        </div>
      </div>
      <div className="row tour-nav">
        <button
          type="button"
          className="btn secondary compact-btn"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
        >
          <ArrowLeft size={15} /> Previous
        </button>
        {last ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn compact-btn" onClick={() => onNavigate("playground")}>
              Engineering Playground <ArrowRight size={15} />
            </button>
            <button type="button" className="btn secondary compact-btn" onClick={() => onNavigate("architecture")}>
              Backend Architecture
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn compact-btn"
            onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))}
          >
            Next <ArrowRight size={15} />
          </button>
        )}
      </div>
    </section>
  );
}

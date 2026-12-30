import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Database,
  ShieldCheck,
  Layers,
  Cpu,
  Gauge,
  Mail,
  AlertTriangle,
  Play,
  ChevronDown,
  Code2,
  MousePointerClick,
  Lock,
  Scale,
  RefreshCw,
} from "lucide-react";
import "./showcase.css";

const SIMPLE_FLOW = [
  {
    step: "1",
    icon: MousePointerClick,
    title: "You tap a button",
    short: "Web app",
    plain: "Your browser sends a small request (like “send ₹1,000”) along with your login cookie.",
    tech: "React 19 + Vite + Zustand + Axios (withCredentials: true). No tokens or account numbers are stored in localStorage.",
    files: ["frontend/src/api.js", "frontend/src/store.js", "frontend/src/Payments.jsx"],
  },
  {
    step: "2",
    icon: Lock,
    title: "Security checks",
    short: "Who are you?",
    plain: "Vaultora checks security headers, request limits, and confirms the request comes from a signed-in account.",
    tech: "Express 5.3 mounts 7 routers behind helmet(), CORS allowlist, express-rate-limit, jwtVerify cookie auth, and requireCompleteProfile.",
    files: ["backend/src/app.js", "middleware/auth.middleware.js", "middleware/rateLimiters.js"],
  },
  {
    step: "3",
    icon: ShieldCheck,
    title: "Safety rules",
    short: "Is it allowed?",
    plain: "It verifies you own the account, the recipient is valid, you haven’t already sent this payment, and your balance covers it.",
    tech: "Controllers validate safe integers, ownership filters, HMAC-SHA256 destinationReference (5-min TTL), ACTIVE status, and Ledger balance aggregation.",
    files: ["controllers/transaction.controller.js", "services/receiver.service.js"],
  },
  {
    step: "4",
    icon: Database,
    title: "Saved together",
    short: "Double-entry ledger",
    plain: "Both balances update together in a single save — if anything goes wrong, the whole transfer is cleanly undone.",
    tech: "MongoDB + Mongoose 9.13 session.withTransaction(), lexicographically sorted $inc ledgerVersion locks, and immutable append-only DEBIT/CREDIT rows.",
    files: ["models/account.model.js", "models/transaction.model.js", "models/ledger.model.js"],
  },
];

const GUARANTEES = [
  {
    icon: RefreshCw,
    title: "Never charged twice",
    desc: "Retrying after a slow connection sends the same request key, so Vaultora returns the original receipt instead of taking money again.",
  },
  {
    icon: ShieldCheck,
    title: "All-or-nothing updates",
    desc: "Sending and receiving happen inside one database save. If a crash happens halfway, both accounts stay exactly as they started.",
  },
  {
    icon: Scale,
    title: "Balanced history",
    desc: "Every debit has a matching credit stored in a locked history table. Your balance is always calculated from those records.",
  },
];

const MODELS = [
  {
    id: "User",
    rel: "Root",
    related: ["CustomerProfile", "Account", "Favourite", "Notification"],
    desc: "Unique lowercase email, bcrypt password (cost 10, select: false), immutable systemUser flag.",
  },
  {
    id: "CustomerProfile",
    rel: "1:1 User",
    related: ["User", "Favourite"],
    desc: "Unique VLT-YYYY-NNNN customerId, partial-unique vaultoraId, onboardingStep, profileStatus.",
  },
  {
    id: "Account",
    rel: "N:1 User",
    related: ["User", "Transaction", "Ledger", "AccountClosureRequest"],
    desc: "Immutable VLT accountNumber & type, partial-unique active/primary indexes, ledgerVersion write lock.",
  },
  {
    id: "Transaction",
    rel: "2× Account",
    related: ["Account", "Ledger", "TransactionRemark"],
    desc: "fromAccount, toAccount, unique idempotencyKey (max 128), destinationReferenceHash, status enum.",
  },
  {
    id: "Ledger",
    rel: "Immutable",
    related: ["Account", "Transaction"],
    desc: "Append-only DEBIT/CREDIT entries, unique { transaction, type } index, pre-hooks block mutation.",
  },
  {
    id: "Favourite",
    rel: "N:1 User",
    related: ["User", "CustomerProfile"],
    desc: "Saved account numbers or @vaultora handles linked to recipientProfile.",
  },
  {
    id: "Otp & OpeningOtp",
    rel: "Verification",
    related: ["User", "Account"],
    desc: "Separate models for registration/password reset and account-opening email verification codes.",
  },
  {
    id: "AccountClosureRequest",
    rel: "N:1 Account",
    related: ["Account"],
    desc: "Tracks PENDING/CANCELLED closure requests with optional reason and review lifecycle.",
  },
  {
    id: "Notifications & Remarks",
    rel: "Supporting",
    related: ["User", "Transaction"],
    desc: "Notification, NotificationPreference, and TransactionRemark models for activity context.",
  },
];

const RATE_LIMITS = [
  ["Global /api", "100 / 15m", "Per IP"],
  ["Login", "30 IP · 10 email / 15m", "Dual key"],
  ["Registration OTP", "10 IP · 5 email / 15m", "Dual key"],
  ["Forgot password", "10 IP · 5 email / 15m", "Dual key"],
  ["Transfers", "40 / 1m", "Per user"],
  ["Vaultora ID check", "20 / 1m", "Per user"],
  ["Resolve recipient", "15 / 1m", "Per user"],
  ["Change password", "8 / 15m", "Per user"],
  ["Account OTP", "5 / 15m", "Per user"],
  ["Closure request", "10 / 15m", "Per user"],
];

const STACK = [
  ["Runtime & API", ["JavaScript (ESM)", "Node.js", "Express 5.3", "dotenv"]],
  ["Data & Integrity", ["MongoDB", "Mongoose 9.13", "ACID Sessions", "Partial Indexes"]],
  ["Auth & Security", ["JWT Cookies", "bcrypt (cost 10)", "Helmet 9", "express-rate-limit 8"]],
  ["Email & Context", ["Nodemailer 11", "Bowser", "geoip-lite", "HMAC-SHA256"]],
];

export default function BackendShowcase({ onNavigate }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [showTech, setShowTech] = useState(false);
  const [modelId, setModelId] = useState("Transaction");

  const activeStep = SIMPLE_FLOW[stepIdx];
  const activeModel = MODELS.find((m) => m.id === modelId) || MODELS[0];

  return (
    <section className="eng-shell" aria-label="Backend Architecture Showcase">
      {/* Simple, Calm Header */}
      <div className="eng-hero">
        <div className="eng-hero-copy">
          <span className="eng-eyebrow">
            <Layers size={12} aria-hidden="true" /> Plain-English Overview
          </span>
          <h2>How Vaultora works behind the scenes.</h2>
          <p>
            A simple walkthrough of how your sign-in, accounts, and transfers
            stay safe — with full developer details tucked underneath.
          </p>
        </div>
        <button
          type="button"
          className="btn secondary compact-btn"
          onClick={() => setShowTech((v) => !v)}
          aria-expanded={showTech}
        >
          <Code2 size={14} aria-hidden="true" />
          {showTech ? "Hide dev details" : "Show dev details"}
        </button>
      </div>

      {/* Simple 3-stat strip */}
      <div className="simp-stats">
        <div className="archx-stat">
          <strong>7</strong>
          <span>Feature areas</span>
          <small>Users, accounts, transfers, profile &amp; more</small>
        </div>
        <div className="archx-stat">
          <strong>12</strong>
          <span>Data models</span>
          <small>Accounts, ledger entries, alerts &amp; rules</small>
        </div>
        <div className="archx-stat">
          <strong>2×</strong>
          <span>Double-entry ledger</span>
          <small>Every debit has a matching credit</small>
        </div>
      </div>

      {/* Big Visual 4-Step Flow */}
      <div className="archx-card">
        <div className="archx-card-head">
          <h3>Follow a transfer in 4 steps</h3>
          <small className="muted-note">Tap any step to read more</small>
        </div>
        <div className="simp-flow-grid" role="group" aria-label="Four request steps">
          {SIMPLE_FLOW.map((item, i) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.step}
                className="simp-flow-btn"
                aria-pressed={i === stepIdx}
                onClick={() => setStepIdx(i)}
              >
                <div className="simp-flow-top">
                  <span className="simp-flow-icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <span className="simp-flow-num">Step {item.step}</span>
                </div>
                <strong>{item.title}</strong>
                <small>{item.short}</small>
              </button>
            );
          })}
        </div>

        <div className="archx-layer-detail" aria-live="polite">
          <p>
            <strong>Step {activeStep.step} — {activeStep.title}:</strong>{" "}
            {showTech ? activeStep.tech : activeStep.plain}
          </p>
          {showTech && (
            <div className="archx-file-chips">
              {activeStep.files.map((f) => (
                <code key={f}>{f}</code>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3 Simple Reliability Promises */}
      <div className="archx-card">
        <div className="archx-card-head">
          <h3><Cpu size={17} aria-hidden="true" /> Why transfers stay reliable</h3>
          {onNavigate && (
            <button
              type="button"
              className="btn secondary compact-btn"
              onClick={() => onNavigate("playground")}
            >
              <Play size={13} /> Watch it live
            </button>
          )}
        </div>
        <div className="simp-guarantees">
          {GUARANTEES.map(({ icon: Icon, title, desc }) => (
            <div className="simp-guarantee" key={title}>
              <span className="simp-flow-icon" aria-hidden="true">
                <Icon size={17} />
              </span>
              <strong>{title}</strong>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Progressive Disclosure: Developer Reference */}
      <details
        className="simp-dev-drawer"
        open={showTech}
        onToggle={(e) => setShowTech(e.currentTarget.open)}
      >
        <summary>
          <span className="simp-dev-sum-left">
            <Code2 size={16} aria-hidden="true" />
            <span>
              <strong>For developers: database, rate limits &amp; stack</strong>
              <small>Verified from backend/src — 7 mounted API routers, 12 Mongoose models</small>
            </span>
          </span>
          <ChevronDown size={18} aria-hidden="true" />
        </summary>

        <div className="simp-dev-body">
          <div className="archx-cross-rail" style={{ borderTop: "none", paddingTop: 0 }}>
            <span className="archx-cross-pill">
              <Mail size={12} aria-hidden="true" /> Nodemailer · OTP &amp; Login Alerts
            </span>
            <span className="archx-cross-pill">
              <AlertTriangle size={12} aria-hidden="true" /> Global errorHandler Middleware
            </span>
            <span className="archx-cross-pill">
              <Layers size={12} aria-hidden="true" /> 7 mounted API routers (app.js)
            </span>
          </div>

          <div className="archx-bento">
            <div className="archx-card">
              <div className="archx-card-head">
                <h3><Database size={16} aria-hidden="true" /> Database Schema Map</h3>
                <small className="muted-note">Tap a model to highlight links</small>
              </div>
              <div className="archx-models-grid" role="group" aria-label="Database models">
                {MODELS.map((m) => {
                  const isSelected = m.id === modelId;
                  const isRelated = !isSelected && activeModel.related.includes(m.id);
                  return (
                    <button
                      type="button"
                      key={m.id}
                      className={`archx-model-btn${isRelated ? " is-related" : ""}`}
                      aria-pressed={isSelected}
                      onClick={() => setModelId(m.id)}
                    >
                      <div className="archx-model-top">
                        <strong>{m.id}</strong>
                        <span className="archx-model-rel">{m.rel}</span>
                      </div>
                      <small>{m.desc}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="archx-card">
              <div className="archx-card-head">
                <h3><Gauge size={16} aria-hidden="true" /> Auth &amp; Rate Limits</h3>
                <small className="muted-note">rateLimiters.js</small>
              </div>
              <table className="archx-table">
                <thead>
                  <tr>
                    <th>Endpoint group</th>
                    <th>Limit</th>
                    <th>Scope</th>
                  </tr>
                </thead>
                <tbody>
                  {RATE_LIMITS.map(([ep, lim, scope]) => (
                    <tr key={ep}>
                      <td><strong>{ep}</strong></td>
                      <td>{lim}</td>
                      <td className="muted-note">{scope}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="archx-honest-note">
                <strong>Current boundary:</strong> Vaultora uses stateless JWT
                HTTP-only cookies with email login alerts (<code>bowser</code> +{" "}
                <code>geoip-lite</code>). A persistent <code>Session</code>{" "}
                collection, global logout-all, and in-app login history endpoint
                are not yet implemented.
              </div>
            </div>
          </div>

          <div className="archx-stack-groups">
            {STACK.map(([group, items]) => (
              <div className="archx-stack-group" key={group}>
                <h4>{group}</h4>
                <div className="archx-chips">
                  {items.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>

      {/* Clean Action Footer */}
      <div className="archx-footer-bar">
        <div className="archx-footer-links">
          {onNavigate && (
            <button
              type="button"
              className="btn compact-btn"
              onClick={() => onNavigate("playground")}
            >
              <Play size={14} /> Try Playground
            </button>
          )}
          <a
            className="btn secondary compact-btn"
            href="https://github.com/anuragcommit/vaultora-banking-api"
            target="_blank"
            rel="noreferrer"
          >
            View Source Code <ArrowUpRight size={14} />
          </a>
        </div>
        <div className="archx-footer-links">
          {onNavigate && (
            <button
              type="button"
              className="btn secondary compact-btn"
              onClick={() => onNavigate("sandbox")}
            >
              Demo Dashboard <ArrowRight size={14} />
            </button>
          )}
          <a
            className="btn secondary compact-btn"
            href="https://github.com/anuragcommit"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ArrowUpRight size={14} />
          </a>
          <a
            className="btn secondary compact-btn"
            href="https://www.linkedin.com/in/anuragsingh28"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </section>
  );
}

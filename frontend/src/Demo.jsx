import { lazy, Suspense, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Brand, ThemeToggle, Footer } from "./ui";
import Flow from "./CashFlow.jsx";
import { rupees } from "./cashFlow.js";
import Calculators from "./Calculators";
import "./customer.css";

const GuidedTour = lazy(() => import("./GuidedTour"));
const EngineeringPlayground = lazy(() => import("./EngineeringPlayground"));
const BackendShowcase = lazy(() => import("./BackendShowcase"));

const names = ["Savings", "Current", "Mira", "Arjun"];
function record(from, to, amount, days = 0) {
  return {
    fromAccountNumber: from,
    toAccountNumber: to,
    amount,
    status: "COMPLETED",
    createdAt: new Date(Date.now() - days * 86400000).toISOString(),
  };
}
function initial() {
  return [
    record("Current", "Mira", 500, 1),
    record("Arjun", "Savings", 3500, 2),
    record("Savings", "Current", 2000, 3),
  ];
}
const TABS = [
  ["sandbox", "Demo Dashboard"],
  ["tour", "Guided Tour"],
  ["playground", "Engineering Playground"],
  ["architecture", "Backend Architecture"],
  ["calculators", "Calculators"],
];

export default function Demo() {
  const [params, setParams] = useSearchParams();
  const activeTab = TABS.some(([k]) => k === params.get("tab"))
    ? params.get("tab")
    : "sandbox";
  const go = (tab) => setParams(tab === "sandbox" ? {} : { tab });

  const [history, set] = useState(initial),
    [from, source] = useState("Savings"),
    [to, target] = useState("Current"),
    [amount, change] = useState("1250"),
    [stage, step] = useState("Edit"),
    [hidden, hide] = useState(false),
    [showIntro, setShowIntro] = useState(true);
  const balance = (name) =>
    history.reduce(
      (sum, r) =>
        sum +
        (r.toAccountNumber === name
          ? r.amount
          : r.fromAccountNumber === name
            ? -r.amount
            : 0),
      name === "Savings" ? 33500 : 13500,
    );
  const format = (value) => (hidden ? "••••" : rupees(value));
  const valid =
    Number.isInteger(+amount) && +amount > 0 && +amount <= balance(from);
  function reset() {
    set(initial());
    source("Savings");
    target("Current");
    change("1250");
    step("Edit");
    hide(false);
    go("sandbox");
  }
  return (
    <div className="sandbox">
      <header className="demo-head">
        <Brand />
        <span className="badge primary-status-badge demo-pill">
          Demo Mode · Simulated
        </span>
        <div className="demo-head-actions">
          <button type="button" className="btn secondary compact-btn" onClick={reset}>
            Reset demo
          </button>
          <ThemeToggle />
          <Link className="btn compact-btn" to="/register">
            Open account
          </Link>
          <Link className="demo-exit" to="/">
            Exit demo
          </Link>
        </div>
      </header>
      <main className="wrap demo-main">
        {showIntro && activeTab === "sandbox" && (
          <div className="demo-intro-bar" role="region" aria-label="Demo introduction">
            <div className="demo-intro-copy">
              <strong>Explore Vaultora from the inside.</strong>
              <span>
                Follow a complete banking journey and discover the engineering
                behind every transaction.
              </span>
            </div>
            <div className="demo-intro-btns">
              <button
                type="button"
                className="btn compact-btn"
                onClick={() => go("tour")}
              >
                Start Guided Tour
              </button>
              <button
                type="button"
                className="btn secondary compact-btn"
                onClick={() => go("playground")}
              >
                Engineering Playground
              </button>
              <button
                type="button"
                className="demo-tip-close"
                aria-label="Dismiss introduction"
                onClick={() => setShowIntro(false)}
              >
                ×
              </button>
            </div>
          </div>
        )}
        <div className="demo-tabs" role="tablist" aria-label="Explore Vaultora">
          {TABS.map(([key, label]) => (
            <button
              type="button"
              key={key}
              role="tab"
              aria-selected={activeTab === key}
              className={activeTab === key ? "calc-tab is-active" : "calc-tab"}
              onClick={() => go(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <Suspense
          fallback={
            <div className="panel" role="status">
              Loading module…
            </div>
          }
        >
          {activeTab === "tour" ? (
            <GuidedTour onNavigate={go} />
          ) : activeTab === "playground" ? (
            <EngineeringPlayground />
          ) : activeTab === "architecture" ? (
            <BackendShowcase onNavigate={go} />
          ) : activeTab === "calculators" ? (
            <Calculators />
          ) : (
            <div className="demo-grid">
              <div className="stack min-w-0">
                <section className="balance demo-balance stack">
                  <div className="row">
                    <small>Demo balance · Both accounts</small>
                    <button
                      type="button"
                      className="refresh demo-hide-btn"
                      onClick={() => hide(!hidden)}
                    >
                      {hidden ? "Show" : "Hide"} amounts
                    </button>
                  </div>
                  <h3>{format(balance("Savings") + balance("Current"))}</h3>
                  <div className="demo-accounts">
                    {names.slice(0, 2).map((n) => (
                      <button
                        type="button"
                        key={n}
                        disabled={stage !== "Edit"}
                        aria-pressed={n === from}
                        className="row pick"
                        onClick={() => {
                          source(n);
                          if (n === to) target(from);
                        }}
                      >
                        <span>{n}</span>
                        <strong>{format(balance(n))}</strong>
                      </button>
                    ))}
                  </div>
                  <small>
                    Select an account to view its cash flow or send demo money.
                  </small>
                </section>
                <section className="panel stack demo-transfer" aria-live="polite">
                  <div className="row">
                    <h3>
                      {stage === "Receipt"
                        ? "Demo receipt D" + history.length
                        : stage === "Review"
                          ? "Review demo transfer"
                          : "Send from " + from}
                    </h3>
                    <span className="badge">{stage === "Receipt" ? "Simulated" : from}</span>
                  </div>
                  {stage === "Edit" ? (
                    <>
                      <div className="demo-form-row">
                        <label>
                          Demo beneficiary
                          <select
                            value={to}
                            onChange={(e) => target(e.target.value)}
                          >
                            {names
                              .filter((n) => n !== from)
                              .map((n) => (
                                <option key={n}>{n}</option>
                              ))}
                          </select>
                        </label>
                        <label>
                          Amount (₹)
                          <input
                            type="number"
                            min="1"
                            max={balance(from)}
                            value={amount}
                            onChange={(e) => change(e.target.value)}
                          />
                        </label>
                      </div>
                      {!valid && (
                        <small role="alert">
                          Enter whole rupees within the available balance.
                        </small>
                      )}
                      <button
                        type="button"
                        className="btn justify-center"
                        disabled={!valid}
                        onClick={() => step("Review")}
                      >
                        Review transfer
                      </button>
                    </>
                  ) : (
                    <div className="stack">
                      <div className="demo-review-box">
                        <span>{from} → {to}</span>
                        <strong>{format(+amount)}</strong>
                      </div>
                      {stage === "Review" ? (
                        <div className="row dialog-actions">
                          <button type="button" className="btn secondary compact-btn" onClick={() => step("Edit")}>
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn compact-btn"
                            onClick={() => {
                              set([record(from, to, +amount), ...history]);
                              step("Receipt");
                            }}
                          >
                            Confirm demo transfer
                          </button>
                        </div>
                      ) : (
                        <div className="row">
                          <p className="verified-payee font-semibold">Simulated transfer complete</p>
                          <button type="button" className="btn secondary compact-btn" onClick={() => step("Edit")}>
                            New transfer
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
              <div className="stack min-w-0">
                <section className="panel session-flow demo-flow">
                  <div className="row">
                    <h3>{from} cash flow</h3>
                    <small className="muted-note">In-memory sample</small>
                  </div>
                  <Flow
                    account={{ accountNumber: from }}
                    receipts={history}
                    privacy={hidden}
                  />
                </section>
                <section className="panel stack demo-activity">
                  <div className="row">
                    <h3>Demo activity</h3>
                    <small className="muted-note">{history.length} entries</small>
                  </div>
                  <div className="demo-activity-list">
                    {history.map((r, i) => (
                      <details key={history.length - i}>
                        <summary>
                          <span>
                            {r.fromAccountNumber} → {r.toAccountNumber}
                          </span>
                          <strong>{format(r.amount)}</strong>
                        </summary>
                        <small className="muted-note">
                          Demo receipt D{history.length - i} ·{" "}
                          {new Date(r.createdAt).toLocaleString("en-IN")} · Completed
                        </small>
                      </details>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

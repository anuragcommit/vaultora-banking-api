import { useState } from "react";
import { Link } from "react-router-dom";
import { Brand, ThemeToggle, Footer } from "./ui";
import Flow from "./CashFlow.jsx";
import { rupees } from "./cashFlow";
import Calculators from "./Calculators";
import "./customer.css";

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
export default function Demo() {
  const [history, set] = useState(initial),
    [from, source] = useState("Savings"),
    [to, target] = useState("Current"),
    [amount, change] = useState("1250"),
    [stage, step] = useState("Edit"),
    [hidden, hide] = useState(false),
    [tools, open] = useState(false);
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
    open(false);
  }
  return (
    <div className="sandbox">
      <header className="demo-head">
        <Brand />
        <strong>Demo Mode</strong>
        <ThemeToggle />
        <Link to="/">Exit demo</Link>
      </header>
      <main className="wrap">
        <div className="actions">
          <button onClick={reset}>Reset demo</button>
          <button onClick={() => open(!tools)}>
            {tools ? "Back to accounts" : "Calculators"}
          </button>
          <Link className="btn" to="/register">
            Create account
          </Link>
        </div>
        {tools ? (
          <Calculators />
        ) : (
          <>
            <div className="practice">
              <section className="panel stack">
                <small>Demo balance · Both accounts</small>
                <h1>{format(balance("Savings") + balance("Current"))}</h1>
                <button className="accent" onClick={() => hide(!hidden)}>
                  {hidden ? "Show" : "Hide"} amounts
                </button>
                {names.slice(0, 2).map((n) => (
                  <button
                    key={n}
                    disabled={stage !== "Edit"}
                    aria-pressed={n === from}
                    className="row pick"
                    onClick={() => {
                      source(n);
                      if (n === to) target(from);
                    }}
                  >
                    {n}
                    <strong>{format(balance(n))}</strong>
                  </button>
                ))}
                <small>
                  Select an account to explore its cash flow and send demo
                  money.
                </small>
              </section>
              <section className="panel stack" aria-live="polite">
                <h2>
                  {stage === "Receipt"
                    ? "Demo receipt D" + history.length
                    : stage === "Review"
                      ? "Review demo transfer"
                      : "Send from " + from}
                </h2>
                {stage === "Edit" ? (
                  <>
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
                      Amount in whole INR
                      <input
                        type="number"
                        min="1"
                        max={balance(from)}
                        value={amount}
                        onChange={(e) => change(e.target.value)}
                      />
                    </label>
                    {!valid && (
                      <small role="alert">
                        Enter whole rupees within the available balance.
                      </small>
                    )}
                    <button
                      className="btn"
                      disabled={!valid}
                      onClick={() => step("Review")}
                    >
                      Review transfer
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      {from} → {to}
                    </p>
                    <strong>{format(+amount)}</strong>
                    {stage === "Review" ? (
                      <button
                        className="btn"
                        onClick={() => {
                          set([record(from, to, +amount), ...history]);
                          step("Receipt");
                        }}
                      >
                        Confirm demo transfer
                      </button>
                    ) : (
                      <p>Simulated transfer complete</p>
                    )}
                    <button onClick={() => step("Edit")}>
                      {stage === "Review" ? "Edit" : "New transfer"}
                    </button>
                  </>
                )}
              </section>
            </div>
            <section className="panel session-flow my-5">
              <h2>{from} cash flow</h2>
              <Flow
                account={{ accountNumber: from }}
                receipts={history}
                privacy={hidden}
              />
            </section>
            <section className="panel stack">
              <h2>Demo activity</h2>
              {history.map((r, i) => (
                <details key={history.length - i}>
                  <summary>
                    {r.fromAccountNumber} → {r.toAccountNumber} ·{" "}
                    {format(r.amount)}
                  </summary>
                  Demo receipt D{history.length - i} ·{" "}
                  {new Date(r.createdAt).toLocaleString("en-IN")} · Completed
                </details>
              ))}
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

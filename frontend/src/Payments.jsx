import { useRef, useState } from "react";
import { Link, Navigate, useOutletContext } from "react-router-dom";
import { ArrowUpRight, CircleCheck, Clock, ArrowDownLeft } from "lucide-react";
import { useSession } from "./store";
import { transfer, errorText } from "./api";
import { Identifier } from "./Identity";
import { money } from "./Projection";

const validId = (id) => /^[a-f0-9]{24}$/i.test(id);
function Receipt({ item }) {
  const privacy = useOutletContext();
  return (
    <div className="stack receipt">
      {item.status === "COMPLETED" ? (
        <CircleCheck className="accent" />
      ) : (
        <Clock />
      )}
      <h3>
        {item.funding ? "Initial funding" : "Transfer"} · {item.status}
      </h3>
      <h2>{privacy ? "••••" : money(item.amount)}</h2>
      <p>
        {new Date(item.createdAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "medium",
        })}{" "}
        IST
      </p>
      <small>Transaction reference</small>
      <Identifier id={item._id} reference />
      <small>From account</small>
      <Identifier id={item.fromAccount} />
      <small>To account</small>
      <Identifier id={item.toAccount} />
    </div>
  );
}

export function Activity({ recent = false }) {
  const { receipts, accounts } = useSession(),
    privacy = useOutletContext();
  const [detail, show] = useState(null);
  const modal = useRef(null);
  return (
    <section className="panel recent">
      <div className="row">
        <h3>{recent ? "Recent transfers" : "Transaction activity"}</h3>
        <Link className="accent" to={recent ? "/transactions" : "/transfer"}>
          {recent ? "View all" : "Transfer"}
        </Link>
      </div>
      {!receipts.length && (
        <div className="event">
          <Clock />
          No transfers recorded this session.
        </div>
      )}
      {receipts.slice(0, recent ? 2 : undefined).map((item) => {
        const internal = accounts.some((a) => a._id === item.toAccount);
        return (
          <button
            key={item._id}
            className="row movement"
            onClick={() => {
              show(item);
              modal.current.showModal();
            }}
          >
            <span>
              {internal ? <ArrowDownLeft /> : <ArrowUpRight />}
              {item.funding ? "Funding" : internal ? "Own accounts" : "Debit"}
            </span>
            <b>{privacy ? "••••" : money(item.amount)}</b>
            <small>{item.status}</small>
          </button>
        );
      })}
      <p>Only transfers submitted here since opening this session are shown.</p>
      <dialog ref={modal} className="panel" aria-label="Transaction details">
        {detail && <Receipt item={detail} />}
        <button className="btn mt-4" onClick={() => modal.current.close()}>
          Close
        </button>
      </dialog>
    </section>
  );
}

export default function Payments({ funding = false }) {
  const { user, accounts, selected, record } = useSession();
  const privacy = useOutletContext();
  const [source, choose] = useState(selected || accounts[0]?._id || "");
  const [manual, enter] = useState(""),
    [receiver, setReceiver] = useState(""),
    [amount, setAmount] = useState("");
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [receipt, show] = useState(null);
  const dialog = useRef(null),
    lock = useRef(false);
  const fromAccount = (source || manual).trim().toLowerCase(),
    toAccount = receiver.trim().toLowerCase();
  const account = accounts.find((a) => a._id === fromAccount);
  const value = Number(amount);
  const problem =
    !funding && !validId(fromAccount)
      ? "Enter a valid sender account ID."
      : !funding && account && account.status !== "ACTIVE"
        ? "Choose an active account."
        : !validId(toAccount)
          ? "Enter a valid receiver account ID."
          : !funding && fromAccount === toAccount
            ? "Choose a different receiver account."
            : !Number.isSafeInteger(value) ||
                value <= 0 ||
                !/^[0-9]+$/.test(amount)
              ? "Enter a positive whole INR amount."
              : "";
  if (funding && user.systemUser !== true)
    return <Navigate to="/dashboard" replace />;
  if (privacy)
    return (
      <section className="panel">
        <h2>Privacy mode is on</h2>
        <p>Turn off privacy mode to review account details before sending.</p>
      </section>
    );
  const body = {
    ...(funding ? {} : { fromAccount }),
    toAccount,
    amount: value,
  };

  function review(e) {
    e.preventDefault();
    fail(problem);
    if (!problem) dialog.current.showModal();
  }
  async function confirm() {
    if (lock.current || problem) return;
    lock.current = true;
    wait(true);
    fail("");
    try {
      // Bind retries to this user and request without storing account details.
      const bytes = new TextEncoder().encode(
        JSON.stringify([user.userId, body]),
      );
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const intent = "vaultura:pending:" + new Uint8Array(digest).join(".");
      const idempotencyKey =
        sessionStorage.getItem(intent) || crypto.randomUUID();
      sessionStorage.setItem(intent, idempotencyKey);
      const { data } = await transfer({ ...body, idempotencyKey }, funding);
      const item = { ...data, funding };
      record(item);
      if (data.status === "COMPLETED") {
        sessionStorage.removeItem(intent);
        dialog.current?.close();
        show(item);
      } else
        fail(
          "Transaction " + data.status + ". Retry only to check this request.",
        );
    } catch (err) {
      const status = err.response?.status;
      if (status === 409 && err.response.data?.message?.includes("PENDING"))
        fail("Transfer pending. Retry to check the same request.");
      else if (!status || status >= 500)
        fail(
          "Outcome unconfirmed. Retry this request with the same details to avoid a duplicate.",
        );
      else fail(errorText(err));
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  if (receipt)
    return (
      <section className="panel payment">
        <Receipt item={receipt} />
        <div className="row mt-5">
          <Link className="accent" to="/transactions">
            View activity
          </Link>
          <button
            className="btn"
            onClick={() => {
              show(null);
              setReceiver("");
              setAmount("");
            }}
          >
            New {funding ? "funding" : "transfer"}
          </button>
        </div>
      </section>
    );
  return (
    <section className="panel payment">
      <h2>{funding ? "Initial funding" : "Transfer money"}</h2>
      <form className="stack mt-4" onSubmit={review} onChange={() => fail("")}>
        {!funding && (
          <>
            {accounts.length > 0 && (
              <label>
                Sender account
                <select value={source} onChange={(e) => choose(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.currency} · •••• {a._id.slice(-4)} · {a.status}
                    </option>
                  ))}
                  <option value="">Enter another account ID</option>
                </select>
              </label>
            )}
            {!source && (
              <label>
                Sender account ID
                <div className="field">
                  <input
                    required
                    value={manual}
                    onChange={(e) => enter(e.target.value)}
                    placeholder="24-character ID"
                  />
                </div>
              </label>
            )}
            <p className="text-sm">
              Balance unavailable. The bank checks available funds when you
              confirm.
            </p>
          </>
        )}
        <label>
          Receiver account ID
          <div className="field">
            <input
              required
              id="receiver"
              value={receiver}
              onChange={(e) => setReceiver(e.target.value)}
              placeholder="24-character ID"
            />
          </div>
        </label>
        <label>
          Amount in INR
          <div className="field">
            ₹
            <input
              id="amount"
              required
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Whole rupees"
            />
          </div>
        </label>
        {value > 0 && Number.isSafeInteger(value) && (
          <strong>{money(value)}</strong>
        )}
        {error && !dialog.current?.open && <p role="alert">{error}</p>}
        <button className="btn" disabled={busy}>
          Review {funding ? "funding" : "transfer"}
        </button>
      </form>
      <dialog
        className="panel"
        aria-label="Review payment"
        ref={dialog}
        onCancel={(e) => busy && e.preventDefault()}
        onClose={() => fail("")}
      >
        <div className="stack">
          <h3>Confirm {funding ? "funding" : "transfer"}</h3>
          <h2>{money(value)}</h2>
          {!funding && (
            <>
              <small>From</small>
              <code>{fromAccount}</code>
            </>
          )}
          <small>To</small>
          <code>{toAccount}</code>
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => dialog.current.close()}
            >
              Cancel
            </button>
            <button className="btn" disabled={busy} onClick={confirm}>
              {busy ? "Processing…" : error ? "Retry" : "Confirm"}
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

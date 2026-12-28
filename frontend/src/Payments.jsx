import { indiaDate } from "./cashFlow";
import { useDisplay } from "./store";
import {
  AccountStatus,
  canSend,
  validNumber,
  formatBalance,
  refreshAccounts,
  Refresh,
} from "./Balances";
import { useRef, useState } from "react";
import { Link, Navigate, useOutletContext } from "react-router-dom";
import { ArrowUpRight, CircleCheck, Clock, ArrowDownLeft } from "lucide-react";
import { useSession } from "./store";
import { transfer, errorText } from "./api";
import { Identifier } from "./Identity";
import { money } from "./Projection";

const validId = (id) => /^[a-f0-9]{24}$/i.test(id);
const normalize = (value) => value.toUpperCase().replace(/\s/g, "");
const group = (value) => normalize(value).replace(/(.{4})(?=.)/g, "$1 ");
function Receipt({ item }) {
  const dateStyle = useDisplay((s) => s.dateStyle);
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
      <h2>
        {privacy ? "••••" : money(item.amount) + " " + (item.currency || "")}
      </h2>
      <p>
        {new Date(item.createdAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle,
          timeStyle: "medium",
        })}{" "}
        IST
      </p>
      <button className="accent print-action" onClick={() => window.print()}>
        Print / Save PDF
      </button>
      <small>Transaction reference</small>
      <Identifier id={item._id} reference />
      <small>From account</small>
      <Identifier id={item.fromAccountNumber ?? item.fromAccount} />
      <small>To account</small>
      <Identifier id={item.toAccountNumber ?? item.toAccount} />
    </div>
  );
}

export function Activity({ recent = false }) {
  const { receipts, accounts } = useSession(),
    privacy = useOutletContext();
  const [query, search] = useState(""),
    [type, filter] = useState("All"),
    [start, from] = useState(""),
    [end, to] = useState("");
  const owns = (n) => accounts.some((a) => a.accountNumber === n);
  const matches = recent
    ? receipts.slice(0, 2)
    : receipts.filter((r) => {
        const time = Date.parse(r.createdAt);
        const day = Number.isFinite(time) ? indiaDate(time) : "";
        const number =
          type === "Credit"
            ? (r.toAccountNumber ?? r.toAccount)
            : (r.fromAccountNumber ?? r.fromAccount);
        return (
          (!start || day >= start) &&
          (!end || (day && day <= end)) &&
          (type === "All" || owns(number)) &&
          [
            r._id,
            r.status,
            ...(privacy
              ? []
              : [r.fromAccountNumber, r.toAccountNumber, r.amount]),
          ].some((v) =>
            String(v ?? "")
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
          )
        );
      });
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
      {!recent && (
        <div className="fields my-4">
          <label>
            Search activity
            <input
              type="search"
              value={query}
              placeholder="Reference or status"
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label>
            Direction
            <select value={type} onChange={(e) => filter(e.target.value)}>
              <option>All</option>
              <option>Credit</option>
              <option>Debit</option>
            </select>
          </label>
          <label>
            From (IST)
            <input
              type="date"
              value={start}
              max={end || indiaDate()}
              onChange={(e) => from(e.target.value)}
            />
          </label>
          <label>
            To (IST)
            <input
              type="date"
              value={end}
              min={start}
              max={indiaDate()}
              onChange={(e) => to(e.target.value)}
            />
          </label>
        </div>
      )}
      {!!receipts.length && !matches.length && (
        <p>No transfers match these filters.</p>
      )}
      {!receipts.length && (
        <div className="event">
          <Clock />
          No transfers recorded this session.
        </div>
      )}
      {matches.map((item) => {
        const internal = accounts.some(
          (a) => a.accountNumber === item.toAccountNumber,
        );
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
  const hiddenBalances = useDisplay((s) => s.hideBalances);
  const { user, accounts, selected, record, accountState } = useSession();
  const privacy = useOutletContext();
  const active = accounts.filter(canSend);
  const [chosen, choose] = useState("");
  const source =
    chosen ||
    active.find((a) => a.accountId === selected)?.accountNumber ||
    active.find((a) => a.isPrimary)?.accountNumber ||
    active[0]?.accountNumber ||
    "";
  const [receiver, setReceiver] = useState(""),
    [amount, setAmount] = useState("");
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [receipt, show] = useState(null);
  const dialog = useRef(null),
    lock = useRef(false);
  const account = active.find((a) => a.accountNumber === source);
  const destination = funding
    ? receiver.trim().toLowerCase()
    : normalize(receiver);
  const value = Number(amount);
  const problem =
    !funding && !account
      ? "Choose an active sender."
      : funding && !validId(destination)
        ? "Enter a valid receiver account ID."
        : !funding && !validNumber(destination)
          ? "Enter a valid 16-character Vaultora account number."
          : !funding && source === destination
            ? "Choose a different receiver account."
            : !Number.isSafeInteger(value) ||
                value <= 0 ||
                !/^[0-9]+$/.test(amount)
              ? "Enter a positive whole INR amount."
              : "";
  if (funding && user.systemUser !== true)
    return <Navigate to="/accounts" replace />;
  if (privacy)
    return (
      <section className="panel">
        <h2>Privacy mode is on</h2>
        <p>Turn off privacy mode to review account details before sending.</p>
      </section>
    );
  if (!funding && !receipt && !account)
    return (
      <section className="panel payment stack">
        <h2>Transfer money</h2>
        <AccountStatus />
        {accountState === "ready" && (
          <p>No active customer account is eligible to send money.</p>
        )}
        <Link to="/accounts" className="accent">
          View accounts
        </Link>
      </section>
    );
  const body = funding
    ? { toAccount: destination, amount: value }
    : {
        fromAccountNumber: source,
        toAccountNumber: destination,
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
      const item = {
        ...data,
        _id: funding ? data._id : data.transactionId,
        funding,
      };
      record(item);
      if (data.status === "COMPLETED") {
        refreshAccounts({ force: true });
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
            <label>
              Sender account
              <select value={source} onChange={(e) => choose(e.target.value)}>
                {active.map((a) => (
                  <option key={a.accountId} value={a.accountNumber}>
                    {a.nickname} · {a.accountType} · {a.accountNumber.slice(-4)}
                    {a.isPrimary ? " · Primary" : ""}
                  </option>
                ))}
              </select>
            </label>
            <div className="review stack">
              <strong>{account.nickname}</strong>
              <code>{group(source)}</code>
              <p>
                Balance {hiddenBalances ? "••••" : formatBalance(account)}{" "}
                <Refresh id={account.accountId} />
              </p>
              <AccountStatus />
            </div>
          </>
        )}
        <label>
          {funding ? "Receiver account ID" : "Receiver account number"}
          <div className="field">
            <input
              required
              id="receiver"
              value={receiver}
              onChange={(e) =>
                setReceiver(funding ? e.target.value : group(e.target.value))
              }
              placeholder={funding ? "24-character ID" : "VLT1 01•• •••• ••••"}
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
              <code>{group(source)}</code>
            </>
          )}
          <small>To</small>
          <code>{funding ? destination : group(destination)}</code>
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

import { useLocation } from "react-router-dom";
import { authenticated } from "./api";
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
import { toast } from "sonner";
import { transfer, errorText } from "./api";
import { Identifier } from "./Identity";
import { money } from "./Projection";

const validId = (id) => /^[a-f0-9]{24}$/i.test(id);
const normalize = (value) => value.toUpperCase().replace(/\s/g, "");
const group = (value) => normalize(value).replace(/(.{4})(?=.)/g, "$1 ");
function Receipt({ item }) {
  const privacy = useOutletContext();
  return (
    <div className="stack receipt">
      <div className="receipt-header">
        {item.status === "COMPLETED" ? (
          <span className="receipt-icon success" aria-hidden="true">
            <CircleCheck size={24} />
          </span>
        ) : (
          <span className="receipt-icon pending" aria-hidden="true">
            <Clock size={24} />
          </span>
        )}
        <div>
          <h3>{item.funding ? "Initial funding" : "Transfer"}</h3>
          <span className="badge" data-status={item.status}>
            {item.status}
          </span>
        </div>
      </div>
      <h2 className="receipt-amount">
        {privacy ? "••••" : money(item.amount) + " " + (item.currency || "")}
      </h2>
      <p className="muted-note">
        {new Date(item.createdAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "medium",
        })}{" "}
        IST
      </p>
      <dl className="receipt-grid">
        <div>
          <dt>Transaction reference</dt>
          <dd>
            <Identifier id={item._id} reference />
          </dd>
        </div>
        <div>
          <dt>From account</dt>
          <dd>
            <Identifier id={item.fromAccountNumber ?? item.fromAccount} />
          </dd>
        </div>
        <div>
          <dt>To account</dt>
          <dd>
            {item.toVaultoraId && (
              <strong className="block mb-0.5">{item.toVaultoraId}</strong>
            )}
            <Identifier id={item.toAccountNumber ?? item.toAccount} />
          </dd>
        </div>
      </dl>
      <button className="accent print-action font-semibold text-sm" onClick={() => window.print()}>
        Print / Save PDF
      </button>
    </div>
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
  const routeId = useLocation().state?.favouriteId;
  const payee = useSession((s) => s.payee);
  const favourite = routeId && routeId === payee?.favouriteId ? payee : null;
  const [byId, mode] = useState(!funding && !!favourite?.vaultoraId),
    [verified, verify] = useState(null);
  const [receiver, setReceiver] = useState(
      favourite?.vaultoraId || favourite?.accountNumber || "",
    ),
    [amount, setAmount] = useState("");
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [receipt, show] = useState(null);
  const dialog = useRef(null),
    lock = useRef(false);
  const account = active.find((a) => a.accountNumber === source);
  const destination = funding
    ? receiver.trim().toLowerCase()
    : byId
      ? receiver
          .trim()
          .toLowerCase()
          .replace(/@vaultora$/, "") + "@vaultora"
      : normalize(receiver);
  const value = Number(amount);
  const problem =
    !funding && !account
      ? "Choose an active sender."
      : funding && !validId(destination)
        ? "Enter a valid receiver account ID."
        : byId && !/^[a-z0-9._-]{3,30}@vaultora$/.test(destination)
          ? "Enter a valid Vaultora ID."
          : !funding && !byId && !validNumber(destination)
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
        ...(byId
          ? {
              toVaultoraId: destination,
              destinationReference: verified?.destinationReference,
            }
          : { toAccountNumber: destination }),
        amount: value,
      };
  async function review(e) {
    e.preventDefault();
    fail(problem);
    if (problem || busy) return;
    if (byId) {
      wait(true);
      try {
        const { data } = await authenticated(
          "/transactions/resolve-vaultora-id",
          {
            vaultoraId: destination,
            ...(favourite?.vaultoraId === destination
              ? { favouriteId: favourite.favouriteId }
              : {}),
          },
        );
        verify(data);
      } catch (e) {
        fail(errorText(e));
        return;
      } finally {
        wait(false);
      }
    }
    dialog.current?.showModal();
  }
  async function confirm() {
    if (lock.current || problem) return;
    lock.current = true;
    wait(true);
    fail("");
    try {
      // Bind retries to this user and request without storing account details.
      const bytes = new TextEncoder().encode(
        JSON.stringify([
          user.userId,
          { ...body, destinationReference: undefined },
        ]),
      );
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const intent = "vaultura:pending:" + new Uint8Array(digest).join(".");
      const idempotencyKey =
        sessionStorage.getItem(intent) || crypto.randomUUID();
      sessionStorage.setItem(intent, idempotencyKey);
      // A completed ID payment can only be replayed with its original confirmation.
      const referenceKey = intent + ":reference";
      if (byId) {
        body.destinationReference = sessionStorage.getItem(referenceKey) || body.destinationReference;
        sessionStorage.setItem(referenceKey, body.destinationReference);
      }
      let data;
      try {
        ({ data } = await transfer({ ...body, idempotencyKey }, funding));
      } catch (e) {
        if (
          byId &&
          e.response?.status === 409 &&
          /expired|verify again|destination changed|confirm the destination again|recipient unavailable/i.test(
            e.response?.data?.message || "",
          )
        ) {
          sessionStorage.removeItem(referenceKey);
          dialog.current?.close();
          toast.error("Verify the recipient again before sending.");
          return;
        }
        if (byId && [400, 403, 404].includes(e.response?.status))
          sessionStorage.removeItem(referenceKey);
        throw e;
      }
      const item = {
        ...data,
        _id: funding ? data._id : data.transactionId,
        funding,
      };
      record(item);
      if (data.status === "COMPLETED") {
        refreshAccounts({ force: true });
        sessionStorage.removeItem(intent);
        sessionStorage.removeItem(referenceKey);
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
      <div className="row payment-head">
        <div>
          <h2>{funding ? "Initial funding" : "Transfer money"}</h2>
          <p className="muted-note text-sm">
            {funding
              ? "Fund a customer account using its 24-character account ID."
              : "Send INR securely to another Vaultora account."}
          </p>
        </div>
        {!funding && (
          <Link className="accent text-sm font-semibold" to="/favourites">
            Favourites
          </Link>
        )}
      </div>
      <form className="stack payment-form" onSubmit={review} onChange={() => fail("")}>
        <fieldset disabled={busy} className="stack min-w-0">
          {!funding && (
            <div className="sender-card">
              <div className="sender-card-top">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label htmlFor="sender-select" className="sender-eyebrow">
                      From
                    </label>
                    {account.isPrimary && (
                      <span className="badge primary-status-badge">Primary</span>
                    )}
                    <span className="badge" data-status={account.status}>
                      {account.status}
                    </span>
                  </div>
                  <select
                    id="sender-select"
                    className="sender-select"
                    aria-label="Sender account"
                    value={source}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {active.map((a) => (
                      <option key={a.accountId} value={a.accountNumber}>
                        {a.nickname} · {a.accountType} · ••••{" "}
                        {a.accountNumber.slice(-4)}
                        {a.isPrimary ? " · Primary" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <Refresh id={account.accountId} />
              </div>
              <div className="sender-card-meta">
                <span className="sender-masked">
                  {account.accountType} · •••• {source.slice(-4)}
                </span>
                <span className="sender-balance">
                  Available{" "}
                  <strong>
                    {hiddenBalances ? "••••" : formatBalance(account)}
                  </strong>
                </span>
              </div>
              <AccountStatus />
            </div>
          )}
          {!funding && (
            <div
              className="segmented"
              role="group"
              aria-label="Pay using"
            >
              {["Account number", "Vaultora ID"].map((v, i) => (
                <button
                  type="button"
                  key={v}
                  aria-pressed={byId === !!i}
                  onClick={() => {
                    mode(!!i);
                    setReceiver("");
                    verify(null);
                    fail("");
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
          <label className="stack-label" htmlFor="receiver">
            {byId
              ? "Vaultora ID"
              : funding
                ? "Receiver account ID"
                : "Receiver account number"}
            <div className={byId ? "field has-suffix" : "field"}>
              <input
                required
                id="receiver"
                value={byId ? receiver.split("@")[0] : receiver}
                autoCapitalize={byId ? "none" : undefined}
                spellCheck={false}
                onPaste={
                  byId
                    ? (e) => {
                        const pasted = e.clipboardData.getData("text").trim();
                        if (pasted.includes("@")) {
                          e.preventDefault();
                          setReceiver(pasted.split("@")[0].trim());
                          fail("");
                        }
                      }
                    : undefined
                }
                onChange={(e) =>
                  setReceiver(
                    byId
                      ? e.target.value.split("@")[0].trim()
                      : funding
                        ? e.target.value
                        : group(e.target.value),
                  )
                }
                placeholder={
                  byId
                    ? "Enter recipient’s ID"
                    : funding
                      ? "24-character ID"
                      : "VLT1 01•• •••• ••••"
                }
              />
              {byId && (
                <span className="id-suffix" aria-hidden="true">
                  @vaultora
                </span>
              )}
            </div>
          </label>
          <div className="stack-sm">
            <label className="stack-label" htmlFor="amount">
              Amount in INR
              <div className="field amount-field">
                <span className="currency-prefix" aria-hidden="true">
                  ₹
                </span>
                <input
                  id="amount"
                  required
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                />
                {value > 0 && Number.isSafeInteger(value) && (
                  <span className="amount-preview" aria-live="polite">
                    {money(value)}
                  </span>
                )}
              </div>
            </label>
            {!funding && (
              <div className="quick-amounts" role="group" aria-label="Quick amounts">
                {[100, 500, 1000, 5000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="amount-chip"
                    aria-pressed={amount === String(preset)}
                    onClick={() => {
                      setAmount(String(preset));
                      fail("");
                    }}
                  >
                    {money(preset)}
                  </button>
                ))}
              </div>
            )}
          </div>
          {error && !dialog.current?.open && <p role="alert">{error}</p>}
          <button className="btn justify-center" disabled={busy}>
            {busy ? "Verifying…" : `Review ${funding ? "funding" : "transfer"}`}
          </button>
        </fieldset>
      </form>
      <dialog
        className="panel"
        aria-label="Review payment"
        ref={dialog}
        onCancel={(e) => busy && e.preventDefault()}
        onClose={() => fail("")}
      >
        <div className="stack">
          <div className="review-head">
            <small className="eyebrow">
              Confirm {funding ? "funding" : "transfer"}
            </small>
            <h2 className="receipt-amount">{money(value)}</h2>
          </div>
          <dl className="receipt-grid">
            {!funding && (
              <div>
                <dt>From</dt>
                <dd>
                  <strong>{account.nickname}</strong>
                  <code className="block">{group(source)}</code>
                </dd>
              </div>
            )}
            <div>
              <dt>To</dt>
              <dd>
                <code>
                  {byId ? destination : funding ? destination : group(destination)}
                </code>
                {byId && verified && (
                  <strong className="block mt-1 verified-payee">
                    {verified.recipientName} · {verified.maskedAccountNumber}
                  </strong>
                )}
              </dd>
            </div>
          </dl>
          {error && <p role="alert">{error}</p>}
          <div className="row dialog-actions">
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

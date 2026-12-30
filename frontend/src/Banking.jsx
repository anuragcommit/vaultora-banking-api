import { useState, useEffect, useRef } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { authenticated as api, errorText } from "./api";
import { useDisplay, useSession } from "./store";
import { canSend, refreshAccounts } from "./Balances";
import {
  ArrowUpRight,
  ArrowDownLeft,
  Pencil,
  Search,
  Check,
  X,
  Plus,
  MoreVertical,
  AlertTriangle,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import { money } from "./Projection";
import { toast } from "sonner";
import Flow from "./CashFlow.jsx";
import { indiaDate } from "./cashFlow.js";
import { initials } from "./Identity";

const readable = (value) =>
  typeof value === "string" && value
    ? value
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/^./, (c) => c.toUpperCase())
    : "—";

function useRead(path, revision) {
  const [result, set] = useState({}),
    [attempt, retry] = useState(0);
  useEffect(() => {
    if (!path) return;
    const c = new AbortController();
    const finish = (value) => {
      if (!c.signal.aborted) set({ path, revision, attempt, ...value });
    };
    api(path, undefined, "get", c.signal).then(
      ({ data }) => finish({ data }),
      (e) => finish({ error: errorText(e) }),
    );
    return () => c.abort();
  }, [path, revision, attempt]);
  const current =
    result.path === path &&
    result.revision === revision &&
    result.attempt === attempt
      ? result
      : {};
  return [
    current.data,
    current.error ? (
      <p role="alert">
        {current.error}{" "}
        <button className="accent" onClick={() => retry((x) => x + 1)}>
          Retry
        </button>
      </p>
    ) : (
      <p role="status">Loading…</p>
    ),
  ];
}
function Summary({ account, privacy, manage = false }) {
  const path = "/accounts/" + account.accountId;
  const [data, status] = useRead(path, account);
  const [busy, set] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const customer = account.accountType !== "SYSTEM";
  const complete = useSession((s) => s.profile?.profileStatus === "COMPLETED");
  const hidden = (useDisplay((s) => s.hideBalances) && manage) || privacy;
  async function change(action, body) {
    if (busy) return;
    set(true);
    try {
      const r = await api(path + "/" + action, body, "patch");
      await refreshAccounts({ force: true });
      if (action === "nickname") setEditingName(false);
      toast.success(r.message);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      set(false);
    }
  }
  if (!data) return status;
  const { totalCredit, totalDebit } = data.financialSummary;
  return (
    <div className="stack account-summary">
      <div className="ledgerTotals">
        {[
          ["Credit", totalCredit],
          ["Debit", totalDebit],
        ].map(([label, value]) => (
          <div key={label} className={"ledger-kpi ledger-" + label.toLowerCase()}>
            <small>Lifetime {label.toLowerCase()}</small>
            <strong style={{ color: "var(--" + label.toLowerCase() + ")" }}>
              {hidden ? "••••" : money(value)}
            </strong>
          </div>
        ))}
      </div>
      {manage && !privacy && (
        <>
          <dl className="account-meta-grid">
            <div>
              <dt>Account holder</dt>
              <dd>{data.accountHolder || "—"}</dd>
            </div>
            <div>
              <dt>Purpose</dt>
              <dd>{readable(data.purpose)}</dd>
            </div>
            <div>
              <dt>Opened</dt>
              <dd>
                {data.createdAt
                  ? new Date(data.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Account nickname</dt>
              <dd className="nickname-cell">
                {editingName &&
                complete &&
                customer &&
                ["ACTIVE", "FROZEN"].includes(account.status) ? (
                  <form
                    className="nickname-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = e.target.nickname.value.trim();
                      if (val.length < 3 || val.length > 40) return;
                      change("nickname", { nickname: val });
                    }}
                  >
                    <input
                      name="nickname"
                      aria-label="Account nickname"
                      minLength={3}
                      maxLength={40}
                      key={data.nickname}
                      defaultValue={data.nickname}
                      autoFocus
                      disabled={busy}
                      required
                    />
                    <button
                      type="submit"
                      className="inline-icon-btn save"
                      aria-label="Save nickname"
                      title="Save"
                      disabled={busy}
                    >
                      <Check size={15} />
                    </button>
                    <button
                      type="button"
                      className="inline-icon-btn"
                      aria-label="Cancel nickname edit"
                      title="Cancel"
                      disabled={busy}
                      onClick={() => setEditingName(false)}
                    >
                      <X size={15} />
                    </button>
                  </form>
                ) : (
                  <span className="nickname-value">
                    <span>{data.nickname || "—"}</span>
                    {complete &&
                      customer &&
                      ["ACTIVE", "FROZEN"].includes(account.status) && (
                        <button
                          type="button"
                          className="pencil-btn"
                          aria-label="Edit account nickname"
                          title="Edit nickname"
                          onClick={() => setEditingName(true)}
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                  </span>
                )}
              </dd>
            </div>
          </dl>
          {complete && canSend(account) && (
            <div className="account-manage-bar">
              <div className="account-primary-area">
                {data.isPrimary ? (
                  <span className="badge primary-status-badge">
                    Primary for Vaultora ID
                  </span>
                ) : (
                  <button
                    disabled={busy}
                    className="btn-link"
                    onClick={() => change("primary", {})}
                  >
                    Make primary for Vaultora ID payments
                  </button>
                )}
              </div>
              <Link className="muted-note text-xs" to="/settings" state={{ section: "closure" }}>
                Account closure in Settings
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function ClosureManager() {
  const privacy = useOutletContext();
  const accounts = useSession((s) => s.accounts).filter(
    (a) => a.accountType !== "SYSTEM",
  );
  const complete = useSession((s) => s.profile?.profileStatus === "COMPLETED");
  const hideBalances = useDisplay((s) => s.hideBalances);
  const [selectedId, setSelectedId] = useState(accounts[0]?.accountId || "");
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const dialog = useRef(null);
  const account =
    accounts.find((a) => a.accountId === selectedId) || accounts[0];
  const path = account ? "/accounts/" + account.accountId : "";
  const [request, closureStatus] = useRead(
    !privacy && account && path + "/closure-request",
    revision,
  );
  async function submitClosure(action, body) {
    if (busy || !account) return;
    setBusy(true);
    try {
      const isCreate = action === "closure-request";
      const r = await api(
        path + "/" + action,
        body,
        isCreate ? "post" : "patch",
      );
      refresh((n) => n + 1);
      dialog.current?.close();
      toast.success(r.message);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  if (privacy) {
    return (
      <p className="empty-state">
        Turn off privacy mode to view account details and manage closure requests.
      </p>
    );
  }
  if (!complete) {
    return (
      <div className="closure-callout warning">
        <AlertTriangle size={18} aria-hidden="true" />
        <div>
          <strong>Complete your profile first</strong>
          <p>Finish profile setup before submitting an account closure request.</p>
          <Link className="btn-link" to="/onboarding">
            Complete Profile
          </Link>
        </div>
      </div>
    );
  }
  if (!accounts.length) {
    return (
      <p className="empty-state">
        No customer bank accounts are available for closure.
      </p>
    );
  }
  const maskedNumber = account.accountNumber
    ? "•••• " + String(account.accountNumber).slice(-4)
    : "Number unavailable";
  const eligible = canSend(account);
  const hasPending = request?.status === "PENDING";
  return (
    <div className="stack closure-section">
      <div className="closure-callout">
        <AlertTriangle size={18} aria-hidden="true" />
        <div>
          <strong>Account closure is different from profile deletion</strong>
          <p>
            Closing a bank account submits that individual Savings or Current
            account for review. Your Vaultora profile, login credentials and
            other accounts remain active.
          </p>
        </div>
      </div>
      <div className="closure-controls">
        <label className="stack-label" htmlFor="closure-account">
          Select account
          <select
            id="closure-account"
            className="native-select compact-select"
            value={account.accountId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.accountId} value={a.accountId}>
                {(a.nickname || "Account") +
                  " (" +
                  readable(a.accountType) +
                  ")"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="closure-account-card">
        <dl className="closure-meta-grid">
          <div>
            <dt>Account type</dt>
            <dd>{readable(account.accountType)}</dd>
          </div>
          <div>
            <dt>Account number</dt>
            <dd className="tabular-nums">{maskedNumber}</dd>
          </div>
          <div>
            <dt>Balance</dt>
            <dd className="tabular-nums">
              {hideBalances ? "••••" : money(account.balance)}
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd className="closure-badges">
              {account.isPrimary && (
                <span className="badge primary-status-badge">Primary</span>
              )}
              <span className="badge" data-status={account.status}>
                {readable(account.status)}
              </span>
            </dd>
          </div>
        </dl>
        {request === undefined ? (
          closureStatus
        ) : hasPending ? (
          <div className="closure-status" data-status="PENDING" role="status">
            <span>
              Pending closure request
              {request.requestId && !/^[a-f0-9]{24}$/i.test(request.requestId) && (
                <small className="closure-ref"> · Ref {request.requestId}</small>
              )}
            </span>
            <button
              type="button"
              className="btn secondary compact-btn"
              disabled={busy}
              onClick={() => submitClosure("closure-request/cancel", {})}
            >
              Cancel request
            </button>
          </div>
        ) : null}
      </div>
      <div className="closure-rules">
        <h4>Closure requirements</h4>
        <ul>
          <li>Balance must be ₹0 with no pending transfers.</li>
          <li>Make another active account primary first if closing your primary account.</li>
          <li>Requests are reviewed before the account closes.</li>
        </ul>
      </div>
      <div className="closure-actions">
        {eligible && request !== undefined && !hasPending ? (
          <button
            type="button"
            className="danger-btn"
            disabled={busy}
            onClick={() => dialog.current?.showModal()}
          >
            Request account closure
          </button>
        ) : !eligible ? (
          <p className="muted-note text-xs">
            This account is {readable(account.status).toLowerCase()} and cannot
            submit a new closure request.
          </p>
        ) : null}
      </div>
      <dialog
        className="panel"
        ref={dialog}
        aria-label="Confirm account closure request"
        onCancel={(e) => busy && e.preventDefault()}
      >
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const reason = e.target.reason.value.trim();
            submitClosure("closure-request", reason ? { reason } : {});
          }}
        >
          <h3>Request closure of {account.nickname || "this account"}?</h3>
          <p className="muted-note">
            This submits a closure request for{" "}
            <strong>
              {readable(account.accountType)} ({maskedNumber})
            </strong>
            . Your Vaultora login and profile remain active.
          </p>
          <label className="stack-label">
            Reason (optional)
            <div className="field">
              <input
                name="reason"
                maxLength={500}
                placeholder="Optional reason for closing"
              />
            </div>
          </label>
          <div className="row dialog-actions">
            <button
              type="button"
              className="btn secondary compact-btn"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button className="btn danger-solid compact-btn" disabled={busy}>
              {busy ? "Submitting…" : "Submit request"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
export function Manage({ account }) {
  return (
    <section className="panel">
      <Summary account={account} privacy={useOutletContext()} manage />
    </section>
  );
}
export function Overview({ account, privacy }) {
  const [data, status] = useRead(
    "/transactions?limit=30&accountId=" + account.accountId,
    account,
  );
  return (
    <>
      <section className="panel stack session-flow dash-flow-area">
        <div className="row">
          <h3>Cash flow</h3>
          {data && (
            <small className="muted-note">
              {data.pagination.hasNextPage
                ? "Latest 30 entries · IST"
                : "All entries · IST"}
            </small>
          )}
        </div>
        <Summary account={account} privacy={privacy} />
        {data ? (
          <Flow
            account={account}
            privacy={privacy}
            receipts={data.transactions.map((t) => ({
              ...t,
              [t.type === "CREDIT" ? "toAccountNumber" : "fromAccountNumber"]:
                t.accountNumber,
            }))}
          />
        ) : (
          status
        )}
      </section>
      {data && <Rows items={data.transactions.slice(0, 3)} recent />}
    </>
  );
}
function Rows({ items, recent, emptyText = "No matching transactions.", children }) {
  const privacy = useOutletContext(),
    dlg = useRef();
  const [id, choose] = useState("");
  const [detail, status] = useRead(id && "/transactions/" + id);
  const mask = (n) => (privacy ? "••••" : "•••• " + String(n).slice(-4));
  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: recent ? undefined : "numeric",
    });
  return (
    <section
      className={
        recent
          ? "panel recent stack dash-recent-area"
          : "panel recent stack activity-panel"
      }
    >
      {recent && (
        <div className="row activity-head">
          <h3>Recent activity</h3>
          <Link className="btn-link text-sm" to="/transactions">
            View all
          </Link>
        </div>
      )}
      {children}
      {items?.length === 0 && (
        <p className="empty-state">{emptyText}</p>
      )}
      {items && items.length > 0 && (
        <div className={recent ? "recent-list" : "tx-list"} role={recent ? undefined : "table"}>
          {!recent && (
            <div className="tx-head" role="row">
              <span>Date</span>
              <span>Counterparty</span>
              <span>Direction</span>
              <span>Status</span>
              <span className="text-right">Amount</span>
            </div>
          )}
          {items.map((t) => {
            const isCredit = t.type === "CREDIT";
            const counterparty =
              !isCredit && !privacy && t.toVaultoraId
                ? t.toVaultoraId
                : mask(t.counterpartyAccountNumber);
            return (
              <button
                className={recent ? "row movement" : "movement tx-row"}
                role={recent ? undefined : "row"}
                key={t.ledgerEntryId}
                onClick={() => {
                  choose(t.ledgerEntryId);
                  dlg.current.showModal();
                }}
              >
                {recent ? (
                  <>
                    <span className="tx-party">
                      <span
                        className="tx-dir-icon"
                        data-type={t.type}
                        aria-hidden="true"
                      >
                        {isCredit ? (
                          <ArrowDownLeft size={14} />
                        ) : (
                          <ArrowUpRight size={14} />
                        )}
                      </span>
                      <span className="tx-party-text">
                        <strong>
                          {isCredit ? "Credit" : "Debit"} · {counterparty}
                        </strong>
                        <small>
                          {formatDate(t.createdAt)} · {readable(t.status)}
                        </small>
                      </span>
                    </span>
                    <strong
                      className="tx-amt"
                      style={{ color: "var(--" + t.type.toLowerCase() + ")" }}
                    >
                      {privacy ? "••••" : (isCredit ? "+" : "−") + money(t.amount)}
                    </strong>
                  </>
                ) : (
                  <>
                    <span className="tx-date" role="cell">
                      {formatDate(t.createdAt)}
                    </span>
                    <span className="tx-party" role="cell">
                      <span
                        className="tx-dir-icon"
                        data-type={t.type}
                        aria-hidden="true"
                      >
                        {isCredit ? (
                          <ArrowDownLeft size={14} />
                        ) : (
                          <ArrowUpRight size={14} />
                        )}
                      </span>
                      <span className="truncate">{counterparty}</span>
                    </span>
                    <span role="cell">
                      <span className="dir-pill" data-type={t.type}>
                        {isCredit ? "Credit" : "Debit"}
                      </span>
                    </span>
                    <span role="cell">
                      <small className="badge" data-status={t.status}>
                        {readable(t.status)}
                      </small>
                    </span>
                    <strong
                      role="cell"
                      className="tx-amt text-right"
                      style={{ color: "var(--" + t.type.toLowerCase() + ")" }}
                    >
                      {privacy ? "••••" : (isCredit ? "+" : "−") + money(t.amount)}
                    </strong>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
      <dialog
        className="panel"
        ref={dlg}
        onClose={() => choose("")}
        aria-label="Transaction details"
      >
        {detail ? (
          <div className="receipt stack">
            <div className="row">
              <span className="dir-pill" data-type={detail.type}>
                {readable(detail.type)}
              </span>
              <span className="badge" data-status={detail.status}>
                {readable(detail.status)}
              </span>
            </div>
            <h2>{privacy ? "••••" : money(detail.amount)}</h2>
            <p>
              {new Date(detail.createdAt).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              IST
            </p>
            <dl className="receipt-grid">
              <div>
                <dt>From</dt>
                <dd>
                  <code>{mask(detail.senderAccountNumber)}</code>
                </dd>
              </div>
              <div>
                <dt>To</dt>
                <dd>
                  <code>{mask(detail.receiverAccountNumber)}</code>
                  {!privacy && detail.toVaultoraId && (
                    <span className="block text-xs">{detail.toVaultoraId}</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Reference</dt>
                <dd>
                  <code>{privacy ? "••••" : detail.transactionId}</code>
                </dd>
              </div>
            </dl>
            <button
              className="accent print-action"
              onClick={() => window.print()}
            >
              Print / Save PDF
            </button>
          </div>
        ) : (
          status
        )}
        <button className="btn mt-4 w-full justify-center" onClick={() => dlg.current.close()}>
          Close
        </button>
      </dialog>
    </section>
  );
}
export function Activity() {
  const accounts = useSession((s) => s.accounts),
    privacy = useOutletContext();
  const [q, set] = useState({ page: 1 });
  const [query, search] = useState("");
  const [filtersOpen, toggleFilters] = useState(false);
  function filter(k, v) {
    const next = { ...q, page: 1, [k]: v };
    if (!v) delete next[k];
    set(next);
  }
  const hasFilters = !!(query.trim() || q.accountId || q.type || q.startDate || q.endDate);
  const [data, status] = useRead("/transactions?" + new URLSearchParams(q));
  return (
    <div className="stack activity-shell">
      <Rows
        emptyText={hasFilters ? "No matching transactions" : "No transactions yet"}
        items={data?.transactions.filter((t) =>
          [t.transactionId, t.status, t.toVaultoraId].some((v) =>
            String(v || "")
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
          ),
        )}
      >
        <div className="activity-toolbar">
          <div className="activity-top-row">
            <div className="activity-title-group">
              <h2>Transaction activity</h2>
              {data && (
                <small className="muted-note">
                  {data.pagination.totalTransactions}{" "}
                  {data.pagination.totalTransactions === 1 ? "entry" : "entries"}
                </small>
              )}
            </div>
            <div className="activity-search-actions">
              <div className="field search-field activity-search">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search loaded transactions on this page"
                  placeholder="Search this page (ref or status)"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    className="search-clear"
                    aria-label="Clear search"
                    onClick={() => search("")}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <button
                type="button"
                className="btn secondary compact-btn filter-toggle-btn"
                aria-expanded={filtersOpen}
                onClick={() => toggleFilters(!filtersOpen)}
              >
                <SlidersHorizontal size={15} /> Filters
              </button>
            </div>
          </div>
          <div className={filtersOpen ? "activity-filter-row is-open" : "activity-filter-row"}>
            <label>
              Account
              <select
                value={q.accountId || ""}
                onChange={(e) => filter("accountId", e.target.value)}
              >
                <option value="">All accounts</option>
                {accounts.map((a) => (
                  <option key={a.accountId} value={a.accountId}>
                    {privacy ? a.accountType : a.nickname}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Direction
              <select
                value={q.type || ""}
                onChange={(e) => filter("type", e.target.value)}
              >
                <option value="">All</option>
                <option value="CREDIT">Credit</option>
                <option value="DEBIT">Debit</option>
              </select>
            </label>
            {["startDate", "endDate"].map((k, i) => (
              <label key={k}>
                {i ? "To" : "From"} (IST)
                <input
                  type="date"
                  value={q[k] || ""}
                  min={i ? q.startDate : undefined}
                  max={i ? indiaDate() : q.endDate || indiaDate()}
                  onChange={(e) => filter(k, e.target.value)}
                />
              </label>
            ))}
            {hasFilters && (
              <button
                type="button"
                className="btn-link clear-filters-btn"
                onClick={() => {
                  search("");
                  set({ page: 1 });
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
        {!data && status}
      </Rows>
      {data?.pagination.totalPages > 1 && (
        <div className="row panel pagination-bar">
          <button
            className="btn secondary compact-btn"
            disabled={q.page === 1}
            onClick={() => filter("page", q.page - 1)}
          >
            Previous
          </button>
          <span className="text-sm font-medium tabular-nums">
            Page {q.page} of {data.pagination.totalPages}
          </span>
          <button
            className="btn secondary compact-btn"
            disabled={!data.pagination.hasNextPage}
            onClick={() => filter("page", q.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
export function Favourites() {
  const privacy = useOutletContext(),
    complete = useSession((s) => s.profile?.profileStatus === "COMPLETED");
  const [version, bump] = useState(0);
  const [kind, kindChange] = useState("account");
  const [edit, set] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const dlg = useRef();
  const [items, status] = useRead(
    !privacy && complete && "/favourites",
    version,
  );
  if (!complete)
    return (
      <Link className="btn-link" to="/onboarding">
        Complete your profile to use favourites
      </Link>
    );
  if (privacy) return <p>Turn off privacy mode to manage favourites.</p>;
  function open(item) {
    fail("");
    kindChange("account");
    set(item);
    dlg.current.showModal();
  }
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    const form = new FormData(e.target),
      body = { nickname: form.get("nickname")?.trim() };
    if (!edit.favouriteId) {
      const value = form.get("receiver").trim();
      if (form.get("kind") === "id")
        body.vaultoraId =
          value.toLowerCase().replace(/@vaultora$/, "") + "@vaultora";
      else body.accountNumber = value.replace(/\s/g, "").toUpperCase();
    }
    try {
      await api(
        "/favourites" + (edit.favouriteId ? "/" + edit.favouriteId : ""),
        edit.remove ? {} : body,
        edit.remove ? "delete" : edit.favouriteId ? "patch" : "post",
      );
      dlg.current?.close();
      bump((x) => x + 1);
      toast.success(edit.remove ? "Favourite removed" : "Favourite saved");
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="favourites-shell stack">
      <div>
        <h2>Favourites</h2>
        <p className="muted-note text-sm">
          Trusted recipients saved for quicker transfers.
        </p>
      </div>
      {!items ? (
        <div className="panel">{status}</div>
      ) : !items.length ? (
        <div className="panel fav-empty">
          <span className="fav-empty-icon" aria-hidden="true">
            <Star size={24} />
          </span>
          <h3>No favourites yet</h3>
          <p className="muted-note text-sm">
            Save trusted recipients for faster transfers.
          </p>
          <button type="button" className="btn compact-btn" onClick={() => open({})}>
            <Plus size={16} /> Add Favourite
          </button>
        </div>
      ) : (
        <>
          <div className="panel recipient-grid">
            {items.map((f) => (
              <div
                className={
                  f.available ? "recipient-card" : "recipient-card unavailable"
                }
                key={f.favouriteId}
              >
                <div className="recipient-info">
                  <span className="avatar recipient-avatar" aria-hidden="true">
                    {initials(f.nickname || f.recipientName || "R")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="recipient-nick">{f.nickname}</strong>
                      {!f.available && (
                        <span className="badge" data-status="FROZEN">
                          Unavailable
                        </span>
                      )}
                    </div>
                    {f.recipientName && f.recipientName !== f.nickname && (
                      <span className="recipient-subname">{f.recipientName}</span>
                    )}
                    <p className="recipient-handle tabular-nums truncate">
                      {f.vaultoraId || f.maskedAccountNumber}
                    </p>
                  </div>
                </div>
                <div className="recipient-actions">
                  {f.available && (
                    <Link
                      className="btn compact-btn"
                      to="/transfer"
                      state={{ favouriteId: f.favouriteId }}
                      onClick={() => useSession.setState({ payee: f })}
                    >
                      Pay
                    </Link>
                  )}
                  <details
                    className="fav-menu"
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget))
                        e.currentTarget.open = false;
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") e.currentTarget.open = false;
                    }}
                  >
                    <summary
                      className="fav-menu-trigger"
                      aria-label={"More actions for " + f.nickname}
                    >
                      <MoreVertical size={16} />
                    </summary>
                    <div className="fav-menu-pop">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.closest("details").open = false;
                          open(f);
                        }}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={(e) => {
                          e.currentTarget.closest("details").open = false;
                          open({ ...f, remove: true });
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </details>
                </div>
              </div>
            ))}
          </div>
          <div className="fav-add-footer">
            <button
              type="button"
              className="btn compact-btn"
              onClick={() => open({})}
            >
              <Plus size={16} /> Add Favourite
            </button>
          </div>
        </>
      )}
      <dialog
        ref={dlg}
        className="panel"
        onCancel={(e) => busy && e.preventDefault()}
        onClose={() => set(null)}
      >
        {edit && (
          <form className="stack" onSubmit={save}>
            <h3>
              {edit.remove
                ? "Remove " + edit.nickname + "?"
                : edit.favouriteId
                  ? "Rename favourite"
                  : "Add favourite"}
            </h3>
            {!edit.remove && (
              <label className="stack-label">
                Nickname
                <div className="field">
                  <input required name="nickname" defaultValue={edit.nickname} />
                </div>
              </label>
            )}
            {!edit.favouriteId && (
              <>
                <label className="stack-label">
                  Send using
                  <select
                    className="native-select"
                    name="kind"
                    onChange={(e) => kindChange(e.target.value)}
                  >
                    <option value="account">Account number</option>
                    <option value="id">Vaultora ID</option>
                  </select>
                </label>
                <label className="stack-label">
                  Recipient
                  <div className="field">
                    <input
                      key={kind}
                      required
                      name="receiver"
                      placeholder={
                        kind === "id"
                          ? "Enter recipient’s ID"
                          : "VLT1 01•• •••• ••••"
                      }
                      onInput={(e) => {
                        if (kind === "id")
                          e.target.value = e.target.value.split("@")[0];
                      }}
                    />
                    {kind === "id" && <span className="id-suffix">@vaultora</span>}
                  </div>
                </label>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="row dialog-actions">
              <button
                disabled={busy}
                type="button"
                className="btn secondary"
                onClick={() => dlg.current.close()}
              >
                Cancel
              </button>
              <button
                disabled={busy}
                className={edit.remove ? "btn danger-solid" : "btn"}
              >
                {edit.remove ? "Remove" : "Save"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}

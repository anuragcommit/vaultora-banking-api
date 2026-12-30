import { useDisplay } from "./store";
import { formatBalance, Refresh, refreshAccounts } from "./Balances";
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import {
  Plus,
  X,
  PiggyBank,
  BriefcaseBusiness,
  CircleCheck,
} from "lucide-react";
import { useSession } from "./store";
import { eligibility, openingCode, createAccount, errorText } from "./api";
import { Identifier } from "./Identity";

const types = {
  SAVINGS: {
    icon: PiggyBank,
    description: "Separate your salary, emergency savings or education fund.",
    purposes: [
      "PERSONAL_SAVINGS",
      "EMERGENCY_FUND",
      "SALARY",
      "DAILY_EXPENSES",
      "EDUCATION",
      "MEDICAL_EXPENSES",
      "INVESTMENT",
      "OTHER",
    ],
  },
  CURRENT: {
    icon: BriefcaseBusiness,
    description: "Keep business and everyday expenses separate from savings.",
    purposes: ["BUSINESS", "DAILY_EXPENSES", "OTHER"],
  },
};
const readable = (value) =>
  value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (c) => c.toUpperCase());
const steps = [
  "Choose an account",
  "Account details",
  "Review application",
  "Verify your email",
  "Account opened",
];

export function AccountCard({ account: a, opening = false }) {
  const privacy = useOutletContext();
  const hiddenBalances = useDisplay((s) => s.hideBalances);
  return (
    <div className="balance account-card stack">
      <div className="row">
        <strong className="truncate">{privacy ? "••••" : a.nickname || "Account"}</strong>
        <div className="flex items-center gap-1.5">
          {a.isPrimary && (
            <span className="badge primary-badge">Primary</span>
          )}
          <span className="badge" data-status={a.status}>
            {a.status}
          </span>
        </div>
      </div>
      <small>
        {a.accountType ? readable(a.accountType) : "Type unavailable"} ·{" "}
        {a.currency}
      </small>
      <Identifier id={a.accountNumber} />
      <div className="row">
        <span>
          {opening ? "Opening balance" : "Balance"}{" "}
          <b>{privacy || hiddenBalances ? "••••" : formatBalance(a)}</b>{" "}
          {!opening && <Refresh id={a.accountId} />}
        </span>
        <small>
          {privacy
            ? "••••"
            : a.purpose
              ? readable(a.purpose)
              : "Purpose unavailable"}
        </small>
      </div>
      <small>
        Opened{" "}
        {new Date(a.createdAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        })}{" "}
        IST
      </small>
    </div>
  );
}

export function useAccountEligibility() {
  const user = useSession((s) => s.user);
  const profile = useSession((s) => s.profile);
  const cached = useSession((s) => s.eligibility);
  const setEligibility = useSession((s) => s.setEligibility);
  useEffect(() => {
    if (
      !user ||
      user.systemUser ||
      profile?.profileStatus !== "COMPLETED" ||
      cached !== null
    )
      return;
    let active = true;
    eligibility()
      .then(({ data }) => {
        if (active) setEligibility(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, profile?.profileStatus, cached, setEligibility]);
  return cached;
}

export function Create({ count = 0, preselectType = "" }) {
  const user = useSession((s) => s.user);
  const [open, set] = useState(false);
  const privacy = useOutletContext();
  const complete = useSession((s) => s.profile.profileStatus === "COMPLETED");
  const limits = useAccountEligibility();
  if (user.systemUser) return null;
  if (!complete)
    return (
      <Link
        className="btn compact-btn"
        to="/onboarding"
        aria-label="Complete Profile to open a new account"
      >
        <Plus size={16} />
        Complete profile to open account
      </Link>
    );
  if (limits && (!limits.canCreateAccount || limits.remainingAccounts === 0))
    return null;
  const label =
    count === 0
      ? "Open your first account"
      : limits?.currentAvailable && !limits?.savingsAvailable
        ? "Open Current Account"
        : limits?.savingsAvailable && !limits?.currentAvailable
          ? "Open Savings Account"
          : "New account";
  const btnClass = count === 0 ? "btn" : "btn secondary compact-btn";
  return (
    <>
      <button
        type="button"
        className={btnClass}
        disabled={privacy}
        title={privacy ? "Turn off privacy mode to open an account" : undefined}
        onClick={() => set(true)}
      >
        <Plus size={16} />
        {label}
      </button>
      {open &&
        createPortal(
          <Application
            close={() => set(false)}
            user={user}
            initialType={preselectType}
          />,
          document.querySelector(".app"),
        )}
    </>
  );
}

function Application({ user, close, initialType = "" }) {
  const modal = useRef(null),
    lock = useRef(false);
  const navigate = useNavigate();
  const [step, go] = useState(initialType ? 1 : 0),
    [limits, setLimits] = useState(useSession.getState().eligibility),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [accountType, choose] = useState(initialType),
    [nickname, name] = useState(""),
    [purpose, pick] = useState(""),
    [termsAccepted, accept] = useState(false);
  const [otp, code] = useState(""),
    [timer, time] = useState(null),
    [now, tick] = useState(Date.now),
    [account, save] = useState(null);
  const { setEligibility } = useSession();
  const left = (key) =>
    Math.max(0, Math.ceil(((timer?.[key] || 0) - now) / 1000));
  const resend = left("resend"),
    expires = left("expires");
  const valid = nickname.trim().length >= 3 && nickname.trim().length <= 40;
  const full =
    limits && (!limits.canCreateAccount || limits.remainingAccounts === 0);
  async function load() {
    fail("");
    try {
      const { data } = await eligibility();
      setLimits(data);
      setEligibility(data);
    } catch (err) {
      fail(errorText(err));
    }
  }
  useEffect(() => {
    modal.current.showModal();
    load();
  }, []);
  useEffect(() => {
    if (!timer || (!expires && !resend)) return;
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer, !!expires, !!resend]);
  useEffect(() => {
    modal.current.scrollTop = 0;
    modal.current.querySelector(step === 3 ? "#opening-otp" : "h2")?.focus();
  }, [step]);
  function back(target) {
    fail("");
    code("");
    accept(false);
    go(target);
  }
  async function submit(e) {
    e.preventDefault();
    if (lock.current || step < 1 || step > 3) return;
    if (step === 1) {
      if (valid && purpose) go(2);
      return;
    }
    const verify = step === 3 && e.nativeEvent.submitter?.value !== "resend";
    if (!termsAccepted || (verify ? !expires || otp.length !== 6 : resend > 0))
      return;
    lock.current = true;
    wait(true);
    fail("");
    try {
      if (verify) {
        const { data } = await createAccount(otp);
        refreshAccounts({ force: true });
        save(data);
        code("");
        time(null);
        go(4);
        load();
      } else {
        const details = {
          accountType,
          nickname: nickname.trim(),
          purpose,
          termsAccepted,
        };
        const start = Date.now();
        const { data } = await openingCode(details);
        time({
          resend: start + data.resendAfter * 1000,
          expires: start + data.expiresIn * 1000,
        });
        tick(Date.now());
        code("");
        go(3);
        if (step === 3) modal.current?.querySelector("#opening-otp")?.focus();
      }
    } catch (err) {
      const status = err.response?.status;
      if (!verify && status === 429)
        fail(
          "Wait 60 seconds from your last request before sending another code.",
        );
      else if (!verify && status === 503)
        fail(
          "Could not send a code to your registered email. Please try again later.",
        );
      else if (!verify && !status)
        fail(
          "Delivery could not be confirmed. Check your inbox before retrying.",
        );
      else fail(errorText(err, verify));
      if (verify) code("");
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  function finish(path) {
    close();
    navigate(path);
    if (path === "/accounts?view=details")
      requestAnimationFrame(() =>
        document
          .getElementById("account-" + account.accountId)
          ?.scrollIntoView({ block: "nearest" }),
      );
  }
  return (
    <dialog
      ref={modal}
      className="panel opening"
      aria-labelledby="opening-title"
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
    >
      <div className="row">
        <small className="eyebrow">Step {step + 1} of 5</small>
        <button
          className="icon"
          aria-label="Close"
          disabled={busy}
          onClick={close}
        >
          <X />
        </button>
      </div>
      <div className="progress">
        {steps.map((s, i) => (
          <span key={s} className={i <= step ? "done" : ""} />
        ))}
      </div>
      <form className="stack" key={step} onSubmit={submit}>
        <h2 id="opening-title" tabIndex={-1}>
          {steps[step]}
        </h2>
        {step === 0 &&
          (!limits ? (
            error ? (
              <button type="button" className="btn secondary" onClick={load}>
                Try again
              </button>
            ) : (
              <div role="status" className="skeleton">
                Checking eligibility…
              </div>
            )
          ) : (
            <>
              <p>
                {limits.totalAccounts} of {limits.maximumAccounts} accounts
                opened · One per type
              </p>
              {full && (
                <strong>
                  You’ve reached the account limit. You can view your existing
                  accounts on the Accounts page.
                </strong>
              )}
              <div className="choices">
                {Object.entries(types).map(
                  ([type, { icon: Icon, description }]) => {
                    const available =
                      !full && limits[type.toLowerCase() + "Available"];
                    return (
                      <button
                        type="button"
                        key={type}
                        disabled={!available}
                        onClick={() => {
                          if (type !== accountType) pick("");
                          choose(type);
                          back(1);
                        }}
                      >
                        <i>
                          <Icon />
                        </i>
                        <strong>{readable(type)}</strong>
                        <p>{description}</p>
                        <small>
                          {available
                            ? "INR · ₹0 opening balance"
                            : "Unavailable"}
                        </small>
                      </button>
                    );
                  },
                )}
              </div>
            </>
          ))}
        {(step === 1 || step === 2) && (
          <>
            <div className="review">
              <strong>{user.name}</strong>
              <p>{user.email}</p>
              <p>{readable(accountType)} · INR · ₹0 opening balance</p>
            </div>
            {step === 1 ? (
              <>
                <label>
                  Account nickname
                  <div className="field">
                    <input
                      required
                      id="nickname"
                      minLength={3}
                      maxLength={40}
                      value={nickname}
                      placeholder="e.g. Rainy day fund"
                      onChange={(e) => name(e.target.value)}
                    />
                  </div>
                </label>
                <small role={nickname && !valid ? "alert" : undefined}>
                  Use 3–40 characters to identify this account.
                </small>
                <label>
                  Account purpose
                  <select
                    required
                    id="purpose"
                    value={purpose}
                    onChange={(e) => pick(e.target.value)}
                  >
                    <option value="">Choose a purpose</option>
                    {types[accountType].purposes.map((p) => (
                      <option key={p} value={p}>
                        {readable(p)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <div className="row">
                  <span>Nickname</span>
                  <strong>{nickname.trim()}</strong>
                </div>
                <div className="row">
                  <span>Purpose</span>
                  <strong>{readable(purpose)}</strong>
                </div>
                <p>
                  This is an educational simulation with no real funds. You may
                  open one Savings and one Current account. Keep your
                  verification code private.
                </p>
                <label className="terms">
                  <input
                    type="checkbox"
                    required
                    checked={termsAccepted}
                    onChange={(e) => accept(e.target.checked)}
                  />
                  I accept these terms and confirm my details are correct.
                </label>
              </>
            )}
            <div className="row">
              <button
                type="button"
                className="accent"
                disabled={busy}
                onClick={() => back(step - 1)}
              >
                Back
              </button>
              <button
                className="btn"
                disabled={
                  busy ||
                  !purpose ||
                  !valid ||
                  (step === 2 && (!termsAccepted || resend > 0))
                }
              >
                {step === 1
                  ? "Review application"
                  : busy
                    ? "Sending…"
                    : resend
                      ? "Send in " + resend + "s"
                      : "Send code"}
              </button>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <p>
              Enter the six-digit code sent to <strong>{user.email}</strong> for
              your {readable(accountType)} account.
            </p>
            <input
              aria-label="Account opening code"
              className="digits"
              id="opening-otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              value={otp}
              onChange={(e) =>
                code(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
              }
            />
            <small>
              {expires
                ? "Expires in " +
                  Math.floor(expires / 60) +
                  ":" +
                  String(expires % 60).padStart(2, "0")
                : "Code expired. Request a new one."}
            </small>
            <button
              className="btn"
              disabled={busy || otp.length !== 6 || !expires}
            >
              {busy ? "Please wait…" : "Verify and open"}
            </button>
            <div className="row">
              <button type="button" disabled={busy} onClick={() => back(1)}>
                Edit details
              </button>
              <button
                type="submit"
                formNoValidate
                value="resend"
                className="accent"
                disabled={busy || resend > 0}
              >
                {resend ? "Resend in " + resend + "s" : "Resend code"}
              </button>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <CircleCheck className="accent" />
            <AccountCard account={account} opening />
            <div className="row">
              <button
                type="button"
                className="accent"
                onClick={() => finish("/accounts")}
              >
                Accounts overview
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => finish("/accounts?view=details")}
              >
                View account
              </button>
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
    </dialog>
  );
}

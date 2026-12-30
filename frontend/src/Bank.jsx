import { ThemeToggle } from "./ui";
import {
  AccountStatus,
  canSend,
  Refresh,
  formatBalance,
  refreshAccounts,
  totals,
} from "./Balances";
import { Identifier, SignOut, initials } from "./Identity";
export { Profile } from "./Identity";

import { Manage, Overview } from "./Banking";
export { Activity, Favourites } from "./Banking";
import { Star } from "lucide-react";
import "./customer.css";
import { useEffect, useRef, useState } from "react";
import {
  useSearchParams,
  useOutletContext,
  Navigate,
  Link,
  NavLink,
  Outlet,
} from "react-router-dom";
import {
  Send,
  Calculator,
  Eye,
  EyeOff,
  ChevronLeft,
  ArrowLeftRight,
  Wallet,
  User,
  Settings,
  ShieldCheck,
} from "lucide-react";

import { Brand, Footer } from "./ui";
import { Create, AccountCard, useAccountEligibility } from "./Opening";
import { useSession, useDisplay } from "./store";
const pages = [
  ["accounts", "Accounts", Wallet],
  ["transactions", "Activity", ArrowLeftRight],
  ["calculators", "Calculators", Calculator],
  ["favourites", "Favourites", Star],
  ["profile", "Profile", User],
  ["settings", "Settings", Settings],
];
export function Bank() {
  const user = useSession((s) => s.user);
  const { privacy, setPrivacy } = useDisplay();
  const menu = useRef(null);
  useEffect(() => {
    if (user && useSession.getState().accountState === "idle")
      refreshAccounts();
  }, [user?.userId]);
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="bank">
      <aside>
        <Brand to="/accounts" />
        <nav aria-label="Banking">
          {pages.map(([path, label, Icon]) => (
            <NavLink key={path} to={"/" + path}>
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-exit">
          <SignOut />
        </div>
      </aside>
      <div className="bank-content min-w-0">
        <header>
          <Brand to="/accounts" />
          <button
            className="icon"
            aria-label="Privacy mode"
            title="Privacy mode"
            aria-pressed={privacy}
            onClick={() => setPrivacy(!privacy)}
          >
            {privacy ? <EyeOff /> : <Eye />}
          </button>
          <ThemeToggle />
          <details
            ref={menu}
            className="profile-menu"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget))
                e.currentTarget.open = false;
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") menu.current.open = false;
            }}
          >
            <summary className="avatar" aria-label="Profile menu">
              {privacy ? <User /> : initials(user.name)}
            </summary>
            <div className="panel">
              {user.systemUser === true && (
                <Link to="/funding" onClick={() => (menu.current.open = false)}>
                  <Wallet />
                  Initial funding
                </Link>
              )}
              {pages.slice(3).map(([path, label, Icon]) => (
                <Link
                  key={path}
                  to={"/" + path}
                  onClick={() => (menu.current.open = false)}
                >
                  <Icon />
                  {label}
                </Link>
              ))}
            </div>
          </details>
        </header>
        <main>
          <Outlet context={privacy} />
        </main>
        <Footer />
      </div>
    </div>
  );
}
function Dashboard({ accounts, user }) {
  const privacy = useOutletContext();
  const { selected, select, receipts, accountState, profile } = useSession();

  const { preferred, hideBalances: defaultHidden, display } = useDisplay();
  const [hideBalances, hide] = useState(defaultHidden);
  const limits = useAccountEligibility();
  const account =
    accounts.find((a) => a.accountId === selected) ??
    accounts.find((a) =>
      preferred === "Primary" ? a.isPrimary : a.accountType === preferred,
    ) ??
    accounts[0];

  return (
    <>
      <div className="row greeting dashboard-title">
        <div>
          <p className="eyebrow">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1>
            {privacy
              ? "Account overview"
              : "Welcome back, " + user.name.split(" ")[0]}
          </h1>
        </div>
        {accounts.length > 0 && <Create count={accounts.length} />}
      </div>
      {profile.profileStatus !== "COMPLETED" && (
        <section className="panel row mb-3 flex-wrap gap-3 profile-banner">
          <div>
            <h3>Finish setting up your profile</h3>
            <p>Complete your details to open accounts and send money.</p>
          </div>
          <Link className="btn compact-btn" to="/onboarding">
            Complete Profile
          </Link>
        </section>
      )}
      {!account ? (
        <section className="panel first-account-panel">
          <div className="stack">
            <div>
              <h2>
                {accountState === "ready"
                  ? "Open your first Vaultora account"
                  : "Loading your accounts…"}
              </h2>
              <p className="muted-note">
                {user.systemUser
                  ? "System account overview."
                  : profile.profileStatus !== "COMPLETED"
                    ? "Complete your customer profile first to check account eligibility."
                    : limits && !limits.canCreateAccount
                      ? "New account opening is currently unavailable for your profile."
                      : "Start with a simulated Savings or Current account in INR with a ₹0 starting balance."}
              </p>
            </div>
            {accountState === "ready" && !user.systemUser && (
              <>
                <div className="first-account-options">
                  {(!limits || limits.savingsAvailable) && (
                    <div className="first-account-tile">
                      <strong>Savings Account</strong>
                      <small>Personal savings, salary, education or emergency goals.</small>
                    </div>
                  )}
                  {(!limits || limits.currentAvailable) && (
                    <div className="first-account-tile">
                      <strong>Current Account</strong>
                      <small>Separate business or recurring everyday expenses.</small>
                    </div>
                  )}
                </div>
                <div>
                  <Create count={0} />
                </div>
              </>
            )}
          </div>
        </section>
      ) : (
      <div className="dashboard-grid workspace dash-areas">
        <div className="dash-balance-area min-w-0">
          <section className="balance" aria-label="Account overview">
            <div className="row">
              <span className="flex items-center gap-2 font-semibold">
                <Wallet size={18} />{" "}
                {!privacy
                  ? (display === "Type"
                      ? account.accountType
                      : account.nickname) || "Account"
                  : "INR account"}
              </span>
              <div className="flex items-center gap-2">
                {account.isPrimary && (
                  <span className="badge primary-badge">Primary</span>
                )}
                <small className="badge" data-status={account.status}>
                  {account.status
                    ? account.status[0] + account.status.slice(1).toLowerCase()
                    : ""}
                </small>
              </div>
            </div>
            <div className="row balance-heading">
              <span>
                {(account.accountType || "Account") + " · " + account.currency}
              </span>
              <div className="flex gap-1.5">
                {!privacy && (
                  <button
                    className="refresh"
                    aria-label={hideBalances ? "Show balance" : "Hide balance"}
                    title={hideBalances ? "Show balance" : "Hide balance"}
                    onClick={() => hide(!hideBalances)}
                  >
                    {hideBalances ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                )}
                <Refresh />
              </div>
            </div>
            <div className="balance-figure">
              <h3>
                {privacy || hideBalances ? "••••••" : formatBalance(account)}
              </h3>
              {accounts.length > 1 && (
                <small className="all-accounts-total">
                  All accounts ·{" "}
                  {privacy || hideBalances ? "••••••" : totals(accounts)}
                </small>
              )}
            </div>
            <AccountStatus />
            <div className="balance-footer">
              {accounts.length > 1 && (
                <select
                  aria-label="Select account"
                  value={account.accountId}
                  onChange={(e) => select(e.target.value)}
                >
                  {accounts.map((a, i) => (
                    <option key={a.accountId} value={a.accountId}>
                      {privacy
                        ? "Account " + (i + 1)
                        : ((display === "Type"
                            ? a.accountType
                            : a.nickname) || "Account " + (i + 1)) +
                          (typeof a.accountNumber === "string" &&
                          a.accountNumber
                            ? " · •••• " + a.accountNumber.slice(-4)
                            : " · Number unavailable")}
                    </option>
                  ))}
                </select>
              )}
              <Identifier
                key={account.accountId}
                id={account.accountNumber}
              />
            </div>
          </section>
          <div className="actions quick-actions">
            {[
              ["accounts?view=details", "Details", Wallet],
              ["transfer", "Transfer", Send],
              pages[1],
            ].map(([path, label, Icon]) => (
              <Link key={path} className="shortcut" to={"/" + path}>
                <Icon size={17} />
                {label}
              </Link>
            ))}
          </div>
        </div>
        <Overview
          key={account.accountId}
          account={account}
          privacy={privacy || hideBalances}
        />
      </div>
      )}
    </>
  );
}
export function Accounts() {
  const hiddenBalances = useDisplay((s) => s.hideBalances);
  const { accounts, user } = useSession();
  const { select, accountState } = useSession();
  const privacy = useOutletContext();
  const [params] = useSearchParams();
  if (params.get("view") !== "details")
    return <Dashboard accounts={accounts} user={user} />;
  return (
    <>
      <div className="row greeting">
        <div>
          <Link className="btn-link flex items-center" to="/accounts">
            <ChevronLeft size={16} />
            Overview
          </Link>
          <h2>Accounts</h2>
        </div>
        <Create count={accounts.length} />
      </div>
      <section className="row account-total">
        <div>
          <p>Total balance · {accounts.length} accounts</p>
          {accounts.length > 0 && (
            <h3>{privacy || hiddenBalances ? "••••••" : totals(accounts)}</h3>
          )}
          <AccountStatus />
          {!accounts.length && accountState === "ready" && (
            <strong>No active or frozen accounts.</strong>
          )}
        </div>
        <Refresh />
      </section>
      <div className="dashboard-grid accounts-details-grid">
        {accounts.map((a) => (
          <section
            key={a.accountId}
            id={"account-" + a.accountId}
            className="account-detail-col stack"
          >
            <AccountCard account={a} />
            <Manage account={a} />
            <div className="row account-detail-links">
              <details className="funding-id-details">
                <summary className="cursor-pointer text-sm">
                  Account ID for initial funding
                </summary>
                <Identifier id={a.accountId} />
              </details>
              {canSend(a) && (
                <Link
                  className="accent font-semibold text-sm"
                  to="/transfer"
                  onClick={() => select(a.accountId)}
                >
                  Transfer money
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
export { default as Preferences } from "./Preferences";

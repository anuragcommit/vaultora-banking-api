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

import { Activity } from "./Payments";
export { Activity };
import Flow from "./CashFlow.jsx";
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
  Clock,
  Calculator,
  Eye,
  EyeOff,
  ChevronLeft,
  ArrowLeftRight,
  Wallet,
  User,
  Settings,
} from "lucide-react";

import { Brand, Footer } from "./ui";
import { Create, AccountCard } from "./Opening";
import { useSession, useDisplay } from "./store";
const pages = [
  ["accounts", "Accounts", Wallet],
  ["transactions", "Activity", ArrowLeftRight],
  ["calculators", "Calculators", Calculator],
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
        <SignOut />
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
            Accounts ·{" "}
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
        <Create />
      </div>
      {profile.profileStatus !== "COMPLETED" && (
        <section className="panel row mb-4 flex-wrap gap-3">
          <div>
            <h3>Finish setting up your profile</h3>
            <p>Complete your details to open accounts and send money.</p>
          </div>
          <Link className="btn" to="/onboarding">
            Complete Profile
          </Link>
        </section>
      )}
      <div className="dashboard-grid workspace">
        <div className="space-y-4 min-w-0">
          <section className="balance" aria-label="Account overview">
            <div className="row">
              <span className="flex items-center gap-2">
                <Wallet />{" "}
                {!privacy && account
                  ? (display === "Type"
                      ? account.accountType
                      : account.nickname) || "Account"
                  : "INR account"}
              </span>
              {account && (
                <small className="badge" data-status={account.status}>
                  {account.status}
                </small>
              )}
            </div>
            <div className="row balance-heading">
              <span>
                {account
                  ? (account.accountType || "Account") +
                    " · " +
                    account.currency +
                    (account.isPrimary ? " · Primary" : "")
                  : "Your accounts"}
              </span>
              <div className="flex gap-1">
                {account && !privacy && (
                  <button
                    aria-label={hideBalances ? "Show balance" : "Hide balance"}
                    onClick={() => hide(!hideBalances)}
                  >
                    {hideBalances ? <Eye /> : <EyeOff />}
                  </button>
                )}
                <Refresh />
              </div>
            </div>
            {account && (
              <>
                <h3>
                  {privacy || hideBalances ? "••••••" : formatBalance(account)}
                </h3>
                {accounts.length > 1 && (
                  <small>
                    All accounts ·{" "}
                    {privacy || hideBalances ? "••••••" : totals(accounts)}
                  </small>
                )}
              </>
            )}
            <AccountStatus />
            {account ? (
              <>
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
              </>
            ) : (
              accountState === "ready" && (
                <small>
                  No open accounts.{" "}
                  {user.systemUser || profile.profileStatus !== "COMPLETED"
                    ? ""
                    : "Choose New account to get started."}
                </small>
              )
            )}
          </section>
          <div className="actions">
            {[
              ["accounts?view=details", "Details", Wallet],
              ["transfer", "Transfer", Send],
              pages[1],
            ].map(([path, label, Icon]) => (
              <Link key={path} className="shortcut" to={"/" + path}>
                <Icon />
                {label}
              </Link>
            ))}
          </div>
        </div>
        <div className="space-y-4 min-w-0">
          <section className="panel session-flow">
            <h3>Cash flow</h3>
            <p className="text-sm">
              Completed transfers · This session only · IST
            </p>
            {account ? (
              <Flow
                key={account.accountId}
                account={account}
                receipts={receipts}
                privacy={privacy}
              />
            ) : (
              <p className="mt-4">
                Open an account to track incoming and outgoing transfers.
              </p>
            )}
          </section>
          {receipts.length ? (
            <Activity recent />
          ) : (
            <section className="panel recent">
              <div className="row">
                <h3>Recent activity</h3>
                <Link className="accent text-sm" to="/transactions">
                  View activity
                </Link>
              </div>
              <div className="empty-transfer">
                <i>
                  <Clock />
                </i>
                <p>Your transfers will appear here during this session.</p>
              </div>
            </section>
          )}
        </div>
      </div>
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
          <Link className="accent flex items-center" to="/accounts">
            <ChevronLeft />
            Overview
          </Link>
          <h2>Accounts</h2>
        </div>
        <Create />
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
      <div className="dashboard-grid">
        {accounts.map((a) => (
          <section
            key={a.accountId}
            id={"account-" + a.accountId}
            className="mt-4 stack"
          >
            <AccountCard account={a} />
            <div className="row">
              <details>
                <summary className="cursor-pointer text-sm">
                  Account ID for initial funding
                </summary>
                <Identifier id={a.accountId} />
              </details>
              {canSend(a) && (
                <Link
                  className="accent"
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

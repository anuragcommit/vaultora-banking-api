import { Projection, project, money } from "./Projection";
import { useRef, useState } from "react";
import {
  useOutletContext,
  Navigate,
  Link,
  NavLink,
  Outlet,
} from "react-router-dom";
import {
  Copy,
  Eye,
  EyeOff,
  Calculator,
  PiggyBank,
  ChevronRight,
  CircleCheck,
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  User,
  Settings,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Brand, Toggle, Notice } from "./ui";
import { createAccount, errorText } from "./api";
import { useSession, useTheme } from "./store";
const pages = [
  ["dashboard", "Home", LayoutDashboard],
  ["accounts", "Accounts", Wallet],
  ["transactions", "Activity", ArrowLeftRight],
  ["profile", "Profile", User],
  ["settings", "Settings", Settings],
];
export function Bank() {
  const user = useSession((s) => s.user);
  const [privacy, setPrivacy] = useState(false);
  const menu = useRef(null);
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="bank">
      <aside>
        <Brand />
        <nav>
          {pages.map(([path, label, Icon]) => (
            <NavLink key={path} to={"/" + path}>
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header>
          <Brand />
          <button
            className="icon"
            aria-label="Privacy mode"
            title="Privacy mode"
            aria-pressed={privacy}
            onClick={() => setPrivacy(!privacy)}
          >
            {privacy ? <EyeOff /> : <Eye />}
          </button>
          <Toggle />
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
              {privacy ? <User /> : user.name.slice(0, 1).toUpperCase()}
            </summary>
            <div className="panel">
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
          <footer>
            <Notice />
          </footer>
        </main>
      </div>
    </div>
  );
}
function Create() {
  const dialog = useRef(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const { add, clear } = useSession();
  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data, message } = await createAccount();
      add(data);
      dialog.current.close();
      toast.success(message);
    } catch (err) {
      const msg = errorText(err, true);
      if (err.response?.status === 401) {
        clear();
        toast.error(msg);
      } else setError(msg);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="btn"
        onClick={() => {
          setError("");
          dialog.current.showModal();
        }}
      >
        <Plus />
        New account
      </button>
      <dialog
        ref={dialog}
        className="panel"
        aria-label="Create account"
        onCancel={(e) => busy && e.preventDefault()}
      >
        <div className="flex justify-between items-center">
          <h2>Open an account?</h2>
          <button
            className="icon"
            disabled={busy}
            aria-label="Close"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
        </div>
        <p className="my-5">
          This creates a new INR account under your profile. Each confirmation
          opens a separate account.
        </p>
        {error && <div role="alert">{error}</div>}
        <button className="btn w-full mt-4" disabled={busy} onClick={submit}>
          {busy ? "Opening…" : "Confirm creation"}
        </button>
      </dialog>
    </>
  );
}
export function Activity() {
  return (
    <section className="panel">
      <i>
        <ArrowLeftRight />
      </i>
      <h3 className="mt-4">Transaction history unavailable</h3>
      <p>Vaultura can’t retrieve your transaction history yet.</p>
    </section>
  );
}

function Slider({ label, value, display, onChange, ...limits }) {
  return (
    <label>
      {label}
      <strong>{display}</strong>
      <input
        type="range"
        {...limits}
        value={value}
        aria-label={label}
        aria-valuetext={display}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    </label>
  );
}

function Planner({ sip, switchMode }) {
  const [amount, setAmount] = useState(sip ? 5000 : 500000);
  const [rate, setRate] = useState(sip ? 12 : 9);
  const [months, setMonths] = useState(sip ? 120 : 60);
  const { emi, invested, total, difference } = project(
    amount,
    rate,
    months,
    sip,
  );
  const title = sip ? "SIP calculator" : "EMI calculator";
  return (
    <section className="panel savings" aria-label={title}>
      <div className="row">
        <h3>
          {sip ? <PiggyBank /> : <Calculator />} {title}
        </h3>
        <div className="periods">
          {["EMI", "SIP"].map((mode) => (
            <button
              key={mode}
              aria-pressed={sip === (mode === "SIP")}
              onClick={() => switchMode(mode)}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>
      <Projection {...{ amount, rate, months, setMonths, sip }} compact />
      <Slider
        label={sip ? "Monthly investment" : "Loan amount"}
        value={amount}
        display={money(amount)}
        min={sip ? 500 : 10000}
        max={sip ? 100000 : 10000000}
        step={sip ? 500 : 10000}
        onChange={setAmount}
      />
      <Slider
        label={sip ? "Expected annual return" : "Annual interest"}
        value={rate}
        display={rate + "%"}
        min="0"
        max="30"
        step="0.1"
        onChange={setRate}
      />
      <Slider
        label="Duration"
        value={months}
        display={months + " months"}
        min="1"
        max="360"
        onChange={setMonths}
      />
      <div className="estimate" aria-live="polite">
        <p>{sip ? "Estimated value" : "Monthly EMI"}</p>
        <output className="accent text-3xl font-bold">
          {money(sip ? total : emi)}
        </output>
        <div>
          {sip ? "Total invested" : "Total repayment"}
          <b>{money(sip ? invested : total)}</b>
        </div>
        <div>
          {sip ? "Estimated profit" : "Total interest"}
          <b>{money(difference)}</b>
        </div>
      </div>
      <p className="mt-3">
        {sip
          ? "Assumes deposits at the start of each month and monthly compounding. Returns are not guaranteed."
          : "Assumes a fixed rate and monthly repayments. Excludes fees."}
      </p>
    </section>
  );
}

function Dashboard({ accounts, user }) {
  const privacy = useOutletContext();
  const [selected, select] = useState("");
  const [mode, switchMode] = useState("SIP");
  const account = accounts.find((a) => a._id === selected) ?? accounts[0];
  async function copy() {
    try {
      await navigator.clipboard.writeText(account._id);
      toast.success("Account ID copied");
    } catch {
      toast.error("Clipboard unavailable. Select the ID to copy it.");
    }
  }
  return (
    <>
      <div className="row greeting">
        <div>
          <p className="eyebrow">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h2>
            {privacy
              ? "Account overview"
              : "Welcome back, " + user.name.split(" ")[0]}
          </h2>
        </div>
        <Create />
      </div>
      <div className="dashboard-grid">
        <div className="space-y-4 min-w-0">
          <section className="balance">
            <div className="row">
              <span className="flex items-center gap-2">
                <Wallet /> {account?.currency ?? "INR"} account
              </span>
              {account && <small>{account.status}</small>}
            </div>
            <p>Available balance</p>
            <h3>{privacy ? "••••••" : "Unavailable"}</h3>
            {account ? (
              <>
                {accounts.length > 1 && (
                  <select
                    aria-label="Select account"
                    value={account._id}
                    onChange={(e) => select(e.target.value)}
                  >
                    {accounts.map((a, i) => (
                      <option key={a._id} value={a._id}>
                        {privacy
                          ? "Account " + (i + 1)
                          : "•••• " + a._id.slice(-4)}
                      </option>
                    ))}
                  </select>
                )}
                <div className="row">
                  <code>{privacy ? "••••••••" : account._id}</code>
                  {!privacy && (
                    <button aria-label="Copy account ID" onClick={copy}>
                      <Copy />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <small>No accounts opened this session.</small>
            )}
          </section>
          <div className="actions">
            {pages.slice(1, 4).map(([path, label, Icon]) => (
              <Link key={path} className="shortcut" to={"/" + path}>
                <Icon />
                {label}
              </Link>
            ))}
          </div>
          <section className="panel recent">
            <div className="row">
              <h3>Recent activity</h3>
              <Link aria-label="View accounts" to="/accounts">
                <ChevronRight />
              </Link>
            </div>
            {accounts.slice(0, 2).map((a) => (
              <div key={a._id} className="event">
                <CircleCheck />
                {a.currency} account opened{" "}
                {privacy ? "" : " · " + a._id.slice(-4)}
              </div>
            ))}
            <div className="event">
              <CircleCheck />
              Signed in
            </div>
            <p>
              Only this session is shown. Transaction history and cash flow
              totals are unavailable.
            </p>
          </section>
        </div>
        <div className="min-w-0">
          {["SIP", "EMI"].map((m) => (
            <div key={m} hidden={mode !== m}>
              <Planner sip={m === "SIP"} switchMode={switchMode} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
export function Accounts({ home = false }) {
  const { accounts, user } = useSession();
  const privacy = useOutletContext();
  if (home) return <Dashboard accounts={accounts} user={user} />;
  return (
    <>
      <h2>Accounts</h2>
      <section className="overview">
        <div>
          <Wallet />
          <h3 className="mt-6">Account overview</h3>
          <p>Balance unavailable</p>
        </div>
        <Create />
      </section>
      <h3>Opened this session</h3>
      <p>
        Only accounts created since this sign-in appear here. The full account
        list is unavailable.
      </p>
      {accounts.map((a) => (
        <section key={a._id} className="panel mt-4">
          <strong>
            {a.currency} account · {a.status}
          </strong>
          <p>Account ID · {privacy ? "••••••••" : a._id}</p>
          <p>Opened {new Date(a.createdAt).toLocaleString("en-IN")}</p>
        </section>
      ))}
    </>
  );
}
export function Profile() {
  const privacy = useOutletContext();
  const { name, email, userId } = useSession((s) => s.user);
  return (
    <section className="panel">
      <h2>Profile</h2>
      {Object.entries({ Name: name, Email: email, "User ID": userId }).map(
        ([key, value]) => (
          <div className="mt-5" key={key}>
            <p>{key}</p>
            {privacy ? "••••••" : value}
          </div>
        ),
      )}
    </section>
  );
}
export function Preferences() {
  const { mode, setMode } = useTheme();
  return (
    <section className="panel">
      <h2>Appearance</h2>
      <p>Choose a theme for this device.</p>
      <div className="flex flex-wrap gap-3 mt-5">
        {["system", "light", "dark"].map((m) => (
          <button
            key={m}
            aria-pressed={m === mode}
            className={"btn capitalize " + (mode === m ? "" : "secondary")}
            onClick={() => setMode(m)}
          >
            {m}
          </button>
        ))}
      </div>
    </section>
  );
}

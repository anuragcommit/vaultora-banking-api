import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Wallet,
  Eye,
  ShieldCheck,
  Monitor,
  ArrowLeftRight,
  Globe,
  LifeBuoy,
  ShieldAlert,
} from "lucide-react";
import { PasswordAction } from "./Identity";
import { ClosureManager } from "./Banking";
import { useDisplay, useSession } from "./store";
const sections = [
  [
    "Account preferences",
    Wallet,
    "Choose how accounts appear on this browser.",
  ],
  ["Privacy", Eye, "Control what is visible on your screen."],
  ["Security", ShieldCheck, "Manage password protection for your account."],
  [
    "Login & devices",
    Monitor,
    "Review your current browser session.",
  ],
  [
    "Payments",
    ArrowLeftRight,
    "Choose a recipient or review your transfers.",
  ],
  [
    "Language & region",
    Globe,
    "Consistent Indian regional formatting across all views.",
  ],
  ["Help & support", LifeBuoy, "Frequently asked questions"],
  [
    "Account closure",
    ShieldAlert,
    "Submit or cancel a closure request for an individual bank account.",
  ],
];
export default function Preferences() {
  const initialSection = useLocation().state?.section === "closure" ? 7 : 2;
  const [index, show] = useState(initialSection);
  const [name, , description] = sections[index];
  const prefs = useDisplay();
  const { accounts, select, user } = useSession();
  const privacy = prefs.privacy;
  function choice(label, key, values) {
    return (
      <label className="preference compact-pref-row">
        <span>{label}</span>
        <select
          className="compact-select"
          value={prefs[key]}
          onChange={(e) => {
            prefs.choose(key, e.target.value);
            if (key === "preferred") select("");
          }}
        >
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  function toggle(label, descriptionText, key) {
    const checked = prefs[key];
    const toggleValue = () =>
      key === "privacy"
        ? prefs.setPrivacy(!checked)
        : prefs.choose(key, !checked);
    return (
      <div className="pref-switch-row">
        <div className="pref-switch-copy">
          <span className="pref-switch-title" id={"pref-" + key}>
            {label}
          </span>
          {descriptionText && (
            <small className="pref-switch-desc" id={"pref-" + key + "-desc"}>
              {descriptionText}
            </small>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-labelledby={"pref-" + key}
          aria-describedby={descriptionText ? "pref-" + key + "-desc" : undefined}
          className="pref-switch"
          onClick={toggleValue}
        >
          <span className="pref-switch-thumb" aria-hidden="true" />
        </button>
      </div>
    );
  }
  const browserHint = (() => {
    const ua = navigator.userAgent || "";
    const browser = /Edg\//.test(ua)
      ? "Microsoft Edge"
      : /Chrome\//.test(ua)
        ? "Google Chrome"
        : /Firefox\//.test(ua)
          ? "Mozilla Firefox"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Current browser";
    const os = /Windows/.test(ua)
      ? "Windows"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Android/.test(ua)
          ? "Android"
          : /iPhone|iPad/.test(ua)
            ? "iOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "this device";
    return browser + " on " + os;
  })();
  return (
    <section className="settings preferences">
      <h2>Settings</h2>
      <div className="pref-grid">
        <div className="panel pref-menu" role="navigation" aria-label="Settings sections">
          {sections.map(([label, Icon], i) => (
            <button
              key={label}
              aria-pressed={i === index}
              onClick={() => show(i)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="panel profile-links pref-body" key={name}>
          <h3>{name}</h3>
          <p>{description}</p>
          {index === 0 && (
            <>
              {choice(
                "Default account",
                "preferred",
                Array.from(
                  new Set([
                    "Primary",
                    ...accounts.map((a) => a.accountType),
                    prefs.preferred,
                  ]),
                ),
              )}
              {choice("Preferred display", "display", ["Nickname", "Type"])}
              {toggle(
                "Hide balances by default",
                "Keep account balances hidden when you open your dashboard.",
                "hideBalances",
              )}
              <p className="muted-note text-xs mt-3">
                Defaults apply on this browser. Manual selection overrides the
                default for this session.
              </p>
            </>
          )}
          {index === 1 && (
            <div className="pref-switch-list">
              {toggle(
                "Hide account balances",
                "Hide monetary balances from view.",
                "hideBalances",
              )}
              {toggle(
                "Mask account numbers by default",
                "Keep account numbers concealed when account details are opened.",
                "mask",
              )}
              {toggle(
                "Privacy mode",
                "Conceal sensitive personal information for the current session.",
                "privacy",
              )}
            </div>
          )}
          {index === 2 && (
            <div className="stack">
              <PasswordAction />
              <div className="session-note">
                <strong>Session protection</strong>
                <p>
                  Vaultora uses cookie-based authentication and email OTP
                  verification for sensitive actions. Sign out from the sidebar
                  when finished on a shared device.
                </p>
              </div>
            </div>
          )}
          {index === 3 && (
            <div className="stack">
              <div className="device-card">
                <div className="row">
                  <div>
                    <strong>{browserHint}</strong>
                    <p className="muted-note text-xs">
                      Signed in as {privacy ? "••••" : user?.email || "current user"}
                    </p>
                  </div>
                  <span className="badge primary-status-badge">Current session</span>
                </div>
              </div>
              <p className="muted-note text-xs">
                Other devices, login history and remote sign-out are not yet
                available for this account.
              </p>
            </div>
          )}
          {index === 4 && (
            <div className="stack pref-links">
              <Link className="btn-link" to="/favourites">
                Manage favourites
              </Link>
              <Link className="btn-link" to="/transactions">
                Transaction history
              </Link>
            </div>
          )}
          {index === 5 && (
            <dl className="region-summary">
              <div>
                <dt>Language</dt>
                <dd>English (India)</dd>
              </div>
              <div>
                <dt>Currency</dt>
                <dd>Indian Rupee (INR · ₹)</dd>
              </div>
              <div>
                <dt>Date format</dt>
                <dd>Indian standard (DD MMM YYYY)</dd>
              </div>
              <div>
                <dt>Time zone</dt>
                <dd>India Standard Time (IST)</dd>
              </div>
            </dl>
          )}
          {index === 6 && (
            <>
              <a
                className="text-link mb-2"
                href="https://github.com/anuragcommit"
                target="_blank"
                rel="noreferrer"
              >
                Report an issue via the creator’s GitHub profile
              </a>
              <details>
                <summary>How do I open an account?</summary>Choose New account
                on Accounts, review the details and enter your email code.
              </details>
              <details>
                <summary>What does cash flow show?</summary>Lifetime totals
                cover the full account. The chart uses up to 30 recent entries.
                Open Activity for older transfers.
              </details>
              <details>
                <summary>How do I change my password?</summary>Choose Security,
                then Change password.
              </details>
            </>
          )}
          {index === 7 && <ClosureManager />}
        </div>
      </div>
    </section>
  );
}

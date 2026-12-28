import { useState } from "react";
import {
  Wallet,
  Bell,
  Eye,
  Monitor,
  ArrowLeftRight,
  Files,
  Globe,
  LifeBuoy,
  UserCog,
} from "lucide-react";
import { PasswordAction } from "./Identity";
import { useDisplay, useSession } from "./store";
const sections = [
  [
    "Account preferences",
    Wallet,
    "Choose how accounts appear on this browser.",
    [],
  ],
  [
    "Notifications",
    Bell,
    "Delivery preferences require server support.",
    [
      "Credit alerts",
      "Debit alerts",
      "Login alerts",
      "Account activity emails",
      "Email preferences",
    ],
  ],
  ["Privacy", Eye, "Protect details when someone can see your screen.", []],
  [
    "Login & devices",
    Monitor,
    "Manage your sign-in and password.",
    [
      "Active sessions",
      "Manage devices",
      "Sign out other devices",
      "Last login",
    ],
  ],
  [
    "Transaction preferences",
    ArrowLeftRight,
    "Manage payment controls and recipients.",
    [
      "Daily transfer limit",
      "Per-transaction limit",
      "Saved beneficiaries",
      "Transfer confirmations",
    ],
  ],
  [
    "Statements & reports",
    Files,
    "Reports require complete account history.",
    [
      "Account statements (PDF)",
      "Monthly summaries",
      "Transaction export (CSV)",
    ],
  ],
  [
    "Language & region",
    Globe,
    "English · Indian date and number formats · IST for cash flow.",
    ["Additional languages", "Number formatting"],
  ],
  ["Help & support", LifeBuoy, "Frequently asked questions", []],
  [
    "Account management",
    UserCog,
    "Account changes require identity checks and confirmation.",
    ["Deactivate profile", "Close account"],
  ],
];
export default function Preferences() {
  const [index, show] = useState(3);
  const [name, , description, missing] = sections[index];
  const prefs = useDisplay();
  const { accounts, select } = useSession();
  function choice(label, key, values) {
    return (
      <label className="preference">
        {label}
        <select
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
  function toggle(label, key) {
    return (
      <label className="preference">
        {label}
        <input
          type="checkbox"
          checked={prefs[key]}
          onChange={(e) =>
            key === "privacy"
              ? prefs.setPrivacy(e.target.checked)
              : prefs.choose(key, e.target.checked)
          }
        />
      </label>
    );
  }
  return (
    <section className="settings preferences">
      <h2>Settings</h2>
      <div className="pref-grid">
        <div className="panel pref-menu">
          {sections.map(([label, Icon], i) => (
            <button
              key={label}
              aria-pressed={i === index}
              onClick={() => show(i)}
            >
              <Icon size={18} />
              {label}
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
              {toggle("Hide balances by default", "hideBalances")}
              <p>
                Defaults apply on this browser. Manual selection overrides the
                default for this session.
              </p>
            </>
          )}
          {index === 2 && (
            <>
              {toggle("Hide account balances", "hideBalances")}
              {toggle("Mask account numbers by default", "mask")}
              {toggle("Privacy mode", "privacy")}
              <p>
                Privacy mode conceals personal information for this session.
                Number masking applies when account details reopen.
              </p>
            </>
          )}
          {index === 3 && <PasswordAction />}
          {index === 6 &&
            choice("Date format", "dateStyle", ["long", "medium", "short"])}
          {index === 7 && (
            <a
              className="text-link"
              href="https://github.com/anuragcommit"
              target="_blank"
              rel="noreferrer"
            >
              Report an issue via the creator’s GitHub profile
            </a>
          )}
          {index === 7 && (
            <>
              <details>
                <summary>How do I open an account?</summary>Choose New account
                on Accounts, review the details and enter your email code.
              </details>
              <details>
                <summary>Why is cash flow incomplete?</summary>Only completed
                transfers recorded in the current session appear. Refreshing
                clears session receipts.
              </details>
              <details>
                <summary>How do I change my password?</summary>Choose Login
                &amp; devices, then Change password.
              </details>
            </>
          )}
          {!!missing.length && (
            <div className="mt-4">
              <strong>Unavailable in this version</strong>
              <ul>
                {missing.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

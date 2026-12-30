import { Link, useLocation } from "react-router-dom";
import {
  KeyRound,
  ArrowLeftRight,
  Wallet,
  ShieldCheck,
  Plus,
  ArrowRight,
  MessageSquare,
} from "lucide-react";
import { Social } from "./Landing";

const helpCategories = [
  [
    KeyRound,
    "Account access & verification",
    "One-time email codes expire after five minutes. Always use the latest email code if you request a resend. If you forget your password, start recovery from the Sign in screen.",
  ],
  [
    ArrowLeftRight,
    "Transfers & retries",
    "Review the recipient and amount carefully before confirming. If a transfer response is lost or times out, use Retry on that same request so Vaultora reuses the original reference—never start a duplicate transfer before checking your receipt or Activity.",
  ],
  [
    Wallet,
    "Account management",
    "You can hold up to one Savings and one Current account, edit nicknames inline on Account Details, and choose a primary account for Vaultora ID payments. Individual account closure requests are managed in Settings under Account closure.",
  ],
  [
    ShieldCheck,
    "Demo Mode & privacy",
    "Guest Demo Mode runs entirely in browser memory and resets whenever you leave or press Reset demo. When signed in, Privacy settings let you hide balances, mask account numbers by default, or enable session privacy mode.",
  ],
];

const helpFaqs = [
  [
    "Need a new verification code?",
    "Request a fresh code directly from the verification form and enter only the newest six-digit code sent to your registered email. Codes expire after five minutes.",
  ],
  [
    "What should I do if a transfer response goes missing?",
    "Use Retry on the same confirmation dialog so Vaultora checks the original request reference and avoids creating a duplicate payment. Confirm your receipt in Activity before starting a new transfer.",
  ],
  [
    "How do I request account closure?",
    "Open Settings → Account closure, select the account you want to close, and confirm the request. Your balance must be ₹0 with no pending transfers, and another active account must be made primary first if applicable. Closing an account does not delete your Vaultora profile.",
  ],
  [
    "Does Demo Mode affect real or signed-in accounts?",
    "No. Demo Mode uses sample balances and in-memory state only. Nothing in Demo Mode contacts backend transfer endpoints or modifies an authenticated account.",
  ],
  [
    "Is Vaultora a real bank?",
    "No. Vaultora is an educational banking simulation using simulated funds only. It cannot accept deposits, hold money, or process real payments.",
  ],
];

const pages = {
  contact: [
    "Contact",
    "Reach Anurag Singh, the creator of Vaultora, through these public profiles. For an issue report, describe the screen, browser and steps. Leave out personal details, passwords and codes.",
  ],
  security: [
    "Security",
    "Vaultora uses email verification, protected passwords and cookie sessions. Review the recipient and amount before confirming. Sign out after using a shared device.",
    "Use a unique password. Never post verification codes or account details in an issue report.",
  ],
  privacy: [
    "Privacy",
    "Vaultora processes profile details, email verification, account records and simulated transfers. A session cookie supports sign-in. This browser stores display preferences and a session restoration hint.",
    "Guest demo records stay in page memory. Leaving the demo clears them. Retention periods, deletion procedures and contact policies need owner confirmation.",
  ],
  terms: [
    "Terms",
    "Use Vaultora to practise with simulated funds only. It provides no deposit, payment or investment services. Projections are examples and exclude costs unless specified.",
    "Use your own email. Keep credentials private and avoid entering real banking information. Usage conditions and dispute procedures await owner approval.",
  ],
};

function HelpCentre() {
  return (
    <main className="wrap help-center">
      <header className="help-head">
        <span className="kicker">Help Centre</span>
        <h1>How can we help?</h1>
        <p>
          Practical guidance on verification, transfers, account management and
          Vaultora’s interactive Demo Mode.
        </p>
      </header>
      <section aria-label="Help topics" className="help-grid">
        {helpCategories.map(([Icon, heading, text]) => (
          <article key={heading} className="help-card">
            <span className="help-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <h2>{heading}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>
      <section aria-labelledby="help-faq-title" className="help-faq-section">
        <div className="help-faq-head">
          <h2 id="help-faq-title">Frequently asked questions</h2>
          <Link className="help-inline-link" to="/#faq">
            View homepage FAQs <ArrowRight size={15} />
          </Link>
        </div>
        <div className="help-accordion">
          {helpFaqs.map(([q, a]) => (
            <details key={q}>
              <summary>
                <span>{q}</span>
                <Plus size={18} aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="help-contact-card" aria-label="Contact the creator">
        <div className="help-contact-copy">
          <span className="help-icon" aria-hidden="true">
            <MessageSquare size={18} />
          </span>
          <div>
            <h2>Need to report an issue?</h2>
            <p>
              Reach Vaultora’s creator through public GitHub or LinkedIn
              profiles. Leave out passwords, verification codes and account
              numbers when describing an issue.
            </p>
          </div>
        </div>
        <Link className="btn help-contact-btn" to="/contact">
          Contact the creator <ArrowRight size={16} />
        </Link>
      </section>
    </main>
  );
}

export default function Info() {
  const key = useLocation().pathname.split("/")[1];
  if (key === "help") return <HelpCentre />;
  const [title, ...body] = pages[key];
  return (
    <main className="wrap prose">
      <h1>{title}</h1>
      {["privacy", "terms"].includes(key) && (
        <strong>Draft · Owner review required before publication</strong>
      )}
      {body.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {key === "contact" ? (
        <Social />
      ) : (
        <Link className="text-link" to="/contact">
          Contact the creator
        </Link>
      )}
    </main>
  );
}

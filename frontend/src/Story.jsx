import VaultoraLogo from "./Art";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  EyeOff,
  Check,
  Plus,
  ShieldCheck,
  KeyRound,
  LockKeyhole,
  Repeat2,
  BookOpen,
  PiggyBank,
  BriefcaseBusiness,
  ArrowDownLeft,
  TrendingUp,
  Umbrella,
} from "lucide-react";
import Planners from "./Planner";
import { useAnchor } from "./Landing";
import { money, project } from "./Projection";

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = root.querySelectorAll("[data-reveal]");
    if (reduced || typeof IntersectionObserver === "undefined") {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    root.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.04, rootMargin: "0px 0px -10px 0px" },
    );
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return ref;
}

const accountOptions = [
  {
    key: "savings",
    label: "Savings",
    title: "Savings Account",
    code: "VLT1 •••• •••• 0412",
    subtitle: "Personal goals · Salary · Reserves",
    description:
      "Give personal savings, salary or an emergency fund a dedicated place in INR.",
    features: [
      "Separate personal savings, education or medical funds",
      "Lifetime credits, debits and IST cash flow",
      "Set as primary for Vaultora ID payments",
    ],
    limit: "One Savings account · ₹0 opening balance",
  },
  {
    key: "current",
    label: "Current",
    title: "Current Account",
    code: "VLT2 •••• •••• 9370",
    subtitle: "Business · Daily expenses",
    description:
      "Keep business activity and frequent everyday expenses separate from your savings.",
    features: [
      "Organise recurring expenses away from savings",
      "Edit account nickname from Account Details",
      "Full paginated ledger and printable receipts",
    ],
    limit: "One Current account · ₹0 opening balance",
  },
];

function AccountExplorer() {
  const [selected, setSelected] = useState(0);
  const current = accountOptions[selected];
  return (
    <section
      id="types"
      className="wrap editorial story-section explorer-section"
      data-reveal=""
    >
      <div className="explorer-grid">
        <div className="explorer-copy">
          <span className="kicker">Accounts</span>
          <h2>Two accounts. Different purposes.</h2>
          <p className="explorer-lead">
            Choose an account that fits the way you manage your money.
          </p>
          <div
            className="options explorer-toggle"
            role="group"
            aria-label="Compare account types"
          >
            {accountOptions.map((item, i) => (
              <button
                type="button"
                key={item.key}
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="explorer-tagline">{current.description}</p>
          <ul className="explorer-features">
            {current.features.map((point) => (
              <li key={point}>
                <Check size={15} aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
          <div className="explorer-actions">
            <Link className="btn" to="/register">
              Open account <ArrowRight size={16} />
            </Link>
            <Link className="btn secondary" to="/demo">
              Try the demo
            </Link>
          </div>
          <small className="explorer-note">{current.limit}</small>
        </div>
        <div className="card-scene">
          <div
            className={
              selected ? "sample-card current vaultora-card" : "sample-card vaultora-card"
            }
            key={current.key}
          >
            <div className="card-sheen" aria-hidden="true" />
            <div className="row card-top">
              <b>Vaultora</b>
              <VaultoraLogo size={38} />
            </div>
            <div className="card-mid">
              <small>Illustrative account · INR</small>
              <h3>{current.label}</h3>
              <span className="card-sub">{current.subtitle}</span>
            </div>
            <div className="row card-bottom">
              <code>{current.code}</code>
              <small>Simulated</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const safeguards = [
  [
    KeyRound,
    "Email Verification",
    "One-time six-digit codes sent to your email help confirm ownership during sign-up and account opening.",
    "otp",
  ],
  [
    LockKeyhole,
    "Password Protection",
    "Passwords are stored as one-way hashes rather than plain text so they cannot be read directly.",
    "password",
  ],
  [
    ShieldCheck,
    "Secure Sign-In",
    "Cookie-based sessions expire automatically after a set period. Always sign out on shared devices.",
    "session",
  ],
  [
    Repeat2,
    "Duplicate Payment Protection",
    "Retrying a transfer after a network interruption reuses the same request reference to help prevent duplicate debits.",
    "idempotency",
  ],
  [
    BookOpen,
    "Transaction Reliability",
    "Each transfer records matching debit and credit entries together so balances stay consistent if an update fails.",
    "ledger",
  ],
  [
    EyeOff,
    "Privacy Controls",
    "Hide balances, mask account numbers by default, or turn on session privacy mode right from Settings.",
    "privacy",
  ],
];

function SafeguardPreview({ kind }) {
  if (kind === "otp")
    return (
      <div className="sec-demo otp-demo" aria-hidden="true">
        {["4", "8", "2", "•", "•", "•"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
        <small>Expires in 5 min</small>
      </div>
    );
  if (kind === "password")
    return (
      <div className="sec-demo hash-demo" aria-hidden="true">
        <code>••••••••••••</code>
        <ArrowRight size={14} />
        <code className="hashed">One-way hash</code>
      </div>
    );
  if (kind === "session")
    return (
      <div className="sec-demo pill-demo" aria-hidden="true">
        <span className="sec-chip active">Active cookie session</span>
        <span className="sec-chip">Auto-expiry</span>
      </div>
    );
  if (kind === "idempotency")
    return (
      <div className="sec-demo hash-demo" aria-hidden="true">
        <code>Retry #1</code>
        <Check size={14} />
        <code className="hashed">Same request key</code>
      </div>
    );
  if (kind === "ledger")
    return (
      <div className="sec-demo ledger-demo" aria-hidden="true">
        <span className="debit">Debit −₹1,250</span>
        <span className="credit">Credit +₹1,250</span>
      </div>
    );
  return (
    <div className="sec-demo pill-demo" aria-hidden="true">
      <code className="hashed">•••• 7891</code>
      <span className="sec-chip active">Balances hidden</span>
    </div>
  );
}

function Security() {
  const [index, set] = useState(0);
  return (
    <section
      id="privacy"
      className="wrap editorial story-section security-section"
      data-reveal=""
    >
      <div className="security-head">
        <span className="kicker">Security</span>
        <h2>Security at every step.</h2>
        <p>
          How Vaultora’s simulated banking architecture handles verification,
          transfers and everyday privacy.
        </p>
      </div>
      <div className="security-grid">
        {safeguards.map(([Icon, title, body, kind], i) => (
          <button
            type="button"
            key={title}
            className={i === index ? "sec-card is-active" : "sec-card"}
            aria-pressed={i === index}
            onClick={() => set(i)}
          >
            <div className="sec-card-top">
              <span className="sec-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <h3>{title}</h3>
            </div>
            <p>{body}</p>
            <SafeguardPreview kind={kind} />
          </button>
        ))}
      </div>
    </section>
  );
}

const learningItems = [
  {
    id: "credit-debit",
    label: "Credit & Debit",
    icon: ArrowDownLeft,
    heading: "Money coming in. Money going out.",
    body: "Money received in your account is called a credit. Money leaving your account is called a debit.",
    slug: "balances",
  },
  {
    id: "accounts",
    label: "Savings & Current",
    icon: BriefcaseBusiness,
    heading: "Which account fits your needs?",
    body: "In everyday banking, Savings accounts help hold personal goals and reserves, while Current accounts separate frequent business or household payments. Vaultora lets you practise with one simulated account of each type.",
    slug: "balances",
  },
  {
    id: "compound",
    label: "Compound Interest",
    icon: TrendingUp,
    heading: "How your savings can grow.",
    body: "Interest earned in earlier months can earn additional interest in later months, helping steady monthly deposits grow faster over longer timelines.",
    slug: "growth",
  },
  {
    id: "emergency",
    label: "Emergency Funds",
    icon: Umbrella,
    heading: "Be ready for unexpected expenses.",
    body: "Setting aside a few months of essential expenses keeps sudden repairs or medical bills from interrupting your everyday budget.",
    slug: "budget",
  },
  {
    id: "safety",
    label: "Safe Digital Banking",
    icon: ShieldCheck,
    heading: "Protect your money and information.",
    body: "Simple everyday habits prevent most account issues when banking online.",
    slug: "codes",
  },
];

function LearningInteractive({ id }) {
  const [cdStep, setCdStep] = useState(0);
  const [years, setYears] = useState(10);
  const [monthly, setMonthly] = useState(15000);
  const [monthsCover, setMonthsCover] = useState(3);
  if (id === "credit-debit") {
    const balance = cdStep === 0 ? 10000 : cdStep === 1 ? 12000 : 11500;
    return (
      <div className="learn-widget">
        <div className="learn-balance-line">
          <span>Account balance</span>
          <strong className="tabular-nums">{money(balance)}</strong>
        </div>
        <div className="learn-step-pills" role="group" aria-label="Try credit and debit">
          <button type="button" aria-pressed={cdStep === 0} onClick={() => setCdStep(0)}>
            Start: ₹10,000
          </button>
          <button type="button" aria-pressed={cdStep === 1} onClick={() => setCdStep(1)}>
            + Receive ₹2,000
          </button>
          <button type="button" aria-pressed={cdStep === 2} onClick={() => setCdStep(2)}>
            − Send ₹500
          </button>
        </div>
        <small>
          {cdStep === 0
            ? "Starting balance before any new movement."
            : cdStep === 1
              ? "Credit (+₹2,000): money came in, so your balance rose to ₹12,000."
              : "Debit (−₹500): money went out, leaving ₹11,500."}
        </small>
      </div>
    );
  }
  if (id === "accounts") {
    return (
      <div className="learn-widget two-col">
        <div className="learn-pair">
          <PiggyBank size={16} aria-hidden="true" />
          <strong>Savings</strong>
          <small>Salary, education fund or rainy-day reserve.</small>
        </div>
        <div className="learn-pair">
          <BriefcaseBusiness size={16} aria-hidden="true" />
          <strong>Current</strong>
          <small>Shop bills, vendor payouts or daily expenses.</small>
        </div>
      </div>
    );
  }
  if (id === "compound") {
    const { invested, total, difference } = project(2000, 10, years * 12, true);
    return (
      <div className="learn-widget">
        <div className="learn-balance-line">
          <span>₹2,000/month at 10% (illustrative)</span>
          <div className="learn-step-pills">
            {[5, 10, 15].map((y) => (
              <button type="button" key={y} aria-pressed={years === y} onClick={() => setYears(y)}>
                {y}Y
              </button>
            ))}
          </div>
        </div>
        <div className="learn-mini-stats">
          <span>Put in <b>{money(invested)}</b></span>
          <span>Est. growth <b>{money(difference)}</b></span>
          <span>Total <b>{money(total)}</b></span>
        </div>
        <small>Illustrative projection only — returns are not guaranteed.</small>
      </div>
    );
  }
  if (id === "emergency") {
    return (
      <div className="learn-widget">
        <div className="learn-balance-line">
          <span>Monthly essentials: {money(monthly)}</span>
          <strong className="tabular-nums">Target {money(monthly * monthsCover)}</strong>
        </div>
        <input
          type="range"
          min={5000}
          max={60000}
          step={1000}
          value={monthly}
          aria-label="Monthly essential expenses"
          onChange={(e) => setMonthly(e.target.valueAsNumber)}
        />
        <div className="learn-step-pills">
          {[3, 6].map((m) => (
            <button type="button" key={m} aria-pressed={monthsCover === m} onClick={() => setMonthsCover(m)}>
              {m} months
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <ul className="learn-checklist">
      {[
        "Never share passwords or one-time verification codes (OTPs).",
        "Always check recipient name and account details before confirming.",
        "Review your transaction history regularly.",
        "Use trusted devices and sign out on shared computers.",
        "Report any unfamiliar account activity promptly.",
      ].map((tip) => (
        <li key={tip}>
          <Check size={14} aria-hidden="true" />
          <span>{tip}</span>
        </li>
      ))}
    </ul>
  );
}

function LearningSection() {
  const [active, setActive] = useState(0);
  const topic = learningItems[active];
  const Icon = topic.icon;
  return (
    <section
      id="learn"
      className="wrap editorial story-section learn-section"
      data-reveal=""
    >
      <div className="learn-head">
        <div>
          <span className="kicker">Financial learning</span>
          <h2>Money made simple.</h2>
          <p>Understand everyday banking through simple, real-life examples.</p>
        </div>
        <Link className="text-link learn-all-link" to="/learn">
          All lessons <ArrowRight size={16} />
        </Link>
      </div>
      <div className="learn-tabs" role="tablist" aria-label="Choose learning topic">
        {learningItems.map((item, i) => (
          <button
            type="button"
            key={item.id}
            role="tab"
            aria-selected={active === i}
            className={active === i ? "learn-tab is-active" : "learn-tab"}
            onClick={() => setActive(i)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <article className="learn-panel" key={topic.id}>
        <div className="learn-panel-copy">
          <div className="learn-panel-title">
            <span className="sec-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <h3>{topic.heading}</h3>
          </div>
          <p>{topic.body}</p>
          <Link className="text-link learn-read-link" to={"/learn/" + topic.slug}>
            Read full lesson <ArrowRight size={15} />
          </Link>
        </div>
        <LearningInteractive id={topic.id} />
      </article>
    </section>
  );
}

const questions = [
  [
    "Is Vaultora a real bank?",
    "No. Vaultora is a learning environment and cannot hold deposits.",
  ],
  [
    "What happens if a transfer is retried?",
    "Retry reuses the original request reference so a completed payment can be recognised. Check the receipt before starting another transfer.",
  ],
  [
    "How is my information protected?",
    "Email codes verify access, passwords are stored as hashes and a session cookie keeps you signed in. Keep your codes private and sign out on shared devices.",
  ],
  [
    "How do I open an account?",
    "Register, choose Savings or Current, give the account a nickname and confirm your email code. Your starting balance is ₹0.",
  ],
  [
    "How are calculator projections calculated?",
    "SIP assumes deposits at the beginning of each month with monthly compounding. EMI estimates fixed monthly payments on a declining loan balance. Neither model includes fees.",
  ],
];

export default function Story() {
  useAnchor();
  const revealRef = useReveal();
  return (
    <div ref={revealRef} className="story-sections">
      <AccountExplorer />
      <section id="planning" className="planning story-section" data-reveal="">
        <div className="wrap planning-layout">
          <div className="planning-intro">
            <span className="kicker">Calculators</span>
            <h2>Plan before you commit.</h2>
            <p>
              Compare monthly SIP growth or loan EMI repayments using compact
              controls. Illustrative only — returns are not guaranteed.
            </p>
            <Link className="text-link" to="/tools">
              Explore all calculators <ArrowRight size={16} />
            </Link>
          </div>
          <Planners />
        </div>
      </section>
      <Security />
      <LearningSection />
      <section
        id="faq"
        className="wrap editorial split-story faq story-section"
        data-reveal=""
      >
        <div>
          <span className="kicker">FAQ</span>
          <h2>Before you begin</h2>
        </div>
        <div className="faq-list">
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary className="row">
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="closing story-section" data-reveal="">
        <h2>Discover a smarter way to understand money.</h2>
        <div className="closing-actions">
          <Link className="btn hero-cta-primary" to="/register">
            Open account <ArrowRight />
          </Link>
          <Link className="btn secondary hero-cta-secondary" to="/demo">
            Try the demo <ArrowUpRight />
          </Link>
        </div>
      </section>
    </div>
  );
}

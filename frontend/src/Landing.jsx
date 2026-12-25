import { Link } from "react-router-dom";
import {
  ArrowRight,
  Wallet,
  ShieldCheck,
  ChartSpline,
  MailCheck,
  KeyRound,
  EyeOff,
  Bell,
  Plus,
} from "lucide-react";
import { Brand, Toggle, Notice } from "./ui";
import { useSession } from "./store";
import { Projection, project, money } from "./Projection";
import { useState } from "react";

function Preview() {
  const [months, setMonths] = useState(60);
  const [amount, setAmount] = useState(5000);
  return (
    <section className="preview" aria-label="Interactive SIP preview">
      <div className="row">
        <span className="flex items-center gap-2">
          <ChartSpline /> SIP preview
        </span>
        <small>Illustration · 12% p.a.</small>
      </div>
      <Projection {...{ months, setMonths, amount }} rate={12} sip />
      <label className="row" htmlFor="monthly">
        Monthly investment <b>₹{amount.toLocaleString("en-IN")}</b>
      </label>
      <input
        id="monthly"
        type="range"
        min="500"
        max="50000"
        step="500"
        value={amount}
        onChange={(e) => setAmount(e.target.valueAsNumber)}
      />
      <small>Monthly compounding. Returns are not guaranteed.</small>
    </section>
  );
}

function LoanPreview() {
  const [years, setYears] = useState(3);
  const [amount, setAmount] = useState(300000);
  const { emi, total, difference } = project(amount, 9, years * 12, false);
  return (
    <div className="panel loan-example">
      <label className="row" htmlFor="loan">
        Loan amount <b>{money(amount)}</b>
      </label>
      <input
        id="loan"
        type="range"
        min="50000"
        max="2000000"
        step="10000"
        value={amount}
        onChange={(e) => setAmount(e.target.valueAsNumber)}
      />
      <div className="row">
        Repayment term
        <div className="periods">
          {[2, 3, 5, 7].map((y) => (
            <button
              key={y}
              aria-pressed={years === y}
              onClick={() => setYears(y)}
            >
              {y}Y
            </button>
          ))}
        </div>
      </div>
      <div className="loan-result">
        <p>Estimated monthly EMI</p>
        <output>{money(emi)}</output>
        <div className="split">
          <span style={{ width: (amount / total) * 100 + "%" }} />
        </div>
        <div className="row">
          <span>
            Principal <b>{money(amount)}</b>
          </span>
          <span>
            Interest <b>{money(difference)}</b>
          </span>
        </div>
      </div>
      <p className="text-sm">Fixed annual rate of 9%. Excludes fees.</p>
    </div>
  );
}

const questions = [
  [
    "Can I use real money here?",
    "Vaultura is an educational banking simulation. You can explore account creation and financial planning without moving real funds.",
  ],
  [
    "What if my verification code hasn’t arrived?",
    "Check the email address and your spam folder. After 60 seconds, choose Resend code and use the newest email. Each code lasts five minutes.",
  ],
  [
    "What’s the difference between SIP and EMI?",
    "A systematic investment plan (SIP) models regular investments. An equated monthly instalment (EMI) is a loan payment that includes principal and interest.",
  ],
  [
    "How is the investment preview calculated?",
    "The preview assumes a deposit at the start of every month and a 12% annual rate compounded monthly. Actual returns can vary. You can change the rate in the dashboard calculator.",
  ],
  [
    "Where can I find my account ID?",
    "After opening an account, use the copy button on your dashboard. Only accounts opened during the current session are listed, so save the ID before refreshing.",
  ],
];

function Explore() {
  return (
    <div className="explore">
      <section id="start">
        <p className="eyebrow">
          <span />
          Getting started
        </p>
        <h2>From sign-up to your first account</h2>
        <ol className="steps">
          {[
            [
              MailCheck,
              "Verify your email",
              "Enter your details and request a six-digit code. Use it within five minutes to finish registration.",
            ],
            [
              KeyRound,
              "Sign in to Vaultura",
              "Use your email and password to reach your dashboard. Check your inbox for a sign-in alert.",
            ],
            [
              Wallet,
              "Open an INR account",
              "Choose New account and confirm. You can copy the account ID or switch between accounts opened in this session.",
            ],
          ].map(([Icon, title, text], i) => (
            <li key={title}>
              <div className="row">
                <i>
                  <Icon />
                </i>
                <b>0{i + 1}</b>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="story" id="planning">
        <div>
          <p className="eyebrow">
            <span />
            Loan planning
          </p>
          <h2>What fits your monthly budget?</h2>
          <p>
            Try the same loan over two years and then five. A longer term lowers
            the monthly payment, but increases the interest you pay overall.
          </p>
          <p>
            Adjust the amount here, or sign in to explore different rates and
            repayment periods.
          </p>
          <Link className="accent" to="/login">
            Explore the calculators <ArrowRight />
          </Link>
        </div>
        <LoanPreview />
      </section>
      <section className="story safeguards" id="privacy">
        <div>
          <p className="eyebrow">
            <span />
            Privacy and access
          </p>
          <h2>Keep your details to yourself.</h2>
          <p>
            Sharing a screen or signing in somewhere new? These tools help you
            control what’s visible and spot unfamiliar activity.
          </p>
        </div>
        <div>
          {[
            [
              EyeOff,
              "Privacy mode",
              "Use the eye icon to mask your name and account IDs on the dashboard.",
            ],
            [
              Bell,
              "Sign-in alerts",
              "Review the time, browser and device in your login email.",
            ],
            [
              ShieldCheck,
              "One-time verification",
              "Only enter your code on the registration page. Never share it by email or phone.",
            ],
          ].map(([Icon, title, text]) => (
            <div className="guard" key={title}>
              <Icon />
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="story faq" id="faq">
        <div>
          <p className="eyebrow">
            <span />
            Common questions
          </p>
          <h2>Before you begin</h2>
        </div>
        <div>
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
      <section className="row join">
        <div>
          <h2>Explore Vaultura</h2>
          <p>Practice banking with simulated funds.</p>
        </div>
        <Link className="btn" to="/register">
          Create your profile <ArrowRight />
        </Link>
      </section>
    </div>
  );
}
export function Landing() {
  const user = useSession((s) => s.user);
  return (
    <div className="public landing">
      <header>
        <Brand />
        {!user && (
          <div className="hidden lg:flex gap-7 text-sm font-semibold">
            <a href="#start">Getting started</a>
            <a href="#planning">Calculators</a>
            <a href="#privacy">Privacy</a>
            <a href="#faq">FAQs</a>
          </div>
        )}
        <div className="flex gap-4 items-center">
          <Toggle />
          {!user && (
            <Link className="hidden sm:block font-semibold" to="/login">
              Sign in
            </Link>
          )}
          <Link className="btn" to={user ? "/dashboard" : "/register"}>
            {user ? "Dashboard" : "Get started"} <ArrowRight />
          </Link>
        </div>
      </header>
      <section className="hero">
        <div>
          <p className="eyebrow">
            <span /> Digital banking
          </p>
          <h1>
            Your money.
            <br />
            <em>Your control.</em>
          </h1>
          <p className="lead">
            Open an INR account, explore loan repayments and see how monthly
            investments could grow.
          </p>
          <div className="flex gap-3 mt-8">
            {user ? (
              <Link className="btn" to="/dashboard">
                Open dashboard <ArrowRight />
              </Link>
            ) : (
              <>
                <Link className="btn" to="/register">
                  Create account <ArrowRight />
                </Link>
                <Link className="btn secondary" to="/login">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
        <Preview />
      </section>
      <section className="features">
        {[
          [Wallet, "Easy setup", "Open an INR account in a few steps."],
          [
            ShieldCheck,
            "Email verification",
            "Verify your email with a one-time code.",
          ],
          [ChartSpline, "Plan ahead", "Compare EMI and SIP projections."],
        ].map(([Icon, title, desc]) => (
          <div className="flex gap-4" key={title}>
            <i>
              <Icon />
            </i>
            <div>
              <strong>{title}</strong>
              <p>{desc}</p>
            </div>
          </div>
        ))}
      </section>
      {!user && <Explore />}
      <footer>
        <Notice />
      </footer>
    </div>
  );
}

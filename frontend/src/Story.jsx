import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Check,
  Plus,
  ShieldCheck,
  KeyRound,
  LockKeyhole,
  Repeat2,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import Planners from "./Planner";
import { Developer, useAnchor } from "./Landing";
import { money } from "./Projection";

function Options({ items, value, onChange, label }) {
  return (
    <div className="options" role="group" aria-label={label}>
      {items.map((text, i) => (
        <button
          key={text}
          aria-pressed={value === i}
          onClick={() => onChange(i)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Demo() {
  const [tab, select] = useState(0),
    [hidden, hide] = useState(false);
  const value = (n) => (hidden ? "••••" : money(n));
  return (
    <section id="features" className="wrap editorial split-story">
      <div>
        <span className="kicker">Discover Vaultora</span>
        <h2>
          Take a look
          <br />
          inside.
        </h2>
        <p>
          Switch views to explore the interface. This preview uses illustrative
          data and never touches an account.
        </p>
        <Options
          items={["Overview", "History", "Transfer"]}
          value={tab}
          onChange={select}
          label="Preview section"
        />
      </div>
      <div className="product">
        <div className="row">
          <b className="demo-brand">
            <img width="24" height="22" src="/mark.svg" alt="" />
            Vaultora
          </b>
          <small>Demo data</small>
        </div>
        <div className="demo-body" key={tab}>
          <div className="row">
            <span>
              {
                ["Savings balance", "Transaction history", "Transfer preview"][
                  tab
                ]
              }
            </span>
            <button
              className="icon"
              aria-label={hidden ? "Show demo amounts" : "Hide demo amounts"}
              onClick={() => hide(!hidden)}
            >
              {hidden ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {tab === 0 && (
            <>
              <strong>{value(24800)}</strong>
              <small>INR · •••• 0412 · Primary</small>
            </>
          )}
          {tab === 2 ? (
            <>
              <strong>{value(1250)}</strong>
              <div className="demo-line">
                Savings · 0412 <ArrowRight /> Current · 9370
              </div>
              <a className="text-link" href="#transfer-demo">
                Try a dry run <ArrowRight />
              </a>
            </>
          ) : (
            [
              [false, "Transfer to Current", 1250],
              [true, "Transfer received", 4800],
              [false, "Transfer sent", 750],
            ]
              .slice(0, tab ? 3 : 2)
              .map(([credit, label, n]) => (
                <div key={label} className="demo-line">
                  <i>{credit ? <ArrowDownLeft /> : <ArrowUpRight />}</i>
                  {label}
                  <b>
                    {credit ? "+" : "−"}
                    {value(n)}
                  </b>
                </div>
              ))
          )}
        </div>
      </div>
    </section>
  );
}

function Types() {
  const [type, set] = useState(0);
  return (
    <section className="account-story">
      <div className="wrap split-story">
        <div>
          <span className="kicker">Account types</span>
          <h2>One for each purpose.</h2>
          <Options
            items={["Savings", "Current"]}
            label="Compare account types"
            value={type}
            onChange={set}
          />
          <p>
            {type
              ? "Keep business activity or daily expenses separate from your personal savings."
              : "Give salary, education expenses or an emergency fund a dedicated place."}
          </p>
          <p>
            Open one of each type with a ₹0 starting balance. Both use INR and
            support simulated transfers.
          </p>
          <Link className="btn" to="/register">
            Create account <ArrowRight />
          </Link>
        </div>
        <div className="card-scene">
          <div className={"sample-card " + (type ? "current" : "")} key={type}>
            <div className="row">
              <b>Vaultora</b>
              <img src="/mark.svg" width="40" height="37" alt="" />
            </div>
            <div>
              <small>Illustrative account · INR</small>
              <h3>{type ? "Current" : "Savings"}</h3>
            </div>
            <div className="row">
              <code>VLT• •••• •••• {type ? "9370" : "0412"}</code>
              <small>Demo</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Walkthrough() {
  const [step, set] = useState(0);
  const labels = ["Enter details", "Review", "Confirm", "Receipt"];
  return (
    <section id="transfer-demo" className="wrap editorial split-story">
      <div>
        <span className="kicker">Money transfers</span>
        <h2>Follow the money.</h2>
        <p>
          See how a ₹1,250 transfer moves between two demo accounts. No request
          is sent.
        </p>
        <ol className="steps-demo">
          {labels.map((l, i) => (
            <li key={l} aria-current={i === step ? "step" : undefined}>
              <span>{i < step ? <Check /> : i + 1}</span>
              {l}
            </li>
          ))}
        </ol>
      </div>
      <div className="walk">
        <div className="row">
          <strong>Transfer demo</strong>
          <small>{step + 1} / 4</small>
        </div>
        <div className="rail">
          <span>
            Savings
            <br />
            <b>{money(step === 3 ? 23550 : 24800)}</b>
          </span>
          <div className={step === 3 ? "moved" : ""}>
            <ArrowRight />
          </div>
          <span>
            Current
            <br />
            <b>{money(step === 3 ? 5250 : 4000)}</b>
          </span>
        </div>
        <h3 key={step}>
          {
            [
              "Send ₹1,250 to Current",
              "Check the details",
              "Ready to confirm?",
              "Demo transfer complete",
            ][step]
          }
        </h3>
        <p>
          {
            [
              "Start with an amount and the recipient’s account number.",
              "₹1,250 from Savings ending 0412 to Current ending 9370.",
              "Confirm to see the two example balances change.",
              "₹1,250 debited from Savings and credited to Current.",
            ][step]
          }
        </p>
        <button className="btn" onClick={() => set((step + 1) % 4)}>
          {["Review demo", "Continue", "Confirm demo", "Replay demo"][step]}
          {step === 3 ? <RotateCcw /> : <ArrowRight />}
        </button>
      </div>
    </section>
  );
}

const safeguards = [
  [
    KeyRound,
    "Verify Your Email",
    "A one-time code helps confirm that your email address belongs to you.",
  ],
  [
    LockKeyhole,
    "Protect Your Password",
    "Your password is stored in a protected form so it cannot be directly read.",
  ],
  [
    ShieldCheck,
    "Secure Sign-In",
    "Your login session expires automatically after a set period to help protect your account.",
  ],
  [
    Repeat2,
    "Prevent Double Payments",
    "If you retry a transfer after a connection issue, Vaultora checks whether it has already been processed to help prevent duplicate payments.",
  ],
  [
    BookOpen,
    "Reliable Money Transfers",
    "Vaultora keeps both sides of a transfer connected so money is not deducted without the corresponding credit being recorded.",
  ],
];
function Security() {
  const [index, set] = useState(0);
  const [Icon, title, body] = safeguards[index];
  return (
    <section id="privacy" className="wrap editorial split-story">
      <div>
        <span className="kicker">Security</span>
        <h2>Behind each action.</h2>
        <div className="safety-list">
          {safeguards.map(([, t], i) => (
            <button key={t} aria-pressed={i === index} onClick={() => set(i)}>
              {t}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" className="safe-visual">
        <div key={index}>
          <Icon />
          <h3>{title}</h3>
          <p>{body}</p>
        </div>
      </div>
    </section>
  );
}
const questions = [
  [
    "What is Vaultora?",
    "An educational banking simulation for exploring accounts, transfers and financial planning.",
  ],
  [
    "Does Vaultora use real money?",
    "No. Every account and transfer is simulated. You cannot deposit or withdraw real funds.",
  ],
  [
    "How do simulated accounts work?",
    "Register, choose Savings or Current, give the account a nickname and confirm your email code. Your starting balance is ₹0.",
  ],
  [
    "How do transfers work?",
    "Select an active sender account, enter a Vaultora account number and a whole INR amount, then review and confirm. The server checks available funds before recording a transfer.",
  ],
  [
    "What is email verification?",
    "A one-time code confirms access to your email. It expires in five minutes. Only use the newest code and never share it.",
  ],
  [
    "How are calculator projections calculated?",
    "SIP assumes deposits at the beginning of each month with monthly compounding. EMI estimates fixed monthly payments on a declining loan balance. Neither model includes fees.",
  ],
];
export default function Story() {
  useAnchor();
  return (
    <>
      <Demo />
      <div id="types">
        <Types />
      </div>
      <Walkthrough />
      <section id="planning" className="planning">
        <div className="wrap split-story">
          <div>
            <span className="kicker">Calculators</span>
            <h2>
              Change the numbers.
              <br />
              See the impact.
            </h2>
            <p>
              Adjust your monthly investment or explore a loan repayment plan.
              These are illustrative projections. Investment returns are not
              guaranteed.
            </p>
          </div>
          <Planners />
        </div>
      </section>
      <Security />
      <Developer />
      <section id="faq" className="wrap editorial split-story faq">
        <div>
          <span className="kicker">FAQ</span>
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
      <section className="closing">
        <h2>Try it for yourself.</h2>
        <Link className="btn" to="/register">
          Create account <ArrowRight />
        </Link>
      </section>
    </>
  );
}

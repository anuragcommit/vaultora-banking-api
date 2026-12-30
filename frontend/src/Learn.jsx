import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Search,
  Scale,
  PiggyBank,
  Percent,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  Lightbulb,
  BookOpen,
} from "lucide-react";

const lessons = [
  {
    id: "balances",
    topic: "Banking fundamentals",
    icon: Scale,
    readTime: "2 min read",
    title: "Read both sides of a transfer",
    summary:
      "Moving money between your own accounts changes each balance — not your total wealth.",
    body: [
      "A balance is a snapshot. Activity is a list of changes. Start with a ₹900 balance and send ₹200 to a second account that holds ₹100. The first now holds ₹700 and the second ₹300.",
      "Add the balances before and after. The total stays ₹1,000 because the money moved between your own accounts. Counting the credit as new income would overstate what you earned.",
    ],
    takeaway:
      "Your combined balance stays ₹1,000 — an internal transfer is never new income.",
    tryIt:
      "Open the demo and transfer ₹500 to Current. Compare each account’s cash flow with the combined total.",
    visual: (
      <div className="learn-example-grid" aria-label="Example balance split before and after transfer">
        <div className="learn-ex-box">
          <small>Savings</small>
          <strong>₹900 → ₹700</strong>
          <span className="learn-ex-delta debit">−₹200 sent</span>
        </div>
        <div className="learn-ex-box">
          <small>Current</small>
          <strong>₹100 → ₹300</strong>
          <span className="learn-ex-delta credit">+₹200 received</span>
        </div>
        <div className="learn-ex-box total">
          <small>Total money</small>
          <strong>₹1,000 → ₹1,000</strong>
          <span>No change</span>
        </div>
      </div>
    ),
  },
  {
    id: "budget",
    topic: "Savings and budgeting",
    icon: PiggyBank,
    readTime: "2 min read",
    title: "Give irregular expenses a monthly place",
    summary:
      "Turn predictable yearly or half-yearly costs into calm, manageable monthly savings.",
    body: [
      "A bill can be predictable even if it arrives just once a year. Suppose a course costs ₹6,000 and starts in six months. Dividing the cost by the number of deposits gives ₹1,000 a month, ignoring interest.",
      "If two months pass before you begin, the same goal takes four deposits of ₹1,500. The shorter deadline changes how much room remains for everyday costs.",
    ],
    takeaway:
      "Starting 2 months later raises the needed monthly saving from ₹1,000 to ₹1,500.",
    tryIt:
      "Try Savings Goal with zero growth. Change the duration and watch the monthly amount.",
    visual: (
      <div className="learn-example-grid two" aria-label="Comparing saving over 6 months versus 4 months">
        <div className="learn-ex-box">
          <small>Start now (6 months)</small>
          <strong>₹1,000 / month</strong>
          <span>6 × ₹1,000 = ₹6,000</span>
        </div>
        <div className="learn-ex-box">
          <small>Start later (4 months)</small>
          <strong>₹1,500 / month</strong>
          <span>4 × ₹1,500 = ₹6,000</span>
        </div>
      </div>
    ),
  },
  {
    id: "interest",
    topic: "Loans and interest",
    icon: Percent,
    readTime: "2 min read",
    title: "Why the first instalment feels different",
    summary:
      "Understand why early loan payments go mostly to interest while later ones cut principal faster.",
    body: [
      "An instalment can cover both interest and principal. In a simple monthly model, a ₹10,000 outstanding balance at 1% per month generates ₹100 of interest for the first month.",
      "A ₹1,100 payment leaves ₹9,000 of principal. Next month’s interest is ₹90. More of the same payment can now reduce the principal. Fees and rounding can change a real schedule.",
    ],
    takeaway:
      "As your remaining loan shrinks, each fixed payment reduces more principal than the month before.",
    tryIt:
      "In EMI, hold the amount and rate steady. Compare monthly repayment and total interest across two durations.",
    visual: (
      <div className="learn-example-grid two" aria-label="Month 1 and Month 2 interest versus principal split">
        <div className="learn-ex-box">
          <small>Month 1 · ₹1,100 paid</small>
          <strong>₹100 interest</strong>
          <span>₹1,000 reduces loan → ₹9,000 left</span>
        </div>
        <div className="learn-ex-box">
          <small>Month 2 · ₹1,100 paid</small>
          <strong>₹90 interest</strong>
          <span>₹1,010 reduces loan → ₹7,990 left</span>
        </div>
      </div>
    ),
  },
  {
    id: "growth",
    topic: "Investment fundamentals",
    icon: TrendingUp,
    readTime: "2 min read",
    title: "Separate deposits from growth",
    summary:
      "Always distinguish the money you put in from the returns (or losses) built on top.",
    body: [
      "A monthly deposit of ₹500 adds up to ₹6,000 after twelve payments. A final value of ₹6,150 would include ₹150 of growth. A final value of ₹5,900 would represent a ₹100 loss.",
      "Each deposit has a different amount of time to grow. A model with one fixed annual rate smooths over changes in value. It cannot predict which months will rise or fall.",
    ],
    takeaway:
      "Calculator rates are smooth illustrations — real markets move up and down.",
    tryIt:
      "Set the SIP rate to zero to isolate deposits. Save the baseline and change the rate to compare projections.",
    visual: (
      <div className="learn-example-grid" aria-label="Deposits versus gains or loss example">
        <div className="learn-ex-box">
          <small>Your deposits</small>
          <strong>₹6,000</strong>
          <span>12 × ₹500</span>
        </div>
        <div className="learn-ex-box">
          <small>If worth ₹6,150</small>
          <strong className="credit-txt">+₹150 growth</strong>
          <span>Above deposits</span>
        </div>
        <div className="learn-ex-box">
          <small>If worth ₹5,900</small>
          <strong className="debit-txt">−₹100 loss</strong>
          <span>Below deposits</span>
        </div>
      </div>
    ),
  },
  {
    id: "codes",
    topic: "Financial safety",
    icon: ShieldCheck,
    readTime: "2 min read",
    title: "Treat a code like a single-use key",
    summary:
      "A six-digit OTP authorises an action. Never share it, even if a message sounds urgent.",
    body: [
      "Imagine a message asking for a verification code to cancel a payment. A code can authorise an action. Passing it along gives another person a chance to complete that action.",
      "Read the purpose in the original message. If you did not start the action, leave the code unused. Open the service through a familiar route instead of following an unexpected link.",
    ],
    takeaway:
      "If you did not trigger the code yourself, close the message and ignore it.",
    tryIt:
      "In the demo, review the recipient and amount before confirming. Notice that a demo transfer never asks for personal credentials.",
    visual: (
      <div className="learn-example-grid two" aria-label="Safe OTP habits">
        <div className="learn-ex-box">
          <small>What an OTP means</small>
          <strong>“Yes, I approve this.”</strong>
          <span>It unlocks one specific action</span>
        </div>
        <div className="learn-ex-box">
          <small>Best habit</small>
          <strong>Read the message first</strong>
          <span>Never read codes out loud or forward them</span>
        </div>
      </div>
    ),
  },
  {
    id: "retries",
    topic: "Behind banking",
    icon: RefreshCw,
    readTime: "2 min read",
    title: "What happens when a response disappears?",
    summary:
      "How a numbered request key lets you retry a dropped payment without paying twice.",
    body: [
      "A transfer can finish before the success message reaches your screen. If the connection drops at that moment, the missing receipt tells you very little about the outcome.",
      "Think of a numbered order slip. Asking about slip 42 is different from placing order 43. A retry carries the original request key so the service can recognise work it has already processed.",
    ],
    takeaway:
      "Retry checks the original slip #42 — starting over creates a brand-new payment #43.",
    tryIt:
      "Try a demo transfer and find its reference in activity. Or visit the Engineering Playground to watch a retry live.",
    visual: (
      <div className="learn-example-grid two" aria-label="Order slip analogy for idempotent retry">
        <div className="learn-ex-box">
          <small>Safe retry</small>
          <strong>“Status of slip #42?”</strong>
          <span className="learn-ex-delta credit">Charged once</span>
        </div>
        <div className="learn-ex-box">
          <small>Starting over</small>
          <strong>“New order slip #43”</strong>
          <span className="learn-ex-delta debit">Risk of paying twice</span>
        </div>
      </div>
    ),
  },
];

const topics = ["All", ...lessons.map((l) => l.topic)];

export default function Learn() {
  const { slug } = useParams();
  const [term, setTerm] = useState("");
  const [group, setGroup] = useState("All");

  const article = lessons.find((a) => a.id === slug);
  const filtered = lessons.filter((a) => {
    const matchesTopic = group === "All" || a.topic === group;
    const q = term.trim().toLowerCase();
    const matchesText =
      !q ||
      [a.topic, a.title, a.summary, ...a.body].join(" ").toLowerCase().includes(q);
    return matchesTopic && matchesText;
  });

  if (article) {
    const Icon = article.icon;
    const related = [1, 2].map(
      (offset) => lessons[(lessons.indexOf(article) + offset) % lessons.length],
    );
    return (
      <main className="marketing-main">
        <article className="wrap learn-article">
          <Link className="learn-back-link" to="/learn">
            <ArrowLeft size={16} aria-hidden="true" /> All lessons
          </Link>

          <header className="learn-article-head">
            <div className="learn-meta-row">
              <span className="learn-topic-pill">
                <Icon size={13} aria-hidden="true" />
                {article.topic}
              </span>
              <span className="learn-read-time">{article.readTime}</span>
            </div>
            <h1>{article.title}</h1>
            <p className="learn-article-lead">{article.summary}</p>
          </header>

          {article.visual}

          <div className="learn-article-body">
            {article.body.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          <div className="learn-takeaway">
            <Lightbulb size={18} aria-hidden="true" />
            <div>
              <strong>Key takeaway</strong>
              <p>{article.takeaway}</p>
            </div>
          </div>

          <div className="learn-try-card">
            <div>
              <h2>Try it yourself</h2>
              <p>{article.tryIt}</p>
            </div>
            <div className="learn-try-actions">
              <Link className="btn" to="/tools">
                Explore calculators <ArrowRight size={15} />
              </Link>
              <Link
                className="btn secondary"
                to={article.id === "retries" ? "/demo?tab=playground" : "/demo"}
              >
                {article.id === "retries" ? "Open Playground" : "Try the demo"}
              </Link>
            </div>
          </div>

          <section className="learn-related">
            <h2>Next lessons</h2>
            <div className="learn-grid two">
              {related.map((item) => {
                const RIcon = item.icon;
                return (
                  <Link className="learn-card" key={item.id} to={"/learn/" + item.id}>
                    <div className="learn-card-top">
                      <span className="learn-card-icon" aria-hidden="true">
                        <RIcon size={18} />
                      </span>
                      <span className="learn-read-time">{item.readTime}</span>
                    </div>
                    <small className="learn-card-topic">{item.topic}</small>
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                    <span className="learn-card-cta">
                      Read lesson <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        </article>
      </main>
    );
  }

  return (
    <main className="marketing-main">
      <div className="wrap learn-hub">
        <header className="learn-hub-head">
          <div className="learn-hub-title">
            <span className="kicker">Learning centre</span>
            <h1>{slug ? "Lesson not found" : "Understand your money better."}</h1>
            <p>
              Short, plain-English guides covering everyday banking, savings,
              loans, safety and how reliable transfers work.
            </p>
          </div>
          <label className="learn-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search lessons..."
              aria-label="Search lessons"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
        </header>

        <div className="learn-filter-pills" role="group" aria-label="Filter by topic">
          {topics.map((t) => (
            <button
              type="button"
              key={t}
              className={group === t ? "learn-pill is-active" : "learn-pill"}
              aria-pressed={group === t}
              onClick={() => setGroup(t)}
            >
              {t}
            </button>
          ))}
        </div>

        {filtered.length ? (
          <div className="learn-grid">
            {filtered.map((item) => {
              const Icon = item.icon;
              return (
                <Link className="learn-card" key={item.id} to={"/learn/" + item.id}>
                  <div className="learn-card-top">
                    <span className="learn-card-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="learn-read-time">{item.readTime}</span>
                  </div>
                  <small className="learn-card-topic">{item.topic}</small>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <span className="learn-card-cta">
                    Read lesson <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="learn-empty">
            <BookOpen size={22} aria-hidden="true" />
            <strong>No matching lessons</strong>
            <p>Try a different keyword or select “All” topics.</p>
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setTerm("");
                setGroup("All");
              }}
            >
              Show all lessons
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

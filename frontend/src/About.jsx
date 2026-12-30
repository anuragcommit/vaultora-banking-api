import { Link } from "react-router-dom";
import {
  ArrowRight,
  Compass,
  ShieldCheck,
  BookOpen,
  Plus,
  Layers,
  Code2,
} from "lucide-react";
import { Social } from "./Landing";
import portrait from "./assets/green_shirt.webp";

const pillars = [
  {
    icon: BookOpen,
    title: "Understand everyday money",
    desc: "Simple tools and plain-English guides that turn balances, loans and savings goals into clear visuals.",
  },
  {
    icon: ShieldCheck,
    title: "See reliable engineering",
    desc: "Explore how real verification codes, cookie sessions, retry keys and balanced ledgers work together.",
  },
  {
    icon: Compass,
    title: "Learn without risk",
    desc: "Every account and transfer in Vaultora is simulated, so students and visitors can experiment freely.",
  },
];

const flowSteps = [
  ["01", "Web App", "React screens you tap"],
  ["02", "Secure API", "Express checks your request"],
  ["03", "Safety Rules", "Balances, status & retry keys"],
  ["04", "Database Ledger", "Debit & credit saved together"],
];

const skills = ["JavaScript", "Node.js", "Express.js", "MongoDB", "React"];

const explorations = [
  "Longer-term analytics",
  "Savings plans & budgets",
  "More guided lessons",
  "Investment & loan simulations",
  "Interactive exercises",
  "Intelligent financial help",
];

export default function About() {
  return (
    <main className="marketing-main">
      {/* Compact Editorial Hero */}
      <section className="story-hero">
        <div className="wrap story-hero-inner">
          <span className="kicker">Our Story</span>
          <h1>
            Built from curiosity. <em>Driven by purpose.</em>
          </h1>
          <p>
            Every transaction tells a story. Vaultora was created to explore
            what happens behind the screen — and make digital banking easy to
            understand.
          </p>
        </div>
      </section>

      {/* Founder Profile Card */}
      <section className="wrap story-founder-wrap">
        <div className="story-founder-card">
          <div className="story-founder-copy">
            <span className="story-role-pill">
              <Code2 size={13} aria-hidden="true" /> Backend Developer · Creator of Vaultora
            </span>
            <h2>Anurag Singh</h2>
            <p>
              I’ve always been curious about what happens behind the apps we use
              every day. When you send money, how does the system make sure it
              reaches the right account? What happens if your internet drops
              midway? How does it avoid charging you twice?
            </p>
            <p>
              Those questions became the starting point for Vaultora. My work
              focuses on building reliable backend systems with JavaScript,
              Node.js, Express.js and MongoDB.
            </p>
            <p>
              Through Vaultora, I wanted to bring two interests together —
              understanding financial systems deeply and making them simple for
              anyone to explore.
            </p>
            <div className="story-skills" aria-label="Core technologies">
              {skills.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <Social />
          </div>
          <div className="story-portrait-frame">
            <img
              src={portrait}
              alt="Anurag Singh, Creator of Vaultora"
              width="1024"
              height="1536"
            />
          </div>
        </div>
      </section>

      {/* Why I Created Vaultora */}
      <section className="wrap story-block">
        <div className="story-block-head">
          <span className="kicker">Purpose</span>
          <h2>Why I created Vaultora</h2>
          <p>
            Digital banking is part of daily life, yet the systems powering it
            stay invisible to most people.
          </p>
        </div>
        <div className="story-pillars">
          {pillars.map(({ icon: Icon, title, desc }) => (
            <div className="story-pillar" key={title}>
              <span className="story-pillar-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How Vaultora Works */}
      <section className="wrap story-block">
        <div className="story-block-head row-head">
          <div>
            <span className="kicker">Behind the scenes</span>
            <h2>The engineering behind Vaultora</h2>
            <p>Four simple steps turn a click into a safe ledger entry.</p>
          </div>
          <Link className="btn secondary" to="/demo?tab=architecture">
            <Layers size={15} aria-hidden="true" /> Simple architecture tour
          </Link>
        </div>

        <div className="story-flow" aria-label="How a request flows through Vaultora">
          {flowSteps.map(([num, label, hint]) => (
            <div className="story-flow-step" key={num}>
              <span className="story-flow-num">{num}</span>
              <strong>{label}</strong>
              <small>{hint}</small>
            </div>
          ))}
        </div>

        <div className="story-accordion">
          <details>
            <summary>
              <span>Identity and email verification</span>
              <Plus size={18} aria-hidden="true" />
            </summary>
            <p>
              Node.js runs the Express routes. Email codes verify access during
              registration. Sign-in establishes a cookie session that identifies
              subsequent requests.
            </p>
          </details>
          <details>
            <summary>
              <span>Accounts and the ledger</span>
              <Plus size={18} aria-hidden="true" />
            </summary>
            <p>
              MongoDB links accounts to their owners. A transfer records a debit
              and a matching credit. A database transaction keeps the two entries
              together so a partial update rolls back cleanly.
            </p>
          </details>
          <details>
            <summary>
              <span>What if a response is lost?</span>
              <Plus size={18} aria-hidden="true" />
            </summary>
            <p>
              The client keeps the same idempotency key for a retry. The API
              identifies the original transfer even if its first response never
              reached the browser.
            </p>
          </details>
        </div>
      </section>

      {/* Vision & Pull Quote */}
      <section className="wrap story-block story-vision">
        <div className="story-vision-grid">
          <div className="story-vision-card">
            <span className="kicker">Looking ahead</span>
            <h2>The future of Vaultora</h2>
            <p>
              My vision is an accessible learning space where people build
              confidence with money, developers study reliable architecture and
              students explore finance hands-on.
            </p>
            <div className="story-chips" aria-label="Planned explorations">
              {explorations.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>

          <blockquote className="story-quote">
            <p>
              “The best way to understand a system is to build it, challenge it,
              discover its limitations and continuously improve it.”
            </p>
            <footer>— Anurag Singh</footer>
          </blockquote>
        </div>

        <div className="story-cta-strip">
          <div>
            <h3>Want to see it in action?</h3>
            <p>Explore the simulated bank or watch a transfer step by step.</p>
          </div>
          <div className="story-cta-actions">
            <Link className="btn" to="/demo">
              Try the demo <ArrowRight size={15} />
            </Link>
            <Link className="btn secondary" to="/demo?tab=playground">
              Try the Playground
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

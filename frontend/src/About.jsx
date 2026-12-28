import { Social } from "./Landing";
import portrait from "./assets/green_shirt.webp";
export default function About() {
  return (
    <main className="marketing-main">
      <section className="about-lead">
        <div className="wrap">
          <span className="kicker">Our Story</span>
          <h1>
            Built from curiosity.
            <br />
            <em>Driven by purpose.</em>
          </h1>
          <p>
            Every transaction tells a story. Vaultora was created to understand
            what happens behind it.
          </p>
        </div>
      </section>
      <section className="wrap founder split-story">
        <div>
          <h2>Anurag Singh</h2>
          <strong>Backend Developer · Creator of Vaultora</strong>
          <p>
            I've always been curious about what happens behind the interfaces we
            use every day.
          </p>
          <p>
            When you transfer money, how does the system ensure it reaches the
            right account? What happens if your internet connection drops
            midway? How does a banking system prevent the same payment from
            being processed twice?
          </p>
          <p>These questions became the starting point for Vaultora.</p>
          <p>
            My work focuses on backend development using JavaScript, Node.js,
            Express.js and MongoDB. I'm particularly interested in building
            reliable systems and understanding the engineering decisions behind
            everyday digital experiences.
          </p>
          <p>
            Through Vaultora, I wanted to bring together two interests,
            understanding complex financial systems and making them easier for
            people to explore.
          </p>
          <Social />
        </div>
        <img src={portrait} alt="Anurag Singh" width="1024" height="1536" />
      </section>
      <section className="wrap prose">
        <h2>Why I created Vaultora</h2>
        <p>
          Digital banking is part of our everyday lives, yet the systems that
          power it remain unfamiliar to most people.
        </p>
        <p>
          I created Vaultora to explore these systems from the ground up and
          develop an environment where people can experience banking, understand
          financial decisions and learn through experimentation without risking
          actual money.
        </p>
        <h2>The engineering behind Vaultora</h2>
        <div className="pipeline">React → REST API → Express → MongoDB</div>
        <details>
          <summary>Identity and email</summary>
          <p>
            Node.js runs the Express routes. Email codes verify access during
            registration. Sign-in establishes a cookie session that identifies
            subsequent requests.
          </p>
        </details>
        <details>
          <summary>Accounts and the ledger</summary>
          <p>
            MongoDB links accounts to their owners. A transfer records a debit
            and a matching credit. A database transaction keeps the two entries
            together so a partial update can roll back.
          </p>
        </details>
        <details>
          <summary>What if a response is lost?</summary>
          <p>
            The client keeps the same idempotency key for a retry. The API can
            identify the original transfer even if its first response never
            reached the browser.
          </p>
        </details>
        <h2>The future of Vaultora</h2>
        <p>
          My vision for Vaultora is to create an accessible financial learning
          environment where individuals can build confidence in managing money,
          developers can understand banking architecture and students can
          explore financial concepts through practical experiences.
        </p>
        <p>
          <strong>Planned explorations</strong> include longer-term analytics,
          savings plans and budgets, guided financial lessons, investment and
          loan simulations, interactive exercises and intelligent financial
          assistance.
        </p>
        <blockquote>
          “The best way to understand a system is to build it, challenge it,
          discover its limitations and continuously improve it.”
          <br />— Anurag Singh
        </blockquote>
      </section>
    </main>
  );
}

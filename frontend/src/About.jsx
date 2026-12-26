import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Developer } from "./Landing";

export default function About() {
  return (
    <main className="marketing-main">
      <section className="about-lead">
        <div className="wrap">
          <span className="kicker">About Vaultora</span>
          <h1>
            Behind a single
            <br />
            <em>transfer.</em>
          </h1>
          <p>
            What happens if two requests arrive together, a connection drops, or
            a customer taps twice? Vaultora is an educational banking simulation
            built to explore those questions with working software.
          </p>
          <Link to="/#features" className="btn">
            Explore the simulation <ArrowRight />
          </Link>
        </div>
      </section>
      <Developer full />
      <section className="wrap editorial split-story">
        <div>
          <span className="kicker">Backend engineering</span>
          <h2>How it works</h2>
        </div>
        <div>
          {[
            [
              "Identity and access",
              "Email codes verify registration and account opening. Passwords are hashed with bcrypt. An HttpOnly cookie carries a signed JWT for authenticated API requests.",
            ],
            [
              "Accounts and balances",
              "The server checks ownership before returning an account. MongoDB aggregates credit and debit entries to calculate the balance shown in the interface.",
            ],
            [
              "One transfer, two entries",
              "The transfer and both ledger entries are committed together in a database transaction. Idempotency keys identify retries so the same request can return its original result.",
            ],
            [
              "Technology stack",
              "JavaScript and React power the frontend. Node.js and Express.js serve REST APIs backed by MongoDB and Mongoose. I use Git and GitHub for version control.",
            ],
          ].map(([title, text]) => (
            <article key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

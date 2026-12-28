import { useState } from "react";
import { Link, useParams } from "react-router-dom";
const lessons = [
  [
    "balances",
    "Banking fundamentals",
    "Read both sides of a transfer",
    "A balance is a snapshot. Activity is a list of changes. Start with a ₹900 balance and send ₹200 to a second account that holds ₹100. The first now holds ₹700 and the second ₹300.",
    "Add the balances before and after. The total stays ₹1,000 because the money moved between your own accounts. Counting the credit as new income would overstate what you earned.",
    "Open the demo and transfer ₹500 to Current. Compare each account’s cash flow with the combined total.",
  ],
  [
    "budget",
    "Savings and budgeting",
    "Give irregular expenses a monthly place",
    "A bill can be predictable even if it arrives just once a year. Suppose a course costs ₹6,000 and starts in six months. Dividing the cost by the number of deposits gives ₹1,000 a month, ignoring interest.",
    "If two months pass before you begin, the same goal takes four deposits of ₹1,500. The shorter deadline changes how much room remains for everyday costs.",
    "Try Savings Goal with zero growth. Change the duration and watch the monthly amount.",
  ],
  [
    "interest",
    "Loans and interest",
    "Why the first instalment feels different",
    "An instalment can cover both interest and principal. In a simple monthly model, a ₹10,000 outstanding balance at 1% per month generates ₹100 of interest for the first month.",
    "A ₹1,100 payment leaves ₹9,000 of principal. Next month’s interest is ₹90. More of the same payment can now reduce the principal. Fees and rounding can change a real schedule.",
    "In EMI, hold the amount and rate steady. Compare monthly repayment and total interest across two durations.",
  ],
  [
    "growth",
    "Investment fundamentals",
    "Separate deposits from growth",
    "A monthly deposit of ₹500 adds up to ₹6,000 after twelve payments. A final value of ₹6,150 would include ₹150 of growth. A final value of ₹5,900 would represent a ₹100 loss.",
    "Each deposit has a different amount of time to grow. A model with one fixed annual rate smooths over changes in value. It cannot predict which months will rise or fall.",
    "Set the SIP rate to zero to isolate deposits. Save the baseline and change the rate to compare projections.",
  ],
  [
    "codes",
    "Financial safety",
    "Treat a code like a single-use key",
    "Imagine a message asking for a verification code to cancel a payment. A code can authorise an action. Passing it along gives another person a chance to complete that action.",
    "Read the purpose in the original message. If you did not start the action, leave the code unused. Open the service through a familiar route instead of following an unexpected link.",
    "In the demo, review the recipient and amount before confirming. Notice that a demo transfer never asks for personal credentials.",
  ],
  [
    "retries",
    "Behind banking",
    "What happens when a response disappears?",
    "A transfer can finish before the success message reaches your screen. If the connection drops at that moment, the missing receipt tells you very little about the outcome.",
    "Think of a numbered order slip. Asking about slip 42 is different from placing order 43. A retry carries the original request key so the service can recognise work it has already processed.",
    "Try a demo transfer and find its reference in activity. A new transfer gets a different reference. The demo illustrates the record, while the signed-in service handles actual retry checks.",
  ],
];
export default function Learn() {
  const { slug } = useParams(),
    [term, search] = useState(""),
    [group, filter] = useState("");
  const article = lessons.find((a) => a[0] === slug);
  const list = article
    ? [1, 2].map(
        (i) => lessons[(lessons.indexOf(article) + i) % lessons.length],
      )
    : lessons.filter(
        (a) =>
          (!group || a[1] === group) &&
          a.join(" ").toLowerCase().includes(term.trim().toLowerCase()),
      );
  return (
    <main className="wrap prose">
      {article ? (
        <article>
          <Link className="text-link" to="/learn">
            ← All lessons
          </Link>
          <p>{article[1]} · 1 min read</p>
          <h1>{article[2]}</h1>
          <p>{article[3]}</p>
          <p>{article[4]}</p>
          <h3>Try it yourself</h3>
          <p>{article[5]}</p>
          <div className="actions">
            <Link className="btn" to="/tools">
              Explore calculators
            </Link>
            <Link to="/demo">Try the demo</Link>
          </div>
          <h2>Related lessons</h2>
        </article>
      ) : (
        <>
          <span className="kicker">Learning centre</span>
          <h1>{slug ? "Lesson not found" : "Understand your money better."}</h1>
          <div className="fields">
            <label>
              Search articles
              <input
                type="search"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <label>
              Topic
              <select value={group} onChange={(e) => filter(e.target.value)}>
                <option value="">All topics</option>
                {lessons.map(([id, name]) => (
                  <option key={id}>{name}</option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}
      {!list.length && <p>No lessons match. Try another topic or search.</p>}
      {list.map(([id, name, title]) => (
        <Link className="lesson" key={id} to={"/learn/" + id}>
          <small>{name} · 1 min read</small>
          <h3>{title} →</h3>
        </Link>
      ))}
    </main>
  );
}

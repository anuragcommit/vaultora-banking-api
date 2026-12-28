import { useState } from "react";
import { money } from "./Projection";
export default function Compare({ amount, rate, months, result }) {
  const [saved, save] = useState(null);
  return (
    <div className="comparison">
      <button
        className="accent"
        onClick={() => save({ amount, rate, months, result })}
      >
        {saved ? "Replace baseline" : "Compare scenarios"}
      </button>
      {saved && (
        <div aria-live="polite">
          Baseline · {money(saved.amount)} at {saved.rate}% for {saved.months}{" "}
          months → {money(saved.result)}
          <br />
          Current result {money(result)} · Change {money(result - saved.result)}
          <button className="ml-3" onClick={() => save(null)}>
            Clear
          </button>
        </div>
      )}
    </div>
  );
}

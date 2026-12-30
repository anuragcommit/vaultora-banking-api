import { useState } from "react";
import { cashFlow, indiaDate, rupees } from "./cashFlow.js";
function Options({ label, items, value, set }) {
  return (
    <div className="flow-options" role="group" aria-label={label}>
      {items.map((item) => (
        <button
          key={item}
          aria-pressed={value === item}
          onClick={() => set(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export default function Flow({ account, receipts, privacy }) {
  const [kind, filter] = useState("All"),
    [period, range] = useState("All Time"),
    [from, start] = useState(indiaDate),
    [to, end] = useState(indiaDate),
    [hover, point] = useState(null);
  const data = cashFlow(
    receipts,
    account.accountNumber,
    period,
    kind,
    from,
    to,
  );
  const peak =
    data &&
    Math.max(
      1,
      ...data.buckets.map((b) =>
        Number(b.Credit > b.Debit ? b.Credit : b.Debit),
      ),
    );
  const format = (n) => (privacy ? "••••" : rupees(n));
  const selected = data?.buckets[hover];
  return (
    <>
      <div className="flow-filters">
        <Options
          label="Transaction type"
          items={["All", "Credit", "Debit"]}
          value={kind}
          set={filter}
        />
        <Options
          label="Time period"
          items={["1D", "1W", "1M", "1Y", "All shown", "Custom"]}
          value={period === "All Time" ? "All shown" : period}
          set={(v) => range(v === "All shown" ? "All Time" : v)}
        />
      </div>
      {period === "Custom" && (
        <div className="flow-dates">
          <label>
            From
            <input
              type="date"
              value={from}
              max={indiaDate()}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            Through
            <input
              type="date"
              value={to}
              max={indiaDate()}
              onChange={(e) => end(e.target.value)}
            />
          </label>
        </div>
      )}
      {!data ? (
        <p role="alert">Choose a valid range ending today or earlier.</p>
      ) : (
        <>
          <div className="flow-values" aria-live="polite">
            {[
              ["Total Credit", data.Credit],
              ["Total Debit", data.Debit],
              ["Net Cash Flow", data.net],
            ].map(([k, n]) => (
              <div key={k}>
                {k}
                <strong>{format(n)}</strong>
              </div>
            ))}
          </div>
          {privacy ? (
            <p>Cash flow hidden</p>
          ) : !data.Credit && !data.Debit ? (
            <p className="flow-none">
              No matching completed transfers in the displayed entries.
            </p>
          ) : (
            <>
              <div
                className="cash-bars"
                key={period + kind}
                onMouseLeave={() => point(null)}
                onBlur={() => point(null)}
              >
                {data.buckets.map((b, i) => (
                  <button
                    key={b.cursor}
                    onFocus={() => point(i)}
                    onMouseEnter={() => point(i)}
                    onClick={() => point(i)}
                    aria-label={
                      b.label +
                      " Credit " +
                      format(b.Credit) +
                      " Debit " +
                      format(b.Debit)
                    }
                  >
                    {["Credit", "Debit"]
                      .filter((k) => kind === "All" || k === kind)
                      .map((k) => (
                        <span
                          key={k}
                          data-type={k}
                          style={{ height: (100 * Number(b[k])) / peak + "%" }}
                        />
                      ))}
                  </button>
                ))}
              </div>
              <small role="status">
                {selected
                  ? selected.label +
                    " · Credit " +
                    format(selected.Credit) +
                    " · Debit " +
                    format(selected.Debit)
                  : "By " +
                    data.unit +
                    " · IST · " +
                    (period === "1M"
                      ? "Last 30 days"
                      : period === "1Y"
                        ? "Last 365 days"
                        : "Select a bar for amounts")}
              </small>
            </>
          )}
        </>
      )}
    </>
  );
}

export const money = (value) => "₹" + Math.round(value).toLocaleString("en-IN");

function accumulated(amount, rate, months) {
  const r = rate / 1200;
  return r
    ? (amount * Math.expm1(months * Math.log1p(r))) / r
    : amount * months;
}

export function project(amount, rate, months, sip) {
  const r = rate / 1200;
  const growth = (1 + r) ** months;
  const factor = accumulated(1, rate, months);
  const emi = months ? (amount * growth) / factor : 0;
  const invested = amount * months;
  const total = sip ? amount * factor * (1 + r) : emi * months;
  return {
    emi,
    invested,
    total,
    difference: total - (sip ? invested : amount),
  };
}

export function Projection({
  amount,
  rate,
  months,
  setMonths,
  sip,
  compact = false,
  curve,
}) {
  const { total, emi } = project(amount, rate, months, sip);
  const points = Array.from({ length: 31 }, (_, i) => {
    const time = (months * i) / 30;
    const value = curve
      ? curve(time)
      : sip
        ? accumulated(amount, rate, time) * (1 + rate / 1200)
        : accumulated(emi, rate, months - time) /
          (1 + rate / 1200) ** (months - time);
    return (
      i * 10 +
      "," +
      (94 - (88 * value) / (curve ? curve(months) : sip ? total : amount))
    );
  }).join(" ");
  const id = sip ? "growth" : "loan-balance";
  return (
    <div className="projection">
      {!compact && (
        <>
          <p>
            Projected value in {months / 12} {months === 12 ? "year" : "years"}
          </p>
          <output>{money(total)}</output>
        </>
      )}
      <svg
        viewBox="0 0 300 100"
        preserveAspectRatio="none"
        role="img"
        aria-label={
          curve
            ? "Estimated balance over time"
            : sip
              ? "Projected investment growth over " + months + " months"
              : "Loan balance declining to zero over " + months + " months"
        }
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".32" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 50, 80].map((y) => (
          <path
            key={y}
            d={"M0 " + y + "h300"}
            stroke="currentColor"
            opacity=".17"
            strokeDasharray="3 4"
          />
        ))}
        <polygon
          points={"0,100 " + points + " 300,100"}
          fill={"url(#" + id + ")"}
        />
        {sip && (
          <path
            d={"M0 94 L300 " + (94 - (88 * amount * months) / total)}
            fill="none"
            stroke="currentColor"
            opacity=".56"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <polyline
          points={points}
          stroke="currentColor"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
          fill="none"
        />
      </svg>
      <div className="row">
        <small>
          {curve
            ? "Projection"
            : compact
              ? sip
                ? "Investment growth"
                : "Loan balance"
              : "Time horizon"}
        </small>
        <div className="periods">
          {[1, 3, 5, 10, 20].map((y) => (
            <button
              key={y}
              aria-pressed={months === 12 * y}
              onClick={() => setMonths(y * 12)}
            >
              {y}Y
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

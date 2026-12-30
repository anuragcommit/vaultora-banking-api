import Compare from "./Compare";
import { useState } from "react";
import { PiggyBank, Calculator, Pencil, SlidersHorizontal } from "lucide-react";
import { project, money } from "./Projection";
import "./customer.css";

export function Slider({ label, value, display, onChange, ...limits }) {
  const [draft, edit] = useState(null);
  const min = Number(limits.min);
  const max = Number(limits.max);
  const pct = max > min ? Math.max(0, Math.min(100, ((Number(value) - min) / (max - min)) * 100)) : 0;
  const invalid =
    draft !== null &&
    (!draft.trim() ||
      !Number.isInteger(Number(draft) * (limits.step === "0.1" ? 10 : 1)) ||
      Number(draft) < min ||
      Number(draft) > max);

  function finish() {
    if (!invalid) onChange(Number(draft));
    edit(null);
  }

  return (
    <div className="planner-control">
      <div className="row planner-control-head">
        <span className="planner-label">{label}</span>
        {draft === null ? (
          <button
            type="button"
            className="planner-value-pill"
            aria-label={"Edit " + label + ", " + display}
            onClick={() => edit(String(value))}
          >
            <span>{display}</span>
            <Pencil size={11} aria-hidden="true" />
          </button>
        ) : (
          <input
            autoFocus
            className="manual planner-value-input"
            type="number"
            step={limits.step}
            inputMode={limits.step === "0.1" ? "decimal" : "numeric"}
            aria-label={label}
            min={limits.min}
            max={limits.max}
            aria-invalid={invalid}
            value={draft}
            onFocus={(e) => e.target.select()}
            onChange={(e) => edit(e.target.value)}
            onBlur={finish}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !invalid) e.target.blur();
              if (e.key === "Escape") edit(null);
            }}
          />
        )}
      </div>
      {invalid && (
        <small role="alert" className="planner-error">
          Enter a{" "}
          {limits.step === "0.1" ? "rate (one decimal)" : "whole number"} from{" "}
          {min.toLocaleString("en-IN")} to {max.toLocaleString("en-IN")}.
        </small>
      )}
      <input
        type="range"
        {...limits}
        value={value}
        style={{ "--range-pct": `${pct}%` }}
        aria-label={label}
        aria-valuetext={display}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    </div>
  );
}

export function StackedBreakdown({
  bars,
  baseLabel,
  growthLabel,
}) {
  const [active, setActive] = useState(null);
  const safeBars = bars.length ? bars : [{ label: "Now", base: 0, growth: 0, total: 0 }];
  const peak = Math.max(1, ...safeBars.map((b) => b.total));
  const idx = active !== null && active < safeBars.length ? active : safeBars.length - 1;
  const picked = safeBars[idx];

  return (
    <div className="calc-viz">
      <div className="calc-viz-head">
        <div className="calc-legend">
          <span>
            <i className="dot-base" aria-hidden="true" />
            {baseLabel}
          </span>
          <span>
            <i className="dot-growth" aria-hidden="true" />
            {growthLabel}
          </span>
        </div>
        <span className="viz-picked-tag" aria-live="polite">
          {picked.label}: <strong>{money(picked.total)}</strong>
        </span>
      </div>
      <div
        className="stacked-bars"
        onMouseLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
      >
        {safeBars.map((b, i) => (
          <button
            type="button"
            key={b.label + i}
            className={idx === i ? "bar-col is-active" : "bar-col"}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            aria-label={`${b.label}: ${baseLabel} ${money(b.base)}, ${growthLabel} ${money(b.growth)}, Total ${money(b.total)}`}
          >
            <span className="bar-track">
              <span
                className="bar-growth"
                style={{ height: `${(100 * Math.max(0, b.growth)) / peak}%` }}
              />
              <span
                className="bar-base"
                style={{ height: `${(100 * Math.max(0, b.base)) / peak}%` }}
              />
            </span>
            <small>{b.label}</small>
          </button>
        ))}
      </div>
      <div className="viz-readout" aria-live="polite">
        <span>
          {baseLabel} <b>{money(picked.base)}</b>
        </span>
        <span>
          {growthLabel} <b>{money(picked.growth)}</b>
        </span>
        <span>
          Total <b>{money(picked.total)}</b>
        </span>
      </div>
    </div>
  );
}

export function CompositionBar({ base, growth, baseLabel, growthLabel }) {
  const sum = Math.max(1, Math.max(0, base) + Math.max(0, growth));
  const basePct = Math.round((Math.max(0, base) / sum) * 100);
  const growthPct = 100 - basePct;
  return (
    <div className="calc-comp" aria-hidden="true">
      <div className="calc-comp-track">
        <span className="calc-comp-base" style={{ width: `${basePct}%` }} />
        <span className="calc-comp-growth" style={{ width: `${growthPct}%` }} />
      </div>
      <div className="calc-comp-labels">
        <span>
          {baseLabel} · <b>{basePct}%</b>
        </span>
        <span>
          {growthLabel} · <b>{growthPct}%</b>
        </span>
      </div>
    </div>
  );
}

export function Planner({ sip, switchMode }) {
  const defaultAmount = sip ? 5000 : 500000;
  const defaultRate = sip ? 12 : 9;
  const defaultMonths = sip ? 120 : 60;
  const [amount, setAmount] = useState(defaultAmount);
  const [rate, setRate] = useState(defaultRate);
  const [months, setMonths] = useState(defaultMonths);
  const [showCompare, setShowCompare] = useState(false);

  const { emi, invested, total, difference } = project(
    amount,
    rate,
    months,
    sip,
  );
  const presets = sip
    ? [1000, 5000, 10000, 25000]
    : [200000, 500000, 1000000, 2500000];
  const title = sip ? "SIP calculator" : "EMI calculator";

  const count = Math.min(7, Math.max(2, Math.ceil(months / 12)));
  const bars = Array.from({ length: count }, (_, i) => {
    const m = Math.max(1, Math.round(((i + 1) * months) / count));
    const snap = project(amount, rate, m, sip);
    const base = sip ? snap.invested : amount * (m / months);
    const growth = sip
      ? Math.max(0, snap.difference)
      : Math.max(0, snap.emi * m - base);
    const label =
      m < 12 ? m + "m" : (m / 12) % 1 === 0 ? m / 12 + "Y" : (m / 12).toFixed(1) + "Y";
    return { label, base, growth, total: base + growth };
  });

  const baseVal = sip ? invested : amount;
  const growthVal = Math.max(0, difference);
  const baseLabel = sip ? "Invested" : "Principal";
  const growthLabel = sip ? "Est. growth" : "Interest";

  return (
    <section className="panel savings calc-card" aria-label={title}>
      <div className="row calc-head">
        <div className="calc-title-group">
          <span className="calc-icon-box" aria-hidden="true">
            {sip ? <PiggyBank size={17} /> : <Calculator size={17} />}
          </span>
          <h3>{title}</h3>
        </div>
        {switchMode && (
          <div className="periods calc-mode-switch" role="group" aria-label="Calculator mode">
            {["SIP", "EMI"].map((mode) => (
              <button
                type="button"
                key={mode}
                aria-pressed={sip === (mode === "SIP")}
                onClick={() => switchMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="calc-layout">
        <div className="calc-inputs">
          <div className="calc-input-group">
            <Slider
              label={sip ? "Monthly investment" : "Loan amount"}
              value={amount}
              display={money(amount)}
              min={sip ? 500 : 10000}
              max={sip ? 50000 : 10000000}
              step={1}
              onChange={setAmount}
            />
            <div className="calc-presets" role="group" aria-label="Amount presets">
              {presets.map((p) => (
                <button
                  type="button"
                  key={p}
                  className="preset-chip"
                  aria-pressed={amount === p}
                  onClick={() => setAmount(p)}
                >
                  {p >= 100000 ? "₹" + p / 100000 + "L" : money(p)}
                </button>
              ))}
            </div>
          </div>

          <Slider
            label={sip ? "Expected annual return" : "Annual interest"}
            value={rate}
            display={rate + "%"}
            min="0"
            max="30"
            step="0.1"
            onChange={setRate}
          />

          <div className="calc-input-group">
            <Slider
              label="Duration"
              value={months}
              display={months >= 12 && months % 12 === 0 ? `${months / 12} ${months === 12 ? "year" : "years"}` : `${months} months`}
              min="1"
              max="240"
              onChange={setMonths}
            />
            <div className="calc-presets" role="group" aria-label="Duration presets">
              {[1, 3, 5, 10, 20].map((y) => (
                <button
                  type="button"
                  key={y}
                  className="preset-chip"
                  aria-pressed={months === 12 * y}
                  onClick={() => setMonths(y * 12)}
                >
                  {y}Y
                </button>
              ))}
            </div>
          </div>

          <div className="calc-foot-row">
            <p className="calc-note">
              {sip
                ? "Monthly compounding. Returns are illustrative, not guaranteed."
                : "Fixed-rate monthly estimate. Excludes lender fees."}
            </p>
            <button
              type="button"
              className="calc-compare-toggle"
              aria-expanded={showCompare}
              onClick={() => setShowCompare((v) => !v)}
            >
              <SlidersHorizontal size={12} aria-hidden="true" />
              {showCompare ? "Hide compare" : "Compare"}
            </button>
          </div>
          {showCompare && (
            <Compare {...{ amount, rate, months }} result={sip ? total : emi} />
          )}
        </div>

        <div className="calc-outputs">
          <div className="calc-hero-result" aria-live="polite">
            <div className="calc-hero-top">
              <span className="calc-hero-label">
                {sip ? "Estimated value" : "Monthly EMI"}
              </span>
              <output className="estimate-figure">
                {money(sip ? total : emi)}
              </output>
            </div>
            <div className="calc-kpi-pair">
              <div className="calc-kpi-cell">
                <span>{sip ? "Total invested" : "Total repayment"}</span>
                <b>{money(sip ? invested : total)}</b>
              </div>
              <div className="calc-kpi-cell">
                <span>{sip ? "Est. growth" : "Total interest"}</span>
                <b className={sip ? "calc-kpi-accent" : ""}>{money(growthVal)}</b>
              </div>
            </div>
            <CompositionBar
              base={baseVal}
              growth={growthVal}
              baseLabel={baseLabel}
              growthLabel={growthLabel}
            />
          </div>

          <StackedBreakdown
            bars={bars}
            baseLabel={baseLabel}
            growthLabel={growthLabel}
          />
        </div>
      </div>
    </section>
  );
}

export default function Planners() {
  const [mode, switchMode] = useState("SIP");
  return (
    <div className="min-w-0">
      {["SIP", "EMI"].map((m) => (
        <div key={m} hidden={mode !== m}>
          <Planner sip={m === "SIP"} switchMode={switchMode} />
        </div>
      ))}
    </div>
  );
}

import Compare from "./Compare";
import { useState } from "react";
import "./customer.css";
import {
  PiggyBank,
  Calculator,
  Landmark,
  CalendarDays,
  Coins,
  TrendingUp,
  Target,
  ChartNoAxesCombined,
  SlidersHorizontal,
} from "lucide-react";
import { Planner, Slider, StackedBreakdown, CompositionBar } from "./Planner";
import { money } from "./Projection";
import { estimate } from "./estimate";

const tools = [
  ["SIP", PiggyBank, "Invest monthly"],
  ["EMI", Calculator, "Plan a loan"],
  ["Fixed Deposit", Landmark, "One deposit, compounded quarterly.", 7],
  [
    "Recurring Deposit",
    CalendarDays,
    "Monthly deposits in advance, using the equivalent monthly rate for quarterly compounding.",
    7,
  ],
  ["Lump Sum", Coins, "One investment at an effective annual return.", 12],
  [
    "Compound Interest",
    TrendingUp,
    "Principal compounded monthly at a nominal annual rate.",
    8,
  ],
  [
    "Savings Goal",
    Target,
    "Required month-end deposits from zero savings at an effective annual return.",
    6,
  ],
  [
    "Inflation",
    ChartNoAxesCombined,
    "Future cost of the same purchase at a constant annual inflation rate.",
    5,
  ],
];

function Extra({ tool: [mode, Icon, note, initial] }) {
  const goal = mode === "Savings Goal";
  const inflation = mode === "Inflation";
  const rd = mode === "Recurring Deposit";
  const [amount, setAmount] = useState(rd ? 5000 : goal ? 1000000 : 100000);
  const [rate, setRate] = useState(initial);
  const [months, setMonths] = useState(60);
  const [showCompare, setShowCompare] = useState(false);

  const { principal, total, payment, curve } = estimate(mode, amount, rate, months);
  const diff = Math.max(0, total - principal);
  const baseLabel = inflation ? "Today" : "Invested";
  const growthLabel = inflation ? "Inflation" : "Earnings";

  const count = Math.min(7, Math.max(2, Math.ceil(months / 12)));
  const bars = Array.from({ length: count }, (_, i) => {
    const m = Math.max(1, Math.round(((i + 1) * months) / count));
    const snapTotal = curve ? curve(m) : total * (m / months);
    const snapBase = rd
      ? amount * m
      : goal
        ? payment * m
        : principal;
    const base = Math.min(snapBase, snapTotal);
    const growth = Math.max(0, snapTotal - base);
    const label =
      m < 12 ? m + "m" : (m / 12) % 1 === 0 ? m / 12 + "Y" : (m / 12).toFixed(1) + "Y";
    return { label, base, growth, total: base + growth };
  });

  return (
    <section className="panel savings calc-card" aria-label={mode + " calculator"}>
      <div className="row calc-head">
        <div className="calc-title-group">
          <span className="calc-icon-box" aria-hidden="true">
            <Icon size={17} />
          </span>
          <h3>{mode} calculator</h3>
        </div>
      </div>
      <div className="calc-layout">
        <div className="calc-inputs">
          <Slider
            label={
              goal
                ? "Target amount"
                : inflation
                  ? "Cost today"
                  : rd
                    ? "Monthly deposit"
                    : "Principal"
            }
            value={amount}
            display={money(amount)}
            min={1}
            max={rd ? 100000 : goal ? 50000000 : 10000000}
            step={1}
            onChange={setAmount}
          />
          <Slider
            label={inflation ? "Annual inflation" : "Annual rate"}
            value={rate}
            display={rate + "%"}
            min={0}
            max={inflation ? 20 : 30}
            step="0.1"
            onChange={setRate}
          />
          <div className="calc-input-group">
            <Slider
              label="Duration"
              value={months}
              display={
                months >= 12 && months % 12 === 0
                  ? `${months / 12} ${months === 12 ? "year" : "years"}`
                  : `${months} months`
              }
              min={1}
              max={240}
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
              {note} Estimates exclude taxes and fees.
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
            <Compare {...{ amount, rate, months }} result={goal ? payment : total} />
          )}
        </div>

        <div className="calc-outputs">
          <div className="calc-hero-result" aria-live="polite">
            <div className="calc-hero-top">
              <span className="calc-hero-label">
                {goal
                  ? "Monthly savings"
                  : inflation
                    ? "Future cost"
                    : "Estimated value"}
              </span>
              <output className="estimate-figure">
                {money(goal ? payment : total)}
              </output>
            </div>
            <div className="calc-kpi-pair">
              <div className="calc-kpi-cell">
                <span>{inflation ? "Current cost" : "Total invested"}</span>
                <b>{money(principal)}</b>
              </div>
              <div className="calc-kpi-cell">
                <span>{inflation ? "Cost increase" : "Est. earnings"}</span>
                <b className={!inflation ? "calc-kpi-accent" : ""}>{money(diff)}</b>
              </div>
            </div>
            <CompositionBar
              base={principal}
              growth={diff}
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

export default function Calculators() {
  const [index, select] = useState(0);
  return (
    <section className="workspace tools">
      <div className="tools-head">
        <h2>Calculators</h2>
        <p className="muted-note text-sm">
          Estimate returns, loan payments and savings goals.
        </p>
      </div>
      <div className="calc-tabs" role="tablist" aria-label="Choose calculator">
        {tools.map(([label, Icon], i) => (
          <button
            type="button"
            className="calc-tab"
            key={label}
            role="tab"
            aria-selected={index === i}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            <Icon size={15} className="shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="min-w-0" key={index}>
        {index < 2 ? <Planner sip={!index} /> : <Extra tool={tools[index]} />}
      </div>
    </section>
  );
}

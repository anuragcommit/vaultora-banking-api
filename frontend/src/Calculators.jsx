import Compare from "./Compare";
import { useState } from "react";
import {
  PiggyBank,
  Calculator,
  Landmark,
  CalendarDays,
  Coins,
  TrendingUp,
  Target,
  ChartNoAxesCombined,
  RotateCcw,
} from "lucide-react";
import { Planner, Slider } from "./Planner";
import { Projection, money } from "./Projection";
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
  const goal = mode === "Savings Goal",
    inflation = mode === "Inflation",
    rd = mode === "Recurring Deposit";
  const [amount, setAmount] = useState(rd ? 5000 : goal ? 1000000 : 100000),
    [rate, setRate] = useState(initial),
    [months, setMonths] = useState(60);
  const { principal, total, payment, curve } = estimate(
    mode,
    amount,
    rate,
    months,
  );
  return (
    <section className="panel savings" aria-label={mode + " calculator"}>
      <h3>
        <Icon />
        {mode} calculator
      </h3>
      <Projection {...{ amount, rate, months, setMonths, curve }} compact />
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
      <Slider
        label="Duration"
        value={months}
        display={months + " months"}
        min={1}
        max={240}
        onChange={setMonths}
      />
      <div className="estimate" aria-live="polite">
        <p>
          {goal
            ? "Monthly savings"
            : inflation
              ? "Future cost"
              : "Estimated value"}
        </p>
        <output className="accent text-3xl font-bold">
          {money(goal ? payment : total)}
        </output>
        <div>
          {inflation ? "Current cost" : "Total invested"}
          <b>{money(principal)}</b>
        </div>
        <div>
          {inflation ? "Cost increase" : "Estimated earnings"}
          <b>{money(total - principal)}</b>
        </div>
      </div>
      <p className="mt-3">
        {note} Estimates exclude taxes and fees. Returns are not guaranteed.
      </p>
      <Compare {...{ amount, rate, months }} result={goal ? payment : total} />
    </section>
  );
}
export default function Calculators() {
  const [index, select] = useState(0),
    [reset, clear] = useState(0);
  return (
    <section className="workspace tools">
      <div className="row mb-4">
        <h2>Calculators</h2>
        <button
          className="accent flex items-center gap-2"
          onClick={() => clear(reset + 1)}
        >
          <RotateCcw size={16} />
          Reset
        </button>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(230px,1fr)_1.6fr]">
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          {tools.map(([label, Icon], i) => (
            <button
              className="flex gap-2 items-center text-left rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-sm font-semibold aria-pressed:bg-[var(--tint)] aria-pressed:text-[var(--accent)]"
              key={label}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              <Icon size={18} className="shrink-0" />
              {label}
            </button>
          ))}
        </div>
        <div className="min-w-0" key={index + "-" + reset}>
          {index < 2 ? <Planner sip={!index} /> : <Extra tool={tools[index]} />}
        </div>
      </div>
    </section>
  );
}

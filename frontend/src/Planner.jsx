import Compare from "./Compare";
import { useState } from "react";
import { PiggyBank, Calculator } from "lucide-react";
import { Projection, project, money } from "./Projection";
export function Slider({ label, value, display, onChange, ...limits }) {
  const [draft, edit] = useState(null);
  const invalid =
    draft !== null &&
    (!draft.trim() ||
      !Number.isInteger(Number(draft) * (limits.step === "0.1" ? 10 : 1)) ||
      Number(draft) < limits.min ||
      Number(draft) > limits.max);
  function finish() {
    if (!invalid) onChange(Number(draft));
    edit(null);
  }
  return (
    <div className="planner-control">
      <div className="row">
        <span>{label}</span>
        {draft === null ? (
          <button
            className="accent"
            aria-label={"Edit " + label + ", " + display}
            onClick={() => edit(String(value))}
          >
            {display}
          </button>
        ) : (
          <input
            autoFocus
            className="manual"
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
        <small role="alert">
          Enter a{" "}
          {limits.step === "0.1" ? "rate (one decimal)" : "whole number"} from{" "}
          {Number(limits.min).toLocaleString("en-IN")} to{" "}
          {Number(limits.max).toLocaleString("en-IN")}.
        </small>
      )}
      <input
        type="range"
        {...limits}
        value={value}
        aria-label={label}
        aria-valuetext={display}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    </div>
  );
}

export function Planner({ sip, switchMode }) {
  const [amount, setAmount] = useState(sip ? 5000 : 500000);
  const [rate, setRate] = useState(sip ? 12 : 9);
  const [months, setMonths] = useState(sip ? 120 : 60);
  const { emi, invested, total, difference } = project(
    amount,
    rate,
    months,
    sip,
  );
  const title = sip ? "SIP calculator" : "EMI calculator";
  return (
    <section className="panel savings" aria-label={title}>
      <div className="row">
        <h3>
          {sip ? <PiggyBank /> : <Calculator />} {title}
        </h3>
        {switchMode && (
          <div className="periods">
            {["EMI", "SIP"].map((mode) => (
              <button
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
      <Projection {...{ amount, rate, months, setMonths, sip }} compact />
      <Slider
        label={sip ? "Monthly investment" : "Loan amount"}
        value={amount}
        display={money(amount)}
        min={sip ? 500 : 10000}
        max={sip ? 50000 : 10000000}
        step={1}
        onChange={setAmount}
      />
      <Slider
        label={sip ? "Expected annual return" : "Annual interest"}
        value={rate}
        display={rate + "%"}
        min="0"
        max="30"
        step="0.1"
        onChange={setRate}
      />
      <Slider
        label="Duration"
        value={months}
        display={months + " months"}
        min="1"
        max="240"
        onChange={setMonths}
      />
      <div className="estimate" aria-live="polite">
        <p>{sip ? "Estimated value" : "Monthly EMI"}</p>
        <output className="accent text-3xl font-bold">
          {money(sip ? total : emi)}
        </output>
        <div>
          {sip ? "Total invested" : "Total repayment"}
          <b>{money(sip ? invested : total)}</b>
        </div>
        <div>
          {sip ? "Estimated profit" : "Total interest"}
          <b>{money(difference)}</b>
        </div>
      </div>
      <p className="mt-3">
        {sip
          ? "Assumes deposits at the start of each month and monthly compounding. Returns are not guaranteed."
          : "Assumes a fixed rate and monthly repayments. Excludes fees."}
      </p>
      <Compare {...{ amount, rate, months }} result={sip ? total : emi} />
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

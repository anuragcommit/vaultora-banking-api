import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Check, CircleCheck, ArrowRight } from "lucide-react";
import { Brand, ThemeToggle } from "./ui";
import { Constellation } from "./Landing";
import { useSession } from "./store";
import { checkId, saveDraft, completeProfile, errorText } from "./api";
import {
  Fields,
  Details,
  personal,
  financial,
  work,
  valuesFor,
  validate,
} from "./ProfileFields";
import "./access.css";

const steps = ["Personal", "Work & ID", "Review"];
const titles = [
  "Personal details",
  "Work & Vaultora ID",
  "Review your details",
  "Profile complete",
];
function useAvailability(id) {
  const [result, set] = useState(null),
    [attempt, retry] = useState(0);
  const valid = id && !validate("vaultoraId", id);
  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await checkId(id, controller.signal);
        if (!controller.signal.aborted) set({ id, available: data.available });
      } catch (err) {
        if (!controller.signal.aborted) set({ id, error: errorText(err) });
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
      set(null);
    };
  }, [id, valid, attempt]);
  if (!valid) return {};
  if (result?.id !== id) return { message: "Checking availability…" };
  if (result.error)
    return {
      message: result.error,
      retry: () => {
        set(null);
        retry(attempt + 1);
      },
    };
  return {
    available: result.available,
    message: result.available ? "Available" : "Already taken. Try another ID.",
  };
}

function Progress({ step }) {
  return (
    <ol
      className="setup-progress"
      style={{ "--fill": Math.min(step, 2) * 50 + "%" }}
    >
      {steps.map((label, i) => (
        <li
          key={label}
          aria-current={step === i ? "step" : undefined}
          className={i <= step ? "active" : ""}
        >
          <span>{i < step ? <Check /> : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}

export default function Onboarding() {
  const { user, profile, setProfile, defer } = useSession();
  const navigate = useNavigate();
  const [step, setStep] = useState(
    profile.profileStatus === "INCOMPLETE" ? -1 : profile.onboardingStep,
  );
  const [values, setValues] = useState(() =>
    valuesFor([...personal, ...financial], {
      nationality: "Indian",
      ...profile,
    }),
  );
  const [busy, wait] = useState(false),
    [submitted, submit] = useState(false),
    [error, fail] = useState(""),
    [backwards, back] = useState(false);
  const [taken, conflict] = useState("");
  const id = values.vaultoraId.trim().toLowerCase();
  const blocked = taken && taken === id;
  const availability = useAvailability(
    step === 1 && !blocked ? id : "",
  );
  const fields = step === 0 ? personal : financial;
  const reviewing = step === 2;
  const original = valuesFor([...personal, ...financial], profile);
  const saved =
    profile.profileStatus === "IN_PROGRESS" &&
    Object.keys(original).every((key) => values[key] === original[key]);
  useEffect(() => {
    if (step !== 3) return;
    const timer = setTimeout(
      () => navigate("/accounts", { replace: true }),
      3200,
    );
    return () => clearTimeout(timer);
  }, [step, navigate]);
  if (profile.profileStatus === "COMPLETED" && step !== 3)
    return <Navigate to="/accounts" replace />;
  function go(next) {
    back(next < step);
    setStep(next);
    submit(false);
    fail("");
    window.scrollTo(0, 0);
  }
  function change(next) {
    if (next.vaultoraId !== values.vaultoraId) conflict("");
    setValues(next);
    fail("");
  }
  async function advance(e) {
    e.preventDefault();
    if (busy || step === 3) return;
    if (step === -1) return go(0);
    const body = valuesFor(fields, values);
    if (!reviewing) {
      submit(true);
      if (
        fields.some((key) => validate(key, body[key])) ||
        (step === 1 && !availability.available)
      )
        return;
    }
    wait(true);
    fail("");
    try {
      const { data } = reviewing
        ? await completeProfile()
        : await saveDraft(body);
      if (reviewing && data.profileStatus !== "COMPLETED")
        throw new Error("Completion unconfirmed");
      setProfile(data);
      if (reviewing) return go(3);
      const next = valuesFor([...personal, ...financial], data);
      // Keep unsaved work if the customer went back to personal details.
      const dirtyWork = financial.some((key) => values[key] !== original[key]);
      if (step === 0 && dirtyWork)
        for (const key of financial) next[key] = values[key];
      setValues(next);
      go(
        step === 0 && dirtyWork && data.onboardingStep === 2
          ? 1
          : data.onboardingStep,
      );
    } catch (err) {
      const message = errorText(err);
      if (err.response?.status === 409 && /vaultora\s*id/i.test(message)) {
        conflict(id);
        go(1);
      } else fail(message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="public auth-page access setup">
      <header>
        <Brand to="/accounts" />
        <ThemeToggle />
      </header>
      <main className="auth">
        <div className="access-brand">
          <div className="signature" aria-hidden="true">
            <Constellation />
          </div>
          <h2>
            Your money.
            <br />
            Your Vaultora.
          </h2>
        </div>
        <div className="form-side">
          <div className="form-frame">
            {step >= 0 && <Progress step={step} />}
            <form onSubmit={advance} noValidate>
              <fieldset
                disabled={busy}
                key={step}
                className={backwards ? "reverse" : ""}
              >
                {step === -1 ? (
                  <>
                    <span className="eyebrow">Customer profile</span>
                    <h2>Welcome, {user.name.trim().split(/\s+/)[0]}</h2>
                    <p>
                      Complete your profile to open accounts and transfer money.
                      We’ll save each step as you continue.
                    </p>
                    <Details fields={["name", "email"]} data={user} />
                  </>
                ) : (
                  <>
                    {" "}
                    <h2 aria-live="polite">{titles[step]}</h2>
                    {step === 1 && (
                      <p>Choose the ID people will use to send you money.</p>
                    )}
                  </>
                )}
                {step === 0 && (
                  <Details fields={["name", "email"]} data={user} />
                )}
                {(step === 0 || step === 1) && (
                  <Fields
                    fields={fields}
                    values={values}
                    setValues={change}
                    submitted={submitted}
                  />
                )}
                {step === 1 && (
                  <small
                    aria-live="polite"
                    className={
                      blocked ||
                      availability.available === false ||
                      availability.retry
                        ? "invalid"
                        : availability.available
                          ? "valid"
                          : ""
                    }
                  >
                    {blocked
                      ? "Already taken. Try another ID."
                      : availability.message ||
                        "The @vaultora suffix is added automatically."}{" "}
                    {availability.retry && (
                      <button
                        type="button"
                        className="accent"
                        onClick={availability.retry}
                      >
                        Retry
                      </button>
                    )}
                  </small>
                )}
                {reviewing && (
                  <>
                    {[
                      ["Personal details", ["name", "email", ...personal]],
                      ["Professional details", work],
                      ["Vaultora ID", ["vaultoraId"]],
                    ].map(([label, keys], i) => (
                      <section className="reviewBlock" key={label}>
                        <div className="row">
                          <strong>{label}</strong>
                          <button
                            className="accent"
                            type="button"
                            aria-label={"Edit " + label}
                            onClick={() => go(i ? 1 : 0)}
                          >
                            Edit
                          </button>
                        </div>
                        <Details
                          fields={keys}
                          data={{
                            ...profile,
                            name: user.name,
                            email: user.email,
                          }}
                        />
                      </section>
                    ))}
                    <p>By confirming, you agree these details are accurate.</p>
                  </>
                )}
                {step === 3 ? (
                  <>
                    <CircleCheck className="success-mark" />
                    <Details
                      fields={["customerId", "vaultoraId"].filter(
                        (k) => profile[k],
                      )}
                      data={profile}
                    />
                    <button
                      type="button"
                      className="btn"
                      onClick={() => navigate("/accounts", { replace: true })}
                    >
                      Go to Accounts
                    </button>
                  </>
                ) : (
                  <>
                    {error && <small role="alert">{error}</small>}
                    <div className="flex gap-3 mt-2">
                      {step > 0 && (
                        <button
                          className="btn secondary"
                          type="button"
                          onClick={() => go(step - 1)}
                        >
                          Previous
                        </button>
                      )}
                      <button
                        className="btn grow"
                        disabled={
                          busy || (step === 1 && !availability.available)
                        }
                      >
                        {busy
                          ? "Saving…"
                          : step === -1
                            ? "Get started"
                            : reviewing
                              ? "Confirm & complete"
                              : "Continue"}
                        <ArrowRight />
                      </button>
                    </div>
                    <div className="row">
                      <button
                        type="button"
                        className="accent"
                        onClick={() => {
                          defer();
                          navigate("/accounts", { replace: true });
                        }}
                      >
                        Complete Later
                      </button>
                      <small role="status">
                        {busy
                          ? "Saving…"
                          : saved
                            ? "✓ Saved"
                            : step >= 0
                              ? "Only saved steps will be kept"
                              : ""}
                      </small>
                    </div>
                  </>
                )}
              </fieldset>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

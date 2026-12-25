import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LockKeyhole, Mail, ShieldCheck, CircleCheck } from "lucide-react";
import { toast } from "sonner";
import { Field } from "./Public";
import { Brand, Toggle, Notice } from "./ui";
import { useSession } from "./store";
import {
  changePassword,
  forgotPassword,
  resetPassword,
  errorText,
} from "./api";

export function PasswordForm({ reset, onSuccess }) {
  const [values, set] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const { oldPassword, newPassword, confirmPassword } = values;
  const long = newPassword.length >= 6;
  const same = !reset && oldPassword && oldPassword === newPassword;
  const mismatch = confirmPassword !== newPassword;
  const ready = long && !same && !mismatch && (reset || oldPassword);
  const strength = !long
    ? 0
    : 1 + Number(newPassword.length >= 10) + Number(newPassword.length >= 14);
  function field(name, label) {
    return (
      <Field
        {...{ name, label }}
        icon={LockKeyhole}
        type="password"
        autoComplete={
          name === "oldPassword" ? "current-password" : "new-password"
        }
        value={values[name]}
        onChange={(e) => {
          set({ ...values, [name]: e.target.value });
          fail("");
        }}
      />
    );
  }
  async function submit(e) {
    e.preventDefault();
    if (!ready || busy) return;
    wait(true);
    fail("");
    try {
      if (reset) {
        await resetPassword({ ...reset, newPassword, confirmPassword });
        onSuccess();
      } else {
        await changePassword(values);
        useSession.getState().clear();
        toast.success("Password changed. Sign in again.");
      }
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      {!reset && field("oldPassword", "Current password")}
      {field("newPassword", "New password")}
      <div className="strength">
        <meter
          aria-label="Password strength"
          min="0"
          max="3"
          value={strength}
        />
        <small aria-live="polite">
          {long
            ? ["", "Minimum met", "Good length", "Strong length"][strength]
            : "At least 6 characters"}
          {same ? " · Choose a different password" : ""}
        </small>
      </div>
      {field("confirmPassword", "Confirm new password")}
      {confirmPassword && mismatch && (
        <small role="alert">Passwords don’t match.</small>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={busy || !ready}>
        {busy ? "Saving…" : reset ? "Reset password" : "Change password"}
      </button>
    </form>
  );
}

export function Recovery() {
  const [step, go] = useState(0),
    [email, setEmail] = useState(""),
    [otp, setOtp] = useState("");
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [seconds, tick] = useState(0);
  useEffect(() => {
    if (seconds) {
      const timer = setTimeout(() => tick(seconds - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [seconds]);
  async function send(e) {
    e.preventDefault();
    if (busy || seconds) return;
    wait(true);
    fail("");
    try {
      await forgotPassword(email.trim().toLowerCase());
      tick(60);
      setOtp("");
      go(1);
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="public auth-page">
      <header>
        <Brand />
        <Toggle />
      </header>
      <section className="recovery">
        <div className="panel stack">
          <i>{step === 3 ? <CircleCheck /> : <ShieldCheck />}</i>
          <h2>
            {
              [
                "Forgot password?",
                "Enter your code",
                "Choose a password",
                "Password reset",
              ][step]
            }
          </h2>
          {step === 0 && (
            <form className="stack" onSubmit={send}>
              <p>Enter your registered email to request a reset code.</p>
              <Field
                name="email"
                label="Email address"
                icon={Mail}
                type="email"
                autoComplete="email"
                value={email}
                disabled={busy}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button className="btn" disabled={busy || seconds > 0}>
                {busy
                  ? "Requesting…"
                  : seconds
                    ? "Try again in " + seconds + "s"
                    : "Send code"}
              </button>
            </form>
          )}
          {step === 1 && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                if (otp.length === 6 && !busy) {
                  fail("");
                  go(2);
                }
              }}
            >
              <p>
                If an account exists for {email}, a code will arrive shortly. It
                expires in five minutes.
              </p>
              <label htmlFor="reset-code">Six-digit code</label>
              <input
                className="digits"
                id="reset-code"
                autoFocus
                required
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                inputMode="numeric"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                }
              />
              <small>
                Your code will be verified when you submit your new password.
              </small>
              <button className="btn" disabled={busy || otp.length !== 6}>
                Continue
              </button>
              <div className="row">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    go(0);
                    setOtp("");
                    fail("");
                  }}
                >
                  Change email
                </button>
                <button
                  className="accent"
                  type="button"
                  disabled={busy || seconds > 0}
                  onClick={send}
                >
                  {seconds ? "Resend in " + seconds + "s" : "Resend code"}
                </button>
              </div>
            </form>
          )}
          {step === 2 && (
            <>
              <PasswordForm
                reset={{ email: email.trim().toLowerCase(), otp }}
                onSuccess={() => {
                  setOtp("");
                  go(3);
                }}
              />
              <button className="accent" onClick={() => go(1)}>
                Edit or resend code
              </button>
            </>
          )}
          {step === 3 && <p>Sign in with your new password.</p>}
          {error && <p role="alert">{error}</p>}
          <Link
            className={step === 3 ? "btn" : "accent text-center"}
            to="/login"
          >
            Back to sign in
          </Link>
        </div>
      </section>
      <footer>
        <Notice />
      </footer>
    </div>
  );
}

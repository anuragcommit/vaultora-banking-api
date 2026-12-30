import { Link, useNavigate, useMatch } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Mail,
  Eye,
  EyeOff,
  User,
  LockKeyhole,
} from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { Brand, ThemeToggle, Footer } from "./ui";
import "./access.css";
import { Constellation } from "./Landing";
import { lazy, Suspense } from "react";
const Vaulty = lazy(() =>
  import("./Vaulty").catch(() => ({ default: () => null })),
);
import { login, register, sendOtp, errorText } from "./api";
import { useSession } from "./store";
export function Field({
  name,
  label,
  type = "text",
  icon: Icon,
  autoComplete,
  onVisibility,
  ...props
}) {
  const [visible, set] = useState(false);
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <div className="field">
        <Icon />
        <input
          {...props}
          id={name}
          name={name}
          type={visible ? "text" : type}
          required
          autoComplete={autoComplete}
          minLength={autoComplete === "new-password" ? 6 : undefined}
        />
        {type === "password" && (
          <button
            className="icon"
            type="button"
            aria-label={
              (visible ? "Hide " : "Show ") +
              (name === "confirm" ? "Confirm password" : label)
            }
            onClick={() => {
              set(!visible);
              onVisibility?.(!visible);
            }}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </div>
  );
}
export default function Auth() {
  const commands = useRef(null);
  const signup = !!useMatch("/register");
  const [shown, show] = useState(signup),
    [mood, react] = useState("idle"),
    [moving, move] = useState(false);
  useEffect(() => {
    if (shown === signup) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    move(!reduced);
    const id = setTimeout(
      () => {
        show(signup);
        react("idle");
      },
      reduced ? 0 : 220,
    );
    return () => clearTimeout(id);
  }, [signup, shown]);
  useEffect(() => {
    const id = setTimeout(() => move(false), 600);
    return () => clearTimeout(id);
  }, [signup]);
  return (
    <div className={"public auth-page access" + (signup ? " joining" : "")}>
      <header>
        <Brand />
        <ThemeToggle />
      </header>
      <section className="auth">
        <div className="access-brand">
          <div className="signature" aria-hidden="true">
            <Constellation />
          </div>
          <h2 className={shown !== signup ? "leaving" : ""} key={shown}>
            {shown ? "Make Vaultora" : "Your money."}
            <br />
            {shown ? "yours." : "Your control."}
          </h2>
        </div>
        <div className="form-side" inert={moving || shown !== signup}>
          <div className="form-frame">
            <Suspense fallback={null}>
              <Vaulty commands={commands} mood={mood} signup={shown} />
            </Suspense>
            <Credentials
              commands={commands}
              key={shown}
              signup={shown}
              react={react}
              leaving={shown !== signup}
            />
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
function Credentials({ signup, react, leaving, commands }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const navigate = useNavigate(),
    signIn = useSession((s) => s.signIn);
  const [match, setMatch] = useState(null);
  const [sentTo, setSentTo] = useState("");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function requestCode(email) {
    setBusy(true);
    setError("");
    try {
      const result = await sendOtp(email);
      setSentTo(email);
      react("otp");
      setSeconds(result.data.resendAfter);
      toast.success(result.message);
    } catch (err) {
      react("error");
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const { name, email, password, confirm, otp } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    if (signup && !name.trim()) return setError("Please enter your name.");
    if (signup && confirm !== password)
      return setError("Passwords do not match.");
    const credentials = { email: email.trim().toLowerCase(), password };
    if (signup && sentTo !== credentials.email)
      return requestCode(credentials.email);
    setBusy(true);
    setError("");
    try {
      const result = signup
        ? await register({ ...credentials, otp, name: name.trim() })
        : await login(credentials);
      if (!signup) signIn(result.data);
      toast.success(result.message);
      navigate(signup ? "/login" : "/accounts", { replace: true });
    } catch (err) {
      if (
        !signup &&
        err.response?.status === 401 &&
        err.response.data?.message === "Invalid credentials"
      ) {
        commands.current?.();
      } else react("error");
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className={leaving ? "grid leaving" : "grid"}
      onFocus={(e) => {
        if (e.target.tagName === "INPUT")
          react(
            e.target.type === "password"
              ? "cover"
              : e.target.name === "email"
                ? "email"
                : e.target.name === "otp"
                  ? "otp"
                  : e.target.autocomplete?.includes("password")
                    ? "away"
                    : "idle",
          );
      }}
      onBlur={() => react(sentTo ? "otp" : "idle")}
      onInvalid={() => react("error")}
      onSubmit={submit}
      onChange={(e) => {
        if (signup && ["confirm", "password"].includes(e.target.name)) {
          const { confirm, password } = e.currentTarget.elements;
          setMatch(confirm.value ? confirm.value === password.value : null);
        }
        if (e.target.name === "email") {
          setSentTo("");
        }
      }}
    >
      <span className="entryTag">
        {signup ? "New to Vaultora" : "Vaultora banking"}
      </span>
      <h2>{signup ? "Create your profile" : "Welcome back"}</h2>
      <p>
        {signup
          ? "Enter your details, then verify your email."
          : "Sign in to continue to Vaultora."}
      </p>
      {signup && (
        <div
          data-verified={!!sentTo}
          className="access-step"
          aria-live="polite"
        >
          {sentTo
            ? "Step 2 of 2 · Verify email"
            : "Step 1 of 2 · Profile details"}
        </div>
      )}
      <fieldset hidden={!!sentTo}>
        {signup && (
          <Field
            name="name"
            label="Full name"
            icon={User}
            autoComplete="name"
          />
        )}
        <Field
          name="email"
          label="Email address"
          type="email"
          icon={Mail}
          autoComplete="email"
        />
        <Field
          name="password"
          label={signup ? "Password (6+ characters)" : "Password"}
          type="password"
          onVisibility={(visible) => react(visible ? "away" : "cover")}
          icon={LockKeyhole}
          autoComplete={signup ? "new-password" : "current-password"}
        />
        {signup && (
          <Field
            name="confirm"
            label={
              <>
                Confirm password{" "}
                <small
                  aria-live="polite"
                  style={{ color: match ? "var(--credit)" : "var(--debit)" }}
                >
                  {match === null
                    ? ""
                    : match
                      ? "✓ Matched"
                      : "Check both passwords"}
                </small>
              </>
            }
            type="password"
            onVisibility={(visible) => react(visible ? "away" : "cover")}
            icon={LockKeyhole}
            autoComplete="new-password"
          />
        )}
      </fieldset>
      {signup && sentTo && (
        <div className="verify-step">
          <p>
            Enter the code sent to <strong>{sentTo}</strong>.{" "}
            <button
              className="accent"
              type="button"
              disabled={busy}
              onClick={() => {
                setSentTo("");
                setError("");
              }}
            >
              Edit details
            </button>
          </p>
          <div className="flex justify-between">
            <label htmlFor="otp">Email code (5 min)</label>
            <button
              type="button"
              className="accent text-sm"
              disabled={busy || seconds > 0}
              onClick={() => requestCode(sentTo)}
            >
              {seconds ? "Resend in " + seconds + "s" : "Resend code"}
            </button>
          </div>
          <div className="field">
            <ShieldCheck />
            <input
              id="otp"
              name="otp"
              required
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              onInput={(e) => {
                e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
              }}
              placeholder="6-digit code"
            />
          </div>
        </div>
      )}
      {!signup && (
        <Link to="/forgot-password" className="accent justify-self-end">
          Forgot password?
        </Link>
      )}
      {error && <div role="alert">{error}</div>}
      <button className="btn" disabled={busy}>
        {busy
          ? "Please wait…"
          : signup
            ? sentTo
              ? "Create profile"
              : "Send OTP"
            : "Sign in"}
        <ArrowRight />
      </button>
      <p className="text-center">
        {signup ? "Already registered?" : "New to Vaultora?"}{" "}
        <Link className="accent" to={signup ? "/login" : "/register"}>
          {signup ? "Sign in" : "Create profile"}
        </Link>
      </p>
    </form>
  );
}

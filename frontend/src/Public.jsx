import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Mail,
  Eye,
  EyeOff,
  User,
  LockKeyhole,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Brand, Toggle, Notice } from "./ui";
import Art from "./Art";
import { login, register, sendOtp, errorText } from "./api";
import { useSession } from "./store";
export function Field({
  name,
  label,
  type = "text",
  icon: Icon,
  autoComplete,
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
            aria-label={(visible ? "Hide " : "Show ") + label}
            onClick={() => set(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </div>
  );
}
export default function Auth({ signup = false }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const navigate = useNavigate(),
    signIn = useSession((s) => s.signIn);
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
      setSeconds(result.data.resendAfter);
      toast.success(result.message);
    } catch (err) {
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
      navigate(signup ? "/login" : "/dashboard", { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="public auth-page">
      <header>
        <Brand />
        <Toggle />
      </header>
      <section className="auth">
        <div className="hidden lg:block">
          <Art />
        </div>
        <form
          className="panel grid gap-4"
          onSubmit={submit}
          onChange={(e) => {
            if (e.target.name === "email") setSentTo("");
          }}
        >
          <h2>{signup ? "Create your profile" : "Welcome back"}</h2>
          <p>
            {signup
              ? "Register to start using Vaultura."
              : "Sign in to your Vaultura dashboard."}
          </p>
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
            icon={LockKeyhole}
            autoComplete={signup ? "new-password" : "current-password"}
          />
          {signup && (
            <Field
              name="confirm"
              label="Confirm password"
              type="password"
              icon={LockKeyhole}
              autoComplete="new-password"
            />
          )}
          {signup && sentTo && (
            <div>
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
                  maxLength={6}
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
                  ? "Register"
                  : "Send OTP"
                : "Sign in"}
            <ArrowRight />
          </button>
          <p className="text-center">
            {signup ? "Already registered?" : "New to Vaultura?"}{" "}
            <Link className="accent" to={signup ? "/login" : "/register"}>
              {signup ? "Sign in" : "Create profile"}
            </Link>
          </p>
        </form>
      </section>
      <footer>
        <Notice />
      </footer>
    </div>
  );
}

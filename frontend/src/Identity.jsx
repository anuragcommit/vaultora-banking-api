import { Details, Profession } from "./ProfileFields";
import { createPortal } from "react-dom";
import { useRef, useState } from "react";
import { PasswordForm } from "./Security";
import { Link, useOutletContext } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Copy,
  LogOut,
  KeyRound,
  X,
  Wallet,
  Palette,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { logout, saveProfile, errorText } from "./api";
import { useDisplay, useSession } from "./store";

export const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

export function Identifier({ id, reference = false }) {
  const privateMode = useOutletContext();
  const mask = useDisplay((s) => s.mask);
  const [shown, reveal] = useState(() => !mask && id?.startsWith?.("VLT"));
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      toast.success("Copied");
    } catch {
      toast.error("Select and copy the identifier manually.");
    }
  }
  if (typeof id !== "string" || !id.trim())
    return (
      <small>
        {reference ? "Reference unavailable" : "Account number unavailable"}
      </small>
    );
  const number = id.startsWith("VLT");
  const label = number ? "account number" : "account ID";
  if (privateMode) return <code>••••••••</code>;
  if (number && id.includes("*")) return <code>{id}</code>;
  return (
    <div className="identifier">
      <code>
        {shown || reference
          ? number
            ? id.match(/.{1,4}/g).join(" ")
            : id
          : (number ? "VLT• •••• •••• " : "•••• ") + id.slice(-4)}
      </code>
      {!reference && (
        <button
          type="button"
          aria-label={(shown ? "Hide " : "Reveal ") + label}
          onClick={() => reveal(!shown)}
        >
          {shown ? <EyeOff /> : <Eye />}
        </button>
      )}
      <button
        type="button"
        aria-label={reference ? "Copy reference" : "Copy " + label}
        onClick={copy}
      >
        <Copy />
      </button>
    </div>
  );
}

export function SignOut() {
  const dialog = useRef(null);
  const [busy, wait] = useState(false);
  async function confirm() {
    if (busy) return;
    wait(true);
    try {
      await logout();
      useSession.getState().clear();
      toast.success("Signed out");
    } catch (err) {
      if (err.response?.status !== 401)
        toast.error("Could not sign out. Try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="exit"
        onClick={() => {
          dialog.current.showModal();
        }}
      >
        <LogOut />
        Logout
      </button>
      {createPortal(
        <dialog
          className="panel"
          ref={dialog}
          aria-label="Sign out"
          onCancel={(e) => busy && e.preventDefault()}
        >
          <h3>Sign out of Vaultora?</h3>
          <p className="my-4">
            Save any receipts you need. Your accounts will be available when you
            sign back in.
          </p>
          <div className="row">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => dialog.current.close()}
            >
              Cancel
            </button>
            <button className="btn" disabled={busy} onClick={confirm}>
              {busy ? "Signing out…" : "Confirm sign out"}
            </button>
          </div>
        </dialog>,
        document.querySelector(".app"),
      )}
    </>
  );
}

export function PasswordAction() {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="action-row"
        onClick={() => {
          setOpen(true);
          dialog.current.showModal();
        }}
      >
        <KeyRound />
        Change password
        <ChevronRight />
      </button>
      <dialog
        className="panel password-dialog"
        ref={dialog}
        aria-labelledby="password-heading"
        onClose={() => setOpen(false)}
      >
        {open && (
          <div className="stack">
            <div className="row">
              <h3 id="password-heading">Change password</h3>
              <button
                className="icon"
                aria-label="Close"
                onClick={() => dialog.current.close()}
              >
                <X />
              </button>
            </div>
            <p>Sign in again after changing your password.</p>
            <PasswordForm />
          </div>
        )}
      </dialog>
    </>
  );
}

export function Profile() {
  const { user, profile, update, accounts, accountState } = useSession(),
    privacy = useOutletContext();
  const [editing, edit] = useState(false),
    [name, set] = useState(user.name),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function save(e) {
    e.preventDefault();
    if (busy || !name.trim()) return;
    wait(true);
    fail("");
    try {
      const { data } = await saveProfile(name.trim());
      update(data);
      edit(false);
      toast.success("Profile saved");
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }
  const readableStatus = (value) =>
    typeof value === "string" && value
      ? value.toLowerCase().replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())
      : "—";
  const maskedMobile =
    !privacy && profile.mobileNumber
      ? "••••••" + String(profile.mobileNumber).slice(-4)
      : profile.mobileNumber;
  return (
    <div className="customer-profile settings profile-page">
      <div className="stack">
        <section className="panel stack profile">
          <div className="row profile-hero">
            <div className="flex items-center gap-3 min-w-0">
              <span className="avatar profile-avatar">
                {privacy ? "•" : initials(user.name)}
              </span>
              <div className="min-w-0">
                <h2>{privacy ? "••••" : user.name}</h2>
                <p className="muted-note text-sm truncate">
                  {privacy ? "••••" : profile.vaultoraId || user.email}
                </p>
              </div>
            </div>
            <span
              className="badge"
              data-status={profile.profileStatus === "COMPLETED" ? "ACTIVE" : undefined}
            >
              {readableStatus(profile.profileStatus)}
            </span>
          </div>
          {profile.profileStatus !== "COMPLETED" && (
            <Link className="btn compact-btn w-fit" to="/onboarding">
              Complete Profile
            </Link>
          )}
          <div className="profile-section-head">
            <h3>Personal information</h3>
            {!privacy && !editing && (
              <button
                className="btn-link"
                onClick={() => {
                  set(user.name);
                  fail("");
                  edit(true);
                }}
              >
                Edit
              </button>
            )}
          </div>
          {editing && !privacy ? (
            <form className="stack" onSubmit={save}>
              <div className="field-group">
                <label className="stack-label" htmlFor="name">
                  Full name <span className="edit-tag">Editable</span>
                  <div className="field">
                    <input
                      id="name"
                      autoFocus
                      value={name}
                      disabled={busy}
                      onChange={(e) => set(e.target.value)}
                      required
                    />
                  </div>
                </label>
                {!name.trim() && <small role="alert">Enter your name.</small>}
              </div>
              <div className="readonly-note">
                <small>
                  Email, mobile number, date of birth, gender and nationality are
                  verified read-only fields.
                </small>
              </div>
              {error && <p role="alert">{error}</p>}
              <div className="row dialog-actions">
                <button
                  className="btn secondary compact-btn"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    set(user.name);
                    fail("");
                    edit(false);
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn compact-btn"
                  disabled={busy || !name.trim() || name.trim() === user.name}
                >
                  {busy ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          ) : (
            <dl className="personal-dl">
              <dt>Member since</dt>
              <dd>
                {privacy
                  ? "••••"
                  : user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                        dateStyle: "medium",
                        timeZone: "Asia/Kolkata",
                      })
                    : "Unavailable"}
              </dd>
              <dt>Registered email</dt>
              <dd>{privacy ? "••••" : user.email || "—"}</dd>
              <dt>Mobile number</dt>
              <dd>{privacy ? "••••" : maskedMobile || "—"}</dd>
              <dt>Date of birth</dt>
              <dd>{privacy ? "••••" : profile.dateOfBirth?.slice(0, 10) || "—"}</dd>
              <dt>Gender</dt>
              <dd>{privacy ? "••••" : readableStatus(profile.gender)}</dd>
              <dt>Nationality</dt>
              <dd>{privacy ? "••••" : profile.nationality || "—"}</dd>
            </dl>
          )}
        </section>
      </div>
      <div className="stack">
        <Profession privacy={privacy} />
        <section className="panel stack">
          <h3>Banking information</h3>
          <Details
            fields={["customerId", "vaultoraId", "profileStatus"]}
            data={profile}
            privacy={privacy}
          />
          <div className="linked-accounts-block">
            <h4 className="profile-subhead">Linked accounts</h4>
            {accounts.map((a) => (
              <div className="row linked-account-row" key={a.accountId}>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <b>{readableStatus(a.accountType)}</b>
                    {a.isPrimary && (
                      <span className="badge primary-status-badge">Primary</span>
                    )}
                  </div>
                  <p className="tabular-nums">
                    {privacy
                      ? "••••"
                      : a.accountNumber
                        ? "•••• " + a.accountNumber.slice(-4)
                        : "Number unavailable"}
                  </p>
                </div>
                <small className="badge" data-status={a.status}>
                  {readableStatus(a.status)}
                </small>
              </div>
            ))}
            {!accounts.length && (
              <p className="muted-note text-sm">
                {accountState === "ready"
                  ? "No linked accounts yet."
                  : accountState === "error"
                    ? "Accounts unavailable."
                    : "Loading accounts…"}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

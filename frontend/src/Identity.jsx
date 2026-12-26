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
  const { user, update, accounts, accountState } = useSession(),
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
  return (
    <div className="customer-profile settings">
      <section className="panel stack profile">
        <div className="row">
          <h2>Profile</h2>
          <span className="avatar">{privacy ? "•" : initials(user.name)}</span>
        </div>
        <div className="profile-progress">
          <p>
            Profile basics · {[user.name, user.email].filter(Boolean).length} of
            2 available fields
          </p>
          <progress
            max="2"
            value={[user.name, user.email].filter(Boolean).length}
          />
        </div>
        <button disabled className="soon">
          Change photo · Coming soon
        </button>
        <h3>Personal information</h3>
        {editing && !privacy ? (
          <form className="stack" onSubmit={save}>
            <label htmlFor="name">Full name</label>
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
            {!name.trim() && <small role="alert">Enter your name.</small>}
            {error && <p role="alert">{error}</p>}
            <div className="row">
              <button
                className="btn secondary"
                type="button"
                disabled={busy}
                onClick={() => edit(false)}
              >
                Cancel
              </button>
              <button
                className="btn"
                disabled={busy || !name.trim() || name.trim() === user.name}
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        ) : (
          <div className="row">
            <strong>{privacy ? "••••" : user.name}</strong>
            {!privacy && (
              <button
                className="accent"
                onClick={() => {
                  set(user.name);
                  fail("");
                  edit(true);
                }}
              >
                Edit name
              </button>
            )}
          </div>
        )}

        <dl>
          <dt>Date of birth</dt>
          <dd>Unavailable</dd>
          <dt>Gender</dt>
          <dd>Unavailable</dd>
          <dt>Member since</dt>
          <dd>
            {privacy
              ? "••••"
              : user.createdAt
                ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                    dateStyle: "long",
                    timeZone: "Asia/Kolkata",
                  })
                : "Unavailable"}
          </dd>
          <dt>Verification</dt>
          <dd>Status unavailable</dd>
        </dl>
        <h3>Vaultora ID</h3>
        <p>
          Coming soon. Your personal handle will help others identify you within
          Vaultora.
        </p>
        <dl>
          <dt>Customer ID</dt>
          <dd>Unavailable</dd>
        </dl>
        <div className="row">
          <button className="soon" disabled>
            Edit ID · Coming soon
          </button>
          <button className="soon" disabled>
            Copy ID
          </button>
        </div>
      </section>
      <div className="stack">
        <section className="panel stack">
          <h3>Contact information</h3>
          <dl>
            <dt>Registered email</dt>
            <dd>{privacy ? "••••" : user.email || "Unavailable"}</dd>
            <dt>Email verification</dt>
            <dd>Status unavailable</dd>
            <dt>Mobile number</dt>
            <dd>Unavailable</dd>
            <dt>Mobile verification</dt>
            <dd>Status unavailable</dd>
          </dl>
        </section>
        <section className="panel stack">
          <h3>Addresses</h3>
          <p>
            Current and permanent addresses, city, state and PIN code are
            unavailable.
          </p>
        </section>
        <section className="panel stack">
          <h3>Linked accounts</h3>
          {accounts.map((a) => (
            <div className="row" key={a.accountId}>
              <div>
                <b>{a.accountType}</b> {a.isPrimary && "· Primary"}
                <p>
                  {privacy
                    ? "••••"
                    : a.accountNumber
                      ? "•••• " + a.accountNumber.slice(-4)
                      : "Number unavailable"}
                </p>
              </div>
              <small className="badge" data-status={a.status}>
                {a.status}
              </small>
            </div>
          ))}
          {!accounts.length && (
            <p>
              {accountState === "ready"
                ? "No linked accounts yet."
                : accountState === "error"
                  ? "Accounts unavailable."
                  : "Loading accounts…"}
            </p>
          )}
        </section>
        <section className="panel profile-links">
          <h3>Manage your profile</h3>
          <Link className="action-row" to="/accounts">
            <Wallet />
            My accounts
            <ChevronRight />
          </Link>
          <Link className="action-row" to="/settings">
            <Palette />
            Settings
            <ChevronRight />
          </Link>
          <PasswordAction />
        </section>
      </div>
    </div>
  );
}

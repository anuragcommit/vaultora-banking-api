import { createPortal } from "react-dom";
import { useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Eye, EyeOff, Copy, LogOut } from "lucide-react";
import { toast } from "sonner";
import { logout, saveProfile, errorText } from "./api";
import { useSession } from "./store";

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
  const [shown, reveal] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      toast.success("Copied");
    } catch {
      toast.error("Select and copy the identifier manually.");
    }
  }
  if (privateMode) return <code>••••••••</code>;
  return (
    <div className="identifier">
      <code>{shown || reference ? id : "•••• " + id.slice(-4)}</code>
      {!reference && (
        <button
          aria-label={shown ? "Hide account ID" : "Reveal account ID"}
          onClick={() => reveal(!shown)}
        >
          {shown ? <EyeOff /> : <Eye />}
        </button>
      )}
      <button
        aria-label={reference ? "Copy reference" : "Copy account ID"}
        onClick={copy}
      >
        <Copy />
      </button>
    </div>
  );
}

export function SignOut({ menu }) {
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
          menu.current.open = false;
          dialog.current.showModal();
        }}
      >
        <LogOut />
        Sign out
      </button>
      {createPortal(
        <dialog
          className="panel"
          ref={dialog}
          aria-label="Sign out"
          onCancel={(e) => busy && e.preventDefault()}
        >
          <h3>Sign out of Vaultura?</h3>
          <p className="my-4">
            Save any account IDs or receipts you need. This session’s list will
            be cleared.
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

export function Profile() {
  const { user, update } = useSession(),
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
    <section className="panel stack profile">
      <div className="row">
        <h2>Profile</h2>
        <span className="avatar">{privacy ? "•" : initials(user.name)}</span>
      </div>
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
      {Object.entries({
        "Registered email": user.email,
        "User ID": user.userId,
        Joined:
          user.createdAt &&
          new Date(user.createdAt).toLocaleDateString("en-IN", {
            dateStyle: "long",
          }),
      }).map(
        ([k, v]) =>
          v && (
            <div key={k}>
              <p>{k}</p>
              {privacy ? "••••" : v}
            </div>
          ),
      )}
    </section>
  );
}

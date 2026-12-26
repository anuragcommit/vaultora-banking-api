import { Link } from "react-router-dom";
import { Sun, Moon } from "lucide-react";
import { useDark, useTheme } from "./store";
export function Brand({ to = "/" }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 text-2xl font-bold tracking-tight"
    >
      <img width="35" height="35" src="/mark.svg" alt="" />
      Vaultora
    </Link>
  );
}
export function Toggle() {
  const dark = useDark(),
    set = useTheme((s) => s.setMode);
  return (
    <button
      className="theme-switch"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={() => set(dark ? "light" : "dark")}
    >
      <span>
        {dark ? <Moon fill="currentColor" /> : <Sun fill="currentColor" />}
      </span>
    </button>
  );
}
export function Footer({ children }) {
  return (
    <footer className="site-footer">
      {children}
      <small>Educational banking simulation · No real funds involved</small>
    </footer>
  );
}

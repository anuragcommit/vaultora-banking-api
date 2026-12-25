import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  Outlet,
  Navigate,
} from "react-router-dom";
import { Landing } from "./Landing";
import { lazy, Suspense, useEffect, useState } from "react";

const Recovery = lazy(() =>
  import("./Security").then((m) => ({ default: m.Recovery })),
);
const Payments = lazy(() => import("./Payments"));
const Auth = lazy(() => import("./Public"));
const Notifications = lazy(() =>
  import("sonner").then((m) => ({ default: m.Toaster })),
);
const bankPage = (name) =>
  lazy(async () => ({ default: (await import("./Bank"))[name] }));
const Bank = bankPage("Bank"),
  Accounts = bankPage("Accounts"),
  Activity = bankPage("Activity"),
  Profile = bankPage("Profile"),
  Preferences = bankPage("Preferences");
import { useDark, useSession } from "./store";

import "./styles.css";
const titles = {
  "/": "Digital Banking",
  "/dashboard": "Dashboard",
  "/accounts": "Accounts",
  "/transactions": "Activity",
  "/settings": "Settings",
  "/profile": "Profile",
  "/register": "Create account",
  "/forgot-password": "Reset password",
  "/transfer": "Transfer",
  "/funding": "Initial funding",
  "/login": "Sign in",
};

function Loading() {
  return (
    <main className="skeleton" role="status">
      Loading…
    </main>
  );
}

let pending;
function Protected() {
  const user = useSession((s) => s.user);
  const [state, setState] = useState(user ? "checked" : "loading");
  useEffect(() => {
    if (user || state !== "loading") return;
    let active = true;
    pending ??= import("./api")
      .then((m) => m.currentUser())
      .finally(() => {
        pending = null;
      });
    pending.then(
      ({ data }) => {
        if (active) {
          setState("checked");
          useSession.getState().signIn(data);
        }
      },
      (err) => {
        if (active)
          setState(err.response?.status === 401 ? "checked" : "error");
      },
    );
    return () => {
      active = false;
    };
  }, [user, state]);
  if (user) return <Outlet />;
  if (state === "checked") return <Navigate to="/login" replace />;
  if (state === "error")
    return (
      <main>
        <p role="alert">We couldn’t check your session.</p>
        <button className="btn mt-4" onClick={() => setState("loading")}>
          Try again
        </button>
      </main>
    );
  return <Loading />;
}
function App() {
  const location = useLocation(),
    dark = useDark(),
    user = useSession((s) => s.user);
  return (
    <div className={dark ? "app dark" : "app"}>
      <title>
        {(titles[location.pathname.toLowerCase().replace(/\/$/, "") || "/"] ||
          "Page not found") + " | Vaultura"}
      </title>
      {location.pathname !== "/" && (
        <Suspense fallback={null}>
          <Notifications
            offset={96}
            mobileOffset={{ bottom: 96, left: 16, right: 16 }}
            duration={2200}
            theme={dark ? "dark" : "light"}
          />
        </Suspense>
      )}
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route
            path="/forgot-password"
            element={user ? <Navigate to="/dashboard" replace /> : <Recovery />}
          />
          {["login", "register"].map((p) => (
            <Route
              key={p}
              path={p}
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Auth key={p} signup={p === "register"} />
                )
              }
            />
          ))}
          <Route element={<Protected />}>
            <Route element={<Bank />}>
              <Route path="dashboard" element={<Accounts home />} />
              <Route path="accounts" element={<Accounts />} />
              <Route path="transfer" element={<Payments key="transfer" />} />
              <Route
                path="funding"
                element={
                  user?.systemUser === true ? (
                    <Payments key="funding" funding />
                  ) : (
                    <Navigate to="/dashboard" replace />
                  )
                }
              />
              <Route path="transactions" element={<Activity />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Preferences />} />
            </Route>
          </Route>
          <Route
            path="*"
            element={
              <main>
                <h2>404 · Page not found</h2>
                <Link className="accent" to="/">
                  Back home
                </Link>
              </main>
            }
          />
        </Routes>
      </Suspense>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);

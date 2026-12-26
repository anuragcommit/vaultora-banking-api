import { createPortal } from "react-dom";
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
import { Landing, PublicShell } from "./Landing";
import { lazy, Suspense, useEffect, useState } from "react";

const Calculators = lazy(() => import("./Calculators"));
const About = lazy(() => import("./About"));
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
  "/about": "About Us",
  "/calculators": "Calculators",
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
function Protected({ publicPage = false }) {
  const user = useSession((s) => s.user);
  const [state, setState] = useState(
    user || (publicPage && !localStorage.getItem("vaultura:restore"))
      ? "checked"
      : "loading",
  );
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
        if (active) {
          if (err.response?.status === 401) useSession.getState().clear();
          setState(err.response?.status === 401 ? "checked" : "error");
        }
      },
    );
    return () => {
      active = false;
    };
  }, [user, state]);
  if (user)
    return publicPage ? <Navigate to="/accounts" replace /> : <Outlet />;
  if (publicPage && state === "checked") return <PublicShell />;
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
          "Page not found") + " | Vaultora"}
      </title>
      {!["/", "/about"].includes(location.pathname) &&
        createPortal(
          <Suspense fallback={null}>
            <Notifications
              position="bottom-center"
              style={{ zIndex: 2147483647 }}
              offset={22}
              mobileOffset={{ bottom: 96, left: 16, right: 16 }}
              duration={2200}
              theme={dark ? "dark" : "light"}
            />
          </Suspense>,
          document.body,
        )}
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<Protected key="public" publicPage />}>
            <Route path="/" element={<Landing />} />
            <Route path="/about" element={<About />} />
          </Route>
          <Route
            path="/forgot-password"
            element={user ? <Navigate to="/accounts" replace /> : <Recovery />}
          />
          <Route
            element={user ? <Navigate to="/accounts" replace /> : <Auth />}
          >
            <Route path="login" />
            <Route path="register" />
          </Route>
          <Route element={<Protected />}>
            <Route element={<Bank />}>
              <Route
                path="dashboard"
                element={<Navigate to="/accounts" replace />}
              />
              <Route path="calculators" element={<Calculators />} />
              <Route path="accounts" element={<Accounts />} />
              <Route path="transfer" element={<Payments key="transfer" />} />
              <Route
                path="funding"
                element={
                  user?.systemUser === true ? (
                    <Payments key="funding" funding />
                  ) : (
                    <Navigate to="/accounts" replace />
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

import VaultoraLogo from "./Art";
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
import { Component, lazy, Suspense, useEffect, useState } from "react";

const Calculators = lazy(() => import("./Calculators"));
const Learn = lazy(() => import("./Learn"));
const Demo = lazy(() => import("./Demo"));
const Info = lazy(() => import("./Info"));
const About = lazy(() => import("./About"));
const Recovery = lazy(() =>
  import("./Security").then((m) => ({ default: m.Recovery })),
);
const Onboarding = lazy(() => import("./Onboarding"));
const Payments = lazy(() => import("./Payments"));
const Auth = lazy(() => import("./Public"));
const Notifications = lazy(() =>
  import("sonner").then((m) => ({ default: m.Toaster })),
);
const bankPage = (name) =>
  lazy(async () => ({ default: (await import("./Bank"))[name] }));
const Bank = bankPage("Bank"),
  Accounts = bankPage("Accounts"),
  Favourites = bankPage("Favourites"),
  Activity = bankPage("Activity"),
  Profile = bankPage("Profile"),
  Preferences = bankPage("Preferences");
import { useDark, useSession } from "./store";

import "./styles.css";
const titles = {
  "/": "Digital Banking",
  "/about": "Our Story",
  "/demo": "Demo Mode",
  "/help": "Help",
  "/tools": "Financial calculators",
  "/contact": "Contact",
  "/privacy": "Privacy",
  "/terms": "Terms",
  "/security": "Security",
  "/learn": "Learning centre",
  "/calculators": "Calculators",
  "/onboarding": "Complete profile",
  "/accounts": "Accounts",
  "/favourites": "Favourites",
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
      <VaultoraLogo /> Loading…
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
          useSession.getState().signIn(data, true);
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
    return publicPage ? <Navigate to="/accounts" replace /> : <CustomerGate />;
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
function CustomerGate() {
  const { profile, setProfile, deferred } = useSession();
  const [failed, fail] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    if (profile || failed) return;
    let active = true;
    import("./api")
      .then((m) => m.getProfile())
      .then(({ data }) => {
        if (active) setProfile(data);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [profile, failed, setProfile]);
  if (failed)
    return (
      <main className="panel stack">
        <p role="alert">Couldn’t load your profile.</p>
        <button className="btn" onClick={() => fail(false)}>
          Try again
        </button>
      </main>
    );
  if (!profile) return <Loading />;
  if (
    !deferred &&
    profile.profileStatus !== "COMPLETED" &&
    !/^\/onboarding\/?$/i.test(pathname)
  )
    return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}
class PageBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main role="alert" className="panel stack">
          <VaultoraLogo />
          <h1>This page couldn’t load</h1>
          <p>
            If you were transferring funds, verify the outcome before starting
            another transfer.
          </p>
          <a href="/">Return to Vaultora</a>
        </main>
      );
    return this.props.children;
  }
}
function App() {
  const location = useLocation(),
    dark = useDark(),
    user = useSession((s) => s.user),
    complete = useSession((s) => s.profile?.profileStatus === "COMPLETED");
  const authPage = user ? <Navigate to="/accounts" replace /> : <Auth />;
  const path = location.pathname.toLowerCase().replace(/\/$/, "") || "/";
  const title = path.startsWith("/learn/")
    ? path.split("/").pop() + " · Learn"
    : titles[path];
  const publicPage =
    [
      "/",
      "/about",
      "/help",
      "/tools",
      "/security",
      "/contact",
      "/terms",
      "/privacy",
      "/learn",
    ].includes(path) || path.startsWith("/learn/");
  return (
    <div className="app">
      <title>{(title || "Page not found") + " | Vaultora"}</title>
      {!publicPage && <meta name="robots" content="noindex,nofollow" />}
      <meta
        property="og:title"
        content={(title || "Page not found") + " | Vaultora"}
      />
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
          <Route path="/demo" element={<Demo />} />
          <Route element={<Protected key="public" publicPage />}>
            <Route path="/" element={<Landing />} />
            {["help", "privacy", "terms", "security", "contact"].map((slug) => (
              <Route key={slug} path={"/" + slug} element={<Info />} />
            ))}
            <Route path="/learn/:slug?" element={<Learn />} />
            <Route
              path="/tools"
              element={
                <main className="wrap py-8">
                  <Calculators />
                </main>
              }
            />
            <Route path="/about" element={<About />} />
          </Route>
          <Route
            path="/forgot-password"
            element={user ? <Navigate to="/accounts" replace /> : <Recovery />}
          />
          <Route path="login" element={authPage} />
          <Route path="register" element={authPage} />
          <Route element={<Protected />}>
            <Route path="onboarding" element={<Onboarding />} />
            <Route element={<Bank />}>
              <Route
                path="dashboard"
                element={<Navigate to="/accounts" replace />}
              />
              <Route path="calculators" element={<Calculators />} />
              <Route path="accounts" element={<Accounts />} />
              <Route
                path="transfer"
                element={
                  complete ? (
                    <Payments key="transfer" />
                  ) : (
                    <section className="panel stack">
                      <h2>Complete your profile to transfer money</h2>
                      <Link className="btn" to="/onboarding">
                        Complete Profile
                      </Link>
                    </section>
                  )
                }
              />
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
              <Route path="favourites" element={<Favourites />} />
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
    <PageBoundary>
      <App />
    </PageBoundary>
  </BrowserRouter>,
);

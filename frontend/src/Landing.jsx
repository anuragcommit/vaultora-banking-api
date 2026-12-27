import photograph from "./assets/green_shirt.webp";
import Portrait from "./Portrait";
import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Menu, X, ArrowRight, ArrowDown, ArrowUpRight } from "lucide-react";
import { Brand, ThemeToggle, Footer } from "./ui";
import Art from "./Art";
import "./marketing.css";

const Story = lazy(() => import("./Story"));
const sections = [
  ["Features", "features"],
  ["Accounts", "types"],
  ["Calculators", "planning"],
];
export function Social() {
  return (
    <div className="social">
      <a
        href="https://github.com/anuragcommit"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 .7A11.6 11.6 0 0 0 8.3 23.3c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2 0 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.4-2.3 1.2-3.2-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11 11 0 0 1 6 0c2.2-1.5 3.2-1.2 3.2-1.2.7 1.6.3 2.9.2 3.2.8.9 1.2 1.9 1.2 3.2 0 4.5-2.8 5.5-5.4 5.8.5.4.9 1.2.9 2.4v3.1c0 .4.2.7.8.6A11.6 11.6 0 0 0 12 .7" />
        </svg>
        GitHub
      </a>
      <a
        href="https://www.linkedin.com/in/anuragsingh28"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M2 1h20q1 0 1 1v20q0 1-1 1H2q-1 0-1-1V2q0-1 1-1M5 9v10h3V9zm1.5-5a1.8 1.8 0 1 0 .01 3.6A1.8 1.8 0 0 0 6.5 4M10 9v10h3v-5.5c0-2.6 4-3.2 4 0V19h3v-6c0-5-5-5-7-2.5V9z"
          />
        </svg>
        LinkedIn
      </a>
    </div>
  );
}

export function PublicShell() {
  const [open, toggle] = useState(false);
  const { pathname, hash } = useLocation();
  useEffect(() => {
    toggle(false);
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  const links = (
    <>
      {sections.map(([name, id]) => (
        <Link key={id} to={"/#" + id}>
          {name}
        </Link>
      ))}
      <Link to="/about">About Us</Link>
    </>
  );
  return (
    <div className="marketing">
      <header
        className="mast"
        onKeyDown={(e) => {
          if (e.key === "Escape") toggle(false);
        }}
      >
        <div className="wrap bar">
          <Brand />
          <div
            className="site-links"
            role="navigation"
            aria-label="Public pages"
          >
            {links}
          </div>
          <div className="bar-actions">
            <ThemeToggle />
            <Link className="signin" to="/login">
              Sign in
            </Link>
            <Link className="btn" to="/register">
              Create account
            </Link>
            <button
              aria-label="Menu"
              aria-expanded={open}
              className="mobile-menu"
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {open && (
          <div className="menu-links" onClick={() => toggle(false)}>
            {links}
            <Link to="/login">Sign in</Link>
          </div>
        )}
      </header>
      <Outlet />
      <Footer>
        <div className="wrap foot">
          <Brand />
          <div className="site-links">{links}</div>
          <Social />
        </div>
      </Footer>
    </div>
  );
}

export function useAnchor() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
}

function Hero() {
  const ref = useRef(null);
  useEffect(() => {
    const scene = ref.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    function update() {
      frame = 0;
      const p = motion.matches
        ? 1
        : Math.min(
            1,
            Math.max(
              0,
              window.scrollY /
                Math.max(1, scene.offsetHeight - scene.firstChild.offsetHeight),
            ),
          );
      scene.style.setProperty("--p", p);
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    motion.addEventListener("change", scroll);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      motion.removeEventListener("change", scroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <section className="intro" ref={ref}>
      <div className="intro-stage">
        <div className="wrap intro-grid">
          <div className="intro-copy">
            <span className="kicker">The banking simulation</span>
            <h1>
              Your money.
              <br />
              <em>Your control.</em>
            </h1>
            <p>
              Open an INR account, send a simulated transfer and plan for
              tomorrow. Learn how banking works without using real money.
            </p>
            <div className="intro-actions">
              <Link to="/register" className="btn">
                Create account <ArrowRight />
              </Link>
              <Link to="/#features">
                Explore features <ArrowDown />
              </Link>
            </div>
          </div>
          <div className="signature" aria-hidden="true">
            <Constellation />
            <strong>Vaultora</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Landing() {
  return (
    <main className="marketing-main">
      <Hero />
      <Suspense
        fallback={
          <section className="story-loading" role="status">
            Loading Vaultora…
          </section>
        }
      >
        <Story />
      </Suspense>
    </main>
  );
}

export function Developer({ full = false }) {
  return (
    <section className={full ? "developer about-developer" : "developer"}>
      <div className="wrap split-story">
        <div>
          <span className="kicker">Behind Vaultora</span>
          <div className="developer-name">
            {!full && <Portrait />}
            <h2>Anurag Singh</h2>
          </div>
          <p>Backend Developer</p>
        </div>
        {full && (
          <svg
            className="developer-art"
            viewBox="0 0 1024 1536"
            role="img"
            aria-label="Anurag Singh"
          >
            <defs>
              <filter id="editorial-ink" colorInterpolationFilters="sRGB">
                <feColorMatrix values=".16 .48 .06 0 .02 .21 .63 .08 0 .09 .21 .63 .08 0 .15 -2 -7 -1 0 9.55" />
              </filter>
              <pattern
                id="newsprint"
                width="12"
                height="12"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="6" cy="6" r="2.8" fill="#041425" opacity=".4" />
              </pattern>
            </defs>
            <image
              href={photograph}
              width="1024"
              height="1536"
              filter="url(#editorial-ink)"
            />
            <rect width="100%" height="100%" fill="url(#newsprint)" />
          </svg>
        )}
        <div>
          <p>
            I'm a backend developer passionate about building reliable systems
            and solving real-world engineering problems. Vaultora is my
            exploration of how modern banking systems handle money, security and
            transactions behind the scenes.
          </p>
          <Social />
          {!full && (
            <Link className="text-link" to="/about">
              About the project <ArrowUpRight />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export function Constellation() {
  return (
    <div className="constellation">
      <Art />
      <svg viewBox="0 0 500 500" className="orbit">
        <g>
          {[0, 60, 120].map((a) => (
            <ellipse
              key={a}
              cx="250"
              cy="250"
              rx="200"
              ry="105"
              transform={"rotate(" + a + " 250 250)"}
              stroke="currentColor"
              opacity=".27"
              fill="none"
            />
          ))}
          {Array.from({ length: 42 }, (_, i) => {
            const a = i * 2.4,
              r = 130 + ((i * 37) % 77);
            return (
              <path
                key={i}
                transform={
                  "translate(" +
                  (250 + r * Math.cos(a)) +
                  " " +
                  (250 + r * Math.sin(a)) +
                  ") scale(" +
                  (i % 6 === 0 ? 1.35 : 0.28 + (i % 4) * 0.1) +
                  ")"
                }
                d="M0-7Q1-1 7 0Q1 1 0 7Q-1 1-7 0Q-1-1 0-7"
                fill="currentColor"
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}

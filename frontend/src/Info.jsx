import { Link, useLocation } from "react-router-dom";
import { Social } from "./Landing";
const pages = {
  help: [
    "Help",
    "Need a new code? Request one from the verification form and use the latest email. If you forgot your password, start recovery from Sign in.",
    "For a missing transfer response, use Retry on the same transfer. Check your receipt before sending again.",
  ],
  contact: [
    "Contact",
    "Reach Anurag Singh, the creator of Vaultora, through these public profiles. For an issue report, describe the screen, browser and steps. Leave out personal details, passwords and codes.",
  ],
  security: [
    "Security",
    "Vaultora uses email verification, protected passwords and cookie sessions. Review the recipient and amount before confirming. Sign out after using a shared device.",
    "Use a unique password. Never post verification codes or account details in an issue report.",
  ],
  privacy: [
    "Privacy",
    "Vaultora processes profile details, email verification, account records and simulated transfers. A session cookie supports sign-in. This browser stores display preferences and a session restoration hint.",
    "Guest demo records stay in page memory. Leaving the demo clears them. Retention periods, deletion procedures and contact policies need owner confirmation.",
  ],
  terms: [
    "Terms",
    "Use Vaultora to practise with simulated funds only. It provides no deposit, payment or investment services. Projections are examples and exclude costs unless specified.",
    "Use your own email. Keep credentials private and avoid entering real banking information. Usage conditions and dispute procedures await owner approval.",
  ],
};
export default function Info() {
  const key = useLocation().pathname.split("/")[1],
    [title, ...body] = pages[key];
  return (
    <main className="wrap prose">
      <h1>{title}</h1>
      {["privacy", "terms"].includes(key) && (
        <strong>Draft · Owner review required before publication</strong>
      )}
      {body.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {key === "contact" ? (
        <Social />
      ) : (
        <Link className="text-link" to="/contact">
          Contact the creator
        </Link>
      )}
      {key === "help" && (
        <Link className="text-link ml-4" to="/#faq">
          Frequently asked questions
        </Link>
      )}
    </main>
  );
}

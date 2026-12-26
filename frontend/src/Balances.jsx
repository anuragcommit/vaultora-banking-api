import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "./store";
import { getAccountBalance, getUserAccounts } from "./api";

export const validNumber = (value) =>
  typeof value === "string" && /^VLT[12]01\d{10}$/.test(value);
export const canSend = (a) =>
  a.status === "ACTIVE" &&
  ["SAVINGS", "CURRENT"].includes(a.accountType) &&
  validNumber(a.accountNumber);

export function formatBalance({ currency, balance }) {
  return balance.toLocaleString("en-IN", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  });
}
export function totals(accounts) {
  const sums = new Map();
  for (const { currency, balance } of accounts) {
    sums.set(currency, (sums.get(currency) ?? 0n) + BigInt(balance));
  }
  return Array.from(sums, ([currency, balance]) =>
    formatBalance({ currency, balance }),
  ).join(" · ");
}

export async function refreshAccounts({
  id,
  manual = false,
  force = false,
} = {}) {
  const state = useSession.getState();
  if (!state.user || (!force && state.accountRequest)) return;
  // A post-commit refresh supersedes any older read.
  const request = id ? getAccountBalance(id) : getUserAccounts();
  useSession.setState({ accountRequest: request, accountState: "loading" });
  try {
    const { data } = await request;
    if (useSession.getState().accountRequest !== request) return;
    const accounts = id
      ? state.accounts.map((a) => (a.accountId === id ? { ...a, ...data } : a))
      : data;
    useSession.setState({
      accounts,
      accountState: "ready",
      accountRequest: null,
    });
    if (manual) toast.success(id ? "Balance refreshed" : "Accounts refreshed");
  } catch {
    if (useSession.getState().accountRequest !== request) return;
    useSession.setState({ accountRequest: null, accountState: "error" });
    toast.error("Unable to refresh accounts. Please retry.");
  }
}

export function Refresh({ id }) {
  const busy = useSession((s) => !!s.accountRequest);
  const label = id ? "Refresh balance" : "Refresh accounts";
  return (
    <button
      type="button"
      className="refresh"
      title={label}
      aria-label={label}
      disabled={busy}
      onClick={() => refreshAccounts({ id, manual: true })}
    >
      <RefreshCw />
    </button>
  );
}
export function AccountStatus() {
  const state = useSession((s) => s.accountState);
  if (state === "error")
    return (
      <div role="alert" className="row">
        Account data may be outdated.
        <button
          className="accent"
          onClick={() => refreshAccounts({ manual: true })}
        >
          Retry
        </button>
      </div>
    );
  if (state !== "ready")
    return (
      <div className="balance-loader" role="status">
        Updating accounts…
      </div>
    );
  return null;
}

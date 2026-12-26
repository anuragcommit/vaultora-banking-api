export function estimate(mode, amount, rate, months) {
  if (
    !Number.isInteger(months) ||
    months < 1 ||
    months > 240 ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isFinite(rate) ||
    rate < 0 ||
    rate > 30
  )
    throw new RangeError("Invalid projection inputs");
  const monthly = rate / 1200;
  const quarterly = mode === "Fixed Deposit" || mode === "Recurring Deposit";
  const growth = quarterly
    ? Math.log1p(rate / 400) / 3
    : mode === "Compound Interest"
      ? Math.log1p(monthly)
      : Math.log1p(rate / 100) / 12;
  const factor = (t) =>
    growth ? Math.expm1(growth * t) / Math.expm1(growth) : t;
  const goal = mode === "Savings Goal",
    recurring = mode === "Recurring Deposit";
  const payment = goal ? amount / factor(months) : amount;
  const curve = (t) =>
    goal || recurring
      ? payment * factor(t) * (recurring ? Math.exp(growth) : 1)
      : amount * Math.exp(growth * t);
  const principal = payment * (goal || recurring ? months : 1);
  return { principal, curve, total: curve(months), payment };
}

const day = 86400000,
  ist = 19800000;
export const indiaDate = (ms = Date.now()) =>
  new Date(ms + ist).toISOString().slice(0, 10);
const start = (date) => Date.parse(date + "T00:00:00+05:30");
export const rupees = (n) =>
  n.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
export function cashFlow(
  receipts,
  number,
  period,
  kind,
  from,
  to,
  now = Date.now(),
) {
  const today = start(indiaDate(now));
  const rows = [];
  for (const r of receipts) {
    if (
      !number ||
      r.status !== "COMPLETED" ||
      (r.currency && r.currency !== "INR") ||
      !r.createdAt ||
      !/^\d+$/.test(String(r.amount))
    )
      continue;
    const time = Date.parse(r.createdAt);
    if (!Number.isFinite(time) || time > now) continue;
    for (const [type, id] of [
      ["Credit", r.toAccountNumber ?? r.toAccount],
      ["Debit", r.fromAccountNumber ?? r.fromAccount],
    ]) {
      if (id === number && (kind === "All" || type === kind))
        rows.push({ time, type, value: BigInt(r.amount) });
    }
  }
  const first =
    period === "Custom"
      ? start(from)
      : period === "All Time"
        ? rows.reduce((d, r) => Math.min(d, start(indiaDate(r.time))), today)
        : today - { "1D": 0, "1W": 6, "1M": 29, "1Y": 364 }[period] * day;
  const end = period === "Custom" ? start(to) + day : today + day;
  if (!(first < end) || end > today + day) return null;
  const days = (end - first) / day;
  const unit =
    days === 1 ? "hour" : days <= 14 ? "day" : days <= 90 ? "week" : "month";
  const buckets = [];
  let cursor = first;
  const fmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  while (cursor < end) {
    const next = new Date(cursor + ist);
    next.setUTCMonth(next.getUTCMonth() + 1, 1);
    const until = Math.min(
      end,
      unit === "month"
        ? next.getTime() - ist
        : cursor +
            (unit === "hour" ? day / 24 : unit === "week" ? day * 7 : day),
    );
    const label =
      fmt.format(cursor) +
      (unit === "hour"
        ? " · " + String(buckets.length).padStart(2, "0") + ":00 IST"
        : until - cursor > day
          ? " – " + fmt.format(until - 1)
          : "");
    buckets.push({ cursor, until, label, Credit: 0n, Debit: 0n });
    cursor = until;
  }
  const totals = { Credit: 0n, Debit: 0n };
  for (const row of rows) {
    const bucket = buckets.find(
      (b) => row.time >= b.cursor && row.time < b.until,
    );
    if (bucket) {
      bucket[row.type] += row.value;
      totals[row.type] += row.value;
    }
  }
  return { buckets, ...totals, net: totals.Credit - totals.Debit, unit };
}

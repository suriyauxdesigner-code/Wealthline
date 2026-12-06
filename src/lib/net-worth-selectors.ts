import { calcNetWorth } from "./calculations";
import type { Account, Liability, OtherAsset, Transaction } from "./types";

export interface NetWorthBreakdown {
  cash: number;
  bank: number;
  investments: number;
  vehicles: number;
  property: number;
  otherAssetsTotal: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
}

// Single source of truth for "what counts toward net worth" — Overview and
// Net Worth pages both call this so they can never show different numbers
// for the same underlying data (accounts/liabilities/other assets are all
// Supabase-backed; there's no separate historical snapshot yet, so this is
// always "as of right now", not a point-in-time record).
export function calcNetWorthBreakdown(
  accounts: Account[],
  liabilities: Liability[],
  otherAssets: OtherAsset[]
): NetWorthBreakdown {
  const cash = accounts.filter((a) => a.group === "cash").reduce((s, a) => s + a.balance, 0);
  const bank = accounts.filter((a) => a.group === "bank").reduce((s, a) => s + a.balance, 0);
  const investments = accounts
    .filter((a) => a.group === "investment" || a.group === "other")
    .reduce((s, a) => s + a.balance, 0);
  const vehicles = otherAssets.filter((o) => o.category === "vehicle").reduce((s, o) => s + o.value, 0);
  const property = otherAssets.filter((o) => o.category === "property").reduce((s, o) => s + o.value, 0);
  const otherAssetsTotal = otherAssets.filter((o) => o.category === "other").reduce((s, o) => s + o.value, 0);

  const totalAssets = cash + bank + investments + vehicles + property + otherAssetsTotal;
  const totalLiabilities = liabilities.reduce((s, l) => s + l.outstanding, 0);

  return {
    cash,
    bank,
    investments,
    vehicles,
    property,
    otherAssetsTotal,
    totalAssets,
    totalLiabilities,
    netWorth: calcNetWorth(totalAssets, totalLiabilities),
  };
}

// ---------- Net worth trend (derived) ----------

export type NetWorthRange = "1M" | "6M" | "1Y" | "All";

export interface NetWorthPoint {
  date: string; // ISO date (YYYY-MM-DD)
  value: number;
}

/** A transaction's effect on net worth: income adds, expenses subtract.
 *  Transfers and investment moves only shift money between assets, and a
 *  debt payment (expense with liabilityId) lowers cash and debt equally. */
function netWorthFlow(t: Transaction): number {
  if (t.type === "income") return t.amount;
  if (t.type === "expense" && !t.liabilityId) return -t.amount;
  return 0;
}

function isoDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Net worth over time, reconstructed backwards from today's figure using
 * recorded cash flow: the value at a past date is today's net worth minus
 * every income/expense recorded after it. There are no stored snapshots, so
 * market moves and manual balance edits aren't reflected — the curve shows
 * how your own inflows/outflows moved net worth over the range.
 */
export function netWorthSeries(
  netWorth: number,
  transactions: Transaction[],
  range: NetWorthRange,
  today: Date = new Date()
): NetWorthPoint[] {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let start: Date;
  if (range === "1M") start = new Date(end.getFullYear(), end.getMonth() - 1, end.getDate());
  else if (range === "6M") start = new Date(end.getFullYear(), end.getMonth() - 6, end.getDate());
  else if (range === "1Y") start = new Date(end.getFullYear() - 1, end.getMonth(), end.getDate());
  else {
    const earliest = transactions.reduce<string | null>((min, t) => (min === null || t.date < min ? t.date : min), null);
    start = earliest ? new Date(`${earliest.slice(0, 10)}T00:00:00`) : new Date(end.getFullYear(), end.getMonth() - 1, end.getDate());
    if (start >= end) start = new Date(end.getFullYear(), end.getMonth() - 1, end.getDate());
  }

  const POINTS = 24;
  const span = end.getTime() - start.getTime();
  const sorted = transactions
    .map((t) => ({ day: t.date.slice(0, 10), flow: netWorthFlow(t) }))
    .filter((t) => t.flow !== 0)
    .sort((a, b) => (a.day < b.day ? 1 : -1)); // newest first

  const points: NetWorthPoint[] = [];
  for (let i = 0; i <= POINTS; i++) {
    const d = new Date(start.getTime() + (span * i) / POINTS);
    const day = isoDay(d);
    // Net worth at the end of `day` = today − flows dated after it.
    let after = 0;
    for (const t of sorted) {
      if (t.day <= day) break;
      after += t.flow;
    }
    points.push({ date: day, value: netWorth - after });
  }
  return points;
}

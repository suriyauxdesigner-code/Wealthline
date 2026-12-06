"use client";

import * as React from "react";

import { calcGoalProgress, calcRequiredMonthlyContribution, formatINR, projectFire } from "@/lib/calculations";
import { holdingsWithReturns } from "@/lib/investment-selectors";
import { getCurrentMonthKey, monthKeyOf, previousMonthKeys } from "@/lib/selectors";
import { useAppStore } from "@/lib/store";
import type { Category, Goal, Liability, Transaction } from "@/lib/types";

// Shared derivations for the Plan tab (Goals, FIRE, Recurring & EMIs).

/** "₹3.6L", "₹18k", "₹1.71Cr" — compact INR without trailing zeros. */
export function compactINR(value: number): string {
  return formatINR(value, { compact: true }).replace(/\.0+(?=[kLC])/, "").replace(/(\.\d*?)0+(?=[kLC])/, "$1");
}

export function monthYear(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

/**
 * Live invested total used for FIRE: the current value of tracked holdings
 * (live prices, USD converted) when there are any, otherwise the balances of
 * investment-group accounts. Reading the holdings fixes the "0% invested but
 * on track" contradiction when investment accounts carry no balance.
 */
export function useInvestedTotal(): number {
  const investments = useAppStore((s) => s.investments);
  const usdInrRate = useAppStore((s) => s.usdInrRate);
  const accounts = useAppStore((s) => s.accounts);
  return React.useMemo(() => {
    const holdingsTotal = holdingsWithReturns(investments, usdInrRate).reduce((s, h) => s + h.currentValue, 0);
    if (holdingsTotal > 0) return holdingsTotal;
    return accounts.filter((a) => a.group === "investment" || a.group === "other").reduce((s, a) => s + a.balance, 0);
  }, [investments, usdInrRate, accounts]);
}

export type FireStatus = { tone: "success" | "warning" | "danger"; label: string };

export function useFirePlan() {
  const fireProfile = useAppStore((s) => s.fireProfile);
  const invested = useInvestedTotal();
  const projection = React.useMemo(() => projectFire(fireProfile, invested), [fireProfile, invested]);

  let status: FireStatus;
  if (projection.fireAge === null) status = { tone: "danger", label: "Out of reach" };
  else if (projection.fireAge > fireProfile.targetAge) {
    const gap = projection.fireAge - fireProfile.targetAge;
    status = { tone: "warning", label: `Behind ${gap} yr${gap === 1 ? "" : "s"}` };
  } else if (projection.fireAge < fireProfile.targetAge) {
    const gap = fireProfile.targetAge - projection.fireAge;
    status = { tone: "success", label: `Ahead ${gap} yr${gap === 1 ? "" : "s"}` };
  } else status = { tone: "success", label: "On track" };

  return { fireProfile, invested, projection, status };
}

// ── Goals ──────────────────────────────────────────────────────────────────

const GOAL_COLORS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "chart-6"];

/** CSS colour for a goal's ring — its stored chart token, success by default. */
export function goalColor(goal: Pick<Goal, "color">): string {
  const token = GOAL_COLORS.includes(goal.color) ? goal.color : "chart-6";
  return `var(--wl-color-${token})`;
}

export function goalStats(goal: Goal) {
  const progress = calcGoalProgress(goal.currentAmount, goal.targetAmount);
  const required = calcRequiredMonthlyContribution(goal.currentAmount, goal.targetAmount, goal.targetDate);
  const monthly = goal.monthlyContribution > 0 ? goal.monthlyContribution : Math.ceil(required);
  let status: { label: string; tone: "success" | "warning" };
  if (progress >= 100) status = { label: "Reached", tone: "success" };
  else if (goal.monthlyContribution >= required * 0.95) status = { label: "On track", tone: "success" };
  else status = { label: "Behind", tone: "warning" };
  return { progress, required, monthly, status };
}

// ── Recurring & EMIs ───────────────────────────────────────────────────────
// Recurring templates aren't persisted yet (store `recurring` is seed data),
// so commitments come from real data: debt EMIs + payments that repeated in
// at least two of the last three months at a similar amount.

export type Commitment =
  | { kind: "emi"; id: string; label: string; amount: number; liability: Liability }
  | { kind: "repeat"; id: string; label: string; amount: number; day: number; category?: Category; latest: Transaction };

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function commitmentSubtitle(c: Commitment): string {
  if (c.kind === "emi") return "Loan EMI";
  return `${ordinal(c.day)} · ${c.category?.name ?? "Other"}`;
}

export function useCommitments() {
  const liabilities = useAppStore((s) => s.liabilities);
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);

  return React.useMemo(() => {
    const emis: Commitment[] = liabilities
      .filter((l) => l.monthlyPayment > 0 && l.outstanding > 0)
      .map((l) => ({ kind: "emi", id: `emi_${l.id}`, label: l.name, amount: l.monthlyPayment, liability: l }));

    const current = getCurrentMonthKey();
    const recentMonths = new Set([current, ...previousMonthKeys(current, 2)]);
    const groups = new Map<string, Transaction[]>();
    for (const t of transactions) {
      if (t.type !== "expense" && t.type !== "investment") continue;
      if (t.liabilityId) continue; // already counted as an EMI
      if (!recentMonths.has(monthKeyOf(t.date))) continue;
      const key = t.merchant.trim().toLowerCase();
      if (!key) continue;
      groups.set(key, [...(groups.get(key) ?? []), t]);
    }

    const repeats: Commitment[] = [];
    for (const [key, txs] of groups) {
      const months = new Set(txs.map((t) => monthKeyOf(t.date)));
      if (months.size < 2) continue;
      const sorted = [...txs].sort((a, b) => b.date.localeCompare(a.date));
      const latest = sorted[0];
      const similar = sorted.every((t) => Math.abs(t.amount - latest.amount) <= latest.amount * 0.1);
      if (!similar) continue;
      repeats.push({
        kind: "repeat",
        id: `rep_${key}`,
        label: latest.merchant,
        amount: latest.amount,
        day: new Date(latest.date).getDate(),
        category: categories.find((c) => c.id === latest.categoryId),
        latest,
      });
    }
    repeats.sort((a, b) => b.amount - a.amount);

    const items = [...repeats, ...emis].sort((a, b) => b.amount - a.amount);
    const total = items.reduce((s, c) => s + c.amount, 0);
    const emiTotal = emis.reduce((s, c) => s + c.amount, 0);
    const investTotal = repeats.reduce((s, c) => s + (c.kind === "repeat" && c.latest.type === "investment" ? c.amount : 0), 0);
    return { items, total, emiTotal, investTotal };
  }, [liabilities, transactions, categories]);
}

"use client";

import { create } from "zustand";

import { getCurrentMonthKey } from "@/lib/selectors";

// The Activity period (Figma "Sheet · Month picker", 45:6564) is shared by
// the three Activity tabs — Transactions, Budgets and Review — so picking a
// month on one keeps it when switching segments. `null` = follow the real
// current month (so it never drifts stale across a month boundary).
interface ActivityPeriodState {
  monthKey: string | null;
  setMonthKey: (monthKey: string | null) => void;
}

export const useActivityPeriodStore = create<ActivityPeriodState>((set) => ({
  monthKey: null,
  setMonthKey: (monthKey) => set({ monthKey: monthKey === getCurrentMonthKey() ? null : monthKey }),
}));

/** The selected Activity month as a "YYYY-MM" key. */
export function useActivityMonth(): string {
  const monthKey = useActivityPeriodStore((s) => s.monthKey);
  return monthKey ?? getCurrentMonthKey();
}

/** "December 2026" — the long label the Activity top bar and picker use. */
export function longMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

/** "Dec" */
export function shortMonthName(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short" });
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

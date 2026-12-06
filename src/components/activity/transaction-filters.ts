import type { Transaction } from "@/lib/types";
import { getCurrentMonthKey, isInRange, monthKeyToRange } from "@/lib/selectors";
import { shortRangeLabel } from "./date-range-sheet";
import { longMonthLabel, shiftMonthKey, shortMonthName } from "./period-store";

/** The Transactions list filters (shared by the desktop table and mobile). */
export interface TransactionFilterValues {
  type: string;
  categoryId: string;
  accountId: string;
  minAmount: string;
  maxAmount: string;
}

export const EMPTY_FILTERS: TransactionFilterValues = {
  type: "all",
  categoryId: "all",
  accountId: "all",
  minAmount: "",
  maxAmount: "",
};

/** Type / category / account / amount / search predicate — the original Transactions filter logic. */
export function transactionMatches(t: Transaction, f: TransactionFilterValues, search: string): boolean {
  if (f.type !== "all" && t.type !== f.type) return false;
  if (f.categoryId !== "all" && t.categoryId !== f.categoryId) return false;
  if (f.accountId !== "all" && t.accountId !== f.accountId && t.toAccountId !== f.accountId) return false;
  if (f.minAmount && t.amount < Number(f.minAmount)) return false;
  if (f.maxAmount && t.amount > Number(f.maxAmount)) return false;
  if (search) {
    const q = search.toLowerCase();
    if (!t.merchant.toLowerCase().includes(q) && !t.notes?.toLowerCase().includes(q)) return false;
  }
  return true;
}

/** Mobile "Date" filter (Figma Filters sheet): relative to the Activity month. */
export type DateMode = "month" | "last-month" | "3-months" | "custom";

export interface DateWindow {
  start: Date;
  end: Date;
  label: string;
}

export function resolveDateWindow(mode: DateMode, monthKey: string, custom: { start: Date; end: Date } | null): DateWindow {
  if (mode === "custom" && custom) {
    return { start: custom.start, end: custom.end, label: shortRangeLabel(custom.start, custom.end) };
  }
  if (mode === "last-month") {
    const key = shiftMonthKey(monthKey, -1);
    return { ...monthKeyToRange(key), label: longMonthLabel(key) };
  }
  if (mode === "3-months") {
    const first = shiftMonthKey(monthKey, -2);
    const { start } = monthKeyToRange(first);
    const { end } = monthKeyToRange(monthKey);
    return { start, end, label: `${shortMonthName(first)} – ${longMonthLabel(monthKey)}` };
  }
  return { ...monthKeyToRange(monthKey), label: longMonthLabel(monthKey) };
}

/** Chip label for the "This month" option — the month name when browsing another month. */
export function thisMonthChipLabel(monthKey: string): string {
  return monthKey === getCurrentMonthKey() ? "This month" : longMonthLabel(monthKey);
}

export function inWindow(t: Transaction, w: DateWindow): boolean {
  return isInRange(t, w.start, w.end);
}

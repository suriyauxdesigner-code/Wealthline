import { compareTransactionsNewestFirst } from "@/lib/selectors";
import { formatINR } from "@/lib/calculations";
import type { Account, Category, Goal, Transaction } from "@/lib/types";

// Client-side search over the store: transactions (merchant, notes, tags,
// category, account, amount), accounts and goals. Supports "> 1000" /
// "< 500" amount filters and "this month" / "last month" date filters.

export interface SearchResults {
  transactions: Transaction[];
  accounts: Account[];
  goals: Goal[];
}

const norm = (s: string) => s.toLowerCase().trim();

export function searchAll(
  rawQuery: string,
  data: { transactions: Transaction[]; categories: Category[]; accounts: Account[]; goals: Goal[] },
  today: Date = new Date()
): SearchResults {
  const q = norm(rawQuery);
  if (!q) return { transactions: [], accounts: [], goals: [] };

  const categoryName = new Map(data.categories.map((c) => [c.id, norm(c.name)]));
  const accountName = new Map(data.accounts.map((a) => [a.id, norm(a.name)]));

  const cmp = q.match(/^([<>])\s*₹?\s*([\d,]+(?:\.\d+)?)$/);
  const plainAmount = q.replace(/[₹,\s]/g, "");
  const isAmount = /^\d+(\.\d+)?$/.test(plainAmount);
  const month = q === "this month" ? 0 : q === "last month" ? -1 : null;

  let txFilter: (t: Transaction) => boolean;
  if (cmp) {
    const value = Number(cmp[2].replace(/,/g, ""));
    txFilter = (t) => (cmp[1] === ">" ? t.amount > value : t.amount < value);
  } else if (month !== null) {
    const start = new Date(today.getFullYear(), today.getMonth() + month, 1);
    const end = new Date(today.getFullYear(), today.getMonth() + month + 1, 1);
    txFilter = (t) => {
      const d = new Date(t.date);
      return d >= start && d < end;
    };
  } else {
    txFilter = (t) =>
      norm(t.merchant).includes(q) ||
      (t.notes ? norm(t.notes).includes(q) : false) ||
      (t.tags ?? []).some((tag) => norm(tag).includes(q)) ||
      (categoryName.get(t.categoryId) ?? "").includes(q) ||
      (accountName.get(t.accountId) ?? "").includes(q) ||
      (isAmount && String(t.amount).startsWith(plainAmount));
  }

  const transactions = data.transactions
    .filter(txFilter)
    .sort(compareTransactionsNewestFirst)
    .slice(0, 50);

  const textQuery = !cmp && month === null;
  const accounts = textQuery
    ? data.accounts.filter((a) => norm(a.name).includes(q) || norm(a.institution ?? "").includes(q))
    : [];
  const goals = textQuery ? data.goals.filter((g) => norm(g.name).includes(q)) : [];

  return { transactions, accounts, goals };
}

/** "Try" chips for the empty-results state — built from the user's own data. */
export function searchSuggestions(transactions: Transaction[], categories: Category[]): string[] {
  const merchantCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    merchantCounts.set(t.merchant, (merchantCounts.get(t.merchant) ?? 0) + 1);
    categoryCounts.set(t.categoryId, (categoryCounts.get(t.categoryId) ?? 0) + 1);
  }
  const top = <K,>(m: Map<K, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const merchant = top(merchantCounts);
  const categoryId = top(categoryCounts);
  const category = categories.find((c) => c.id === categoryId)?.name;
  return [merchant, category, `> ${formatINR(1000)}`, "This month"].filter((v): v is string => !!v);
}

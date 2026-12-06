import { toast } from "sonner";

import type { Account, Budget, Category, Goal, Investment, Transaction } from "@/lib/types";

// CSV export — generated on the device and downloaded directly (nothing is
// uploaded). `exportAllTransactions` keeps the original Settings export's
// columns and file name.

function csvCell(value: unknown): string {
  const s = value === undefined || value === null ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function download(filename: string, header: string[], rows: unknown[][]) {
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAllTransactions(transactions: Transaction[]) {
  const header = ["Date", "Merchant", "Type", "Amount"];
  const lines = transactions.map((t) => [t.date, t.merchant, t.type, t.amount].join(","));
  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "wealthline-transactions.csv";
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Exported ${transactions.length} transaction${transactions.length === 1 ? "" : "s"}`);
}

export function exportAccounts(accounts: Account[]) {
  download(
    "wealthline-accounts.csv",
    ["Name", "Institution", "Group", "Type", "Currency", "Balance"],
    accounts.map((a) => [a.name, a.institution, a.group, a.type, a.currency, a.balance])
  );
}

export function exportInvestments(investments: Investment[]) {
  download(
    "wealthline-investments.csv",
    ["Name", "Asset class", "Currency", "Quantity", "Average cost", "Current price", "Current value"],
    investments.map((i) => [i.name, i.assetClass, i.currency, i.quantity, i.averageCost, i.currentPrice, i.quantity * i.currentPrice])
  );
}

export function exportBudgetsAndGoals(budgets: Budget[], goals: Goal[], categories: Category[]) {
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;
  download("wealthline-budgets-goals.csv", ["Kind", "Name", "Amount", "Saved", "Target date", "Monthly contribution"], [
    ...budgets.map((b) => ["Budget (monthly)", catName(b.categoryId), b.limit, "", "", ""]),
    ...goals.map((g) => ["Goal", g.name, g.targetAmount, g.currentAmount, g.targetDate, g.monthlyContribution]),
  ]);
}

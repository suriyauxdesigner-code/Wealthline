"use client";

import Link from "next/link";

import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { Category, Transaction } from "@/lib/types";
import { MerchantIcon } from "./merchant-icon";
import { formatRelativeDate } from "./transaction-row";

const FALLBACK_CATEGORY: Category = {
  id: "",
  name: "Other",
  kind: "expense",
  icon: "MoreHorizontal",
  color: "chart-9",
};

// Mobile redesign's "Wealthline/Transaction row" — amount first, context
// second, per the design system's component description.
export function MobileTransactionRow({ transaction }: { transaction: Transaction }) {
  const categories = useAppStore((s) => s.categories);
  const accounts = useAppStore((s) => s.accounts);
  const category = categories.find((c) => c.id === transaction.categoryId) ?? FALLBACK_CATEGORY;
  const account = accounts.find((a) => a.id === transaction.accountId);

  const isPositive = transaction.type === "income";
  const isNeutral = transaction.type === "transfer" || transaction.type === "investment";
  const sign = isPositive ? "+" : isNeutral ? "" : "−";

  return (
    <Link href="/transactions" className="flex h-[68px] items-center gap-3">
      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-wl-chip">
        <MerchantIcon merchant={transaction.merchant} categoryIcon={category.icon} className="size-5 text-wl-ink" strokeWidth={1.8} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold leading-5 tracking-[-0.2px] text-wl-ink">{transaction.merchant}</p>
        <p className="mt-0.5 truncate text-[12px] font-medium leading-4 text-wl-muted">
          {formatRelativeDate(transaction.date)} · {account?.name ?? "—"}
        </p>
      </div>
      <p className={`shrink-0 text-[15px] font-semibold leading-5 tabular-nums ${isPositive ? "text-wl-positive" : "text-wl-ink"}`}>
        {sign}
        {formatINR(transaction.amount)}
      </p>
    </Link>
  );
}

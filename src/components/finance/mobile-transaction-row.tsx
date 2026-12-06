"use client";

import { entryTime } from "@/lib/selectors";
import Link from "next/link";

import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { Category, Transaction } from "@/lib/types";
import { CategoryIcon } from "@/components/mobile/ui";
import { cn } from "@/lib/utils";
import { categoryTone } from "./icon-map";
import { MerchantIcon } from "./merchant-icon";

const FALLBACK_CATEGORY: Category = {
  id: "",
  name: "Other",
  kind: "expense",
  icon: "MoreHorizontal",
  color: "chart-9",
};

// Caption under the amount: the entry time ("9:41 pm") in day-grouped
// lists; elsewhere the time for today's entries, else "5 Dec · 9:41 pm".
function whenLabel(t: Transaction, timeOnly: boolean): string {
  const time = entryTime(t);
  if (timeOnly && time) return time;
  const day = t.date.slice(0, 10);
  const todayKey = new Date().toLocaleDateString("en-CA");
  if (day === todayKey && time) return time;
  const date = new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return time ? `${date} · ${time}` : date;
}

/**
 * Figma "Transaction row" — category tile (or the merchant's brand logo),
 * merchant + "Category · Account", signed amount + time. Income is green
 * with +, expense neutral with −, transfer muted. Place inside a ListCard.
 */
export function MobileTransactionRow({
  transaction,
  href,
  onClick,
  className,
  timeOnly = false,
}: {
  transaction: Transaction;
  /** Show only the entry time (the list is already grouped by day). */
  timeOnly?: boolean;
  /** Defaults to the Activity list. Ignored when onClick is set. */
  href?: string;
  onClick?: () => void;
  className?: string;
}) {
  const categories = useAppStore((s) => s.categories);
  const accounts = useAppStore((s) => s.accounts);
  const category = categories.find((c) => c.id === transaction.categoryId) ?? FALLBACK_CATEGORY;
  const account = accounts.find((a) => a.id === transaction.accountId);

  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";
  const sign = isIncome ? "+" : isTransfer ? "" : "−";

  const content = (
    <>
      <CategoryIcon tone={categoryTone(category)}>
        <MerchantIcon merchant={transaction.merchant} categoryIcon={category.icon} className="size-5" weight="fill" />
      </CategoryIcon>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <p className="truncate type-label-l text-wl-fg">{transaction.merchant}</p>
        <p className="truncate type-body-s text-wl-fg-2">
          {category.name} · {account?.name ?? "—"}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <p className={cn("type-num-s", isIncome ? "text-wl-fg-success" : isTransfer ? "text-wl-fg-2" : "text-wl-fg")}>
          {sign}
          {formatINR(transaction.amount)}
        </p>
        <p className="type-caption text-wl-fg-3">{whenLabel(transaction, timeOnly)}</p>
      </div>
    </>
  );

  const cls = cn("flex w-full items-center gap-3 px-4 py-3 transition-colors active:bg-wl-surface-2", className);
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {content}
      </button>
    );
  }
  return (
    <Link href={href ?? "/transactions"} className={cls}>
      {content}
    </Link>
  );
}

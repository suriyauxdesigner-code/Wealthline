"use client";

import * as React from "react";

import { MobileBottomSheet } from "./bottom-sheet";
import { CategoryIcon, ListCard, type Tone } from "./ui";
import { AccountIcon } from "@/components/finance/account-icon";
import { ACCOUNT_TYPE_OPTIONS } from "@/components/add-account-dialog";
import { formatINR } from "@/lib/calculations";
import { cn } from "@/lib/utils";
import type { Account, AccountGroup } from "@/lib/types";

const GROUP_TONE: Record<AccountGroup, Tone> = {
  bank: "neutral",
  cash: "green",
  credit: "pink",
  investment: "violet",
  other: "neutral",
};

/** "Savings · •• 4410" */
export function accountSubtitle(account: Account): string {
  const label =
    ACCOUNT_TYPE_OPTIONS.find((o) => o.type === account.type)?.label.replace(/ account$/, "") ??
    account.type
      .split("_")
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
  return account.last4 ? `${label} · •• ${account.last4}` : label;
}

/** Account tile used as a field's leading icon and in the picker rows — brand logo when known. */
export function AccountTile({ account, size = "m" }: { account: Account; size?: "m" | "s" }) {
  return (
    <CategoryIcon tone={GROUP_TONE[account.group]} size={size}>
      <AccountIcon
        name={account.name}
        institution={account.institution}
        group={account.group}
        className={size === "m" ? "size-5" : "size-[18px]"}
      />
    </CategoryIcon>
  );
}

/** Small leading icon for a select field showing an account. */
export function AccountFieldIcon({ account }: { account: Account }) {
  return <AccountIcon name={account.name} institution={account.institution} group={account.group} className="size-5 shrink-0 text-wl-fg" />;
}

function Radio({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200",
        selected ? "border-wl-focus" : "border-wl-line-strong"
      )}
    >
      <span className={cn("size-3 rounded-full bg-wl-brand transition-transform duration-200", selected ? "scale-100" : "scale-0")} />
    </span>
  );
}

/**
 * Figma "Sheet · Account picker" (45:6270) — stacked "Paid from" / "Received
 * in" / "To" sheet: a card of Selection rows (account tile, name, type ·
 * last 4, balance, radio). Picking one closes the sheet.
 */
export function MobileAccountPickerSheet({
  open,
  onOpenChange,
  title,
  accounts,
  selectedId,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  accounts: Account[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <MobileBottomSheet open={open} onOpenChange={onOpenChange} title={title} stacked>
      {accounts.length === 0 ? (
        <p className="py-6 text-center type-body-m text-wl-fg-2">No other accounts yet — add one from Wealth → Accounts.</p>
      ) : (
        <ListCard className="bg-wl-surface-2">
          {accounts.map((a) => {
            const selected = a.id === selectedId;
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelect(a.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-wl-surface-3"
              >
                <AccountTile account={a} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate type-label-l text-wl-fg">{a.name}</span>
                  <span className="truncate type-body-s text-wl-fg-2">{accountSubtitle(a)}</span>
                </span>
                <span className="shrink-0 type-num-s text-wl-fg-2">{formatINR(a.balance)}</span>
                <Radio selected={selected} />
              </button>
            );
          })}
        </ListCard>
      )}
    </MobileBottomSheet>
  );
}

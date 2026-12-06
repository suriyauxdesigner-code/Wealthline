"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";
import { SparkleIcon } from "@phosphor-icons/react";

import { DetailLine, WealthSheet, groupAmount, parseAmount, sanitizeAmount } from "./wealth-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "@/components/mobile/discard-guard";
import { Button, CategoryIcon } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { formatINR } from "@/lib/calculations";
import { cn } from "@/lib/utils";
import type { Account } from "@/lib/types";

/**
 * Figma "Sheet · Update balance" (57:8822): type the balance your bank app
 * shows, see the difference from the tracked balance, save. The balance is
 * set directly on the account (updateAccount) — no income/expense
 * transaction is created for the difference.
 */
export function UpdateBalanceSheet({ account, open, onOpenChange }: { account: Account; open: boolean; onOpenChange: (open: boolean) => void }) {
  const updateAccount = useAppStore((s) => s.updateAccount);
  const [raw, setRaw] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const next = parseAmount(raw);
  const hasValue = !Number.isNaN(next);
  const diff = hasValue ? next - account.balance : 0;
  const diffLabel = `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${formatINR(Math.abs(diff))}`;

  const isDirty = useIsDirty({ raw });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  const context = [account.name, account.institution && account.institution !== "—" ? account.institution : null].filter(Boolean).join(" · ");

  async function save() {
    if (!hasValue) {
      inputRef.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await updateAccount(account.id, { balance: next });
      toast.success("Balance updated", { description: `${account.name} · ${formatINR(next)}` });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <WealthSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title="Update balance"
        footer={
          <Button fullWidth disabled={submitting || !hasValue} onClick={save}>
            <Morph active={submitting} off="Save balance" on="Saving…" />
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <p className="type-body-s text-wl-fg-3">{context}</p>

          <label className="flex flex-col items-center gap-1.5 py-4 text-center">
            <span className="type-label-s text-wl-fg-2">Amount</span>
            <input
              ref={inputRef}
              value={raw ? `₹${groupAmount(raw)}` : ""}
              onChange={(e) => setRaw(sanitizeAmount(e.target.value))}
              placeholder={formatINR(account.balance)}
              inputMode="decimal"
              autoFocus
              aria-label="New balance"
              className="w-full bg-transparent text-center type-display-xl text-wl-fg tabular-nums outline-none placeholder:text-wl-fg-3"
            />
            <span className="type-body-s text-wl-fg-3">
              {account.isLiabilityAccount ? "Amount owed in your card app today" : "Balance in your bank app today"}
            </span>
          </label>

          <div className="flex flex-col rounded-wl-xl border border-wl-line-subtle bg-wl-surface px-4 py-1">
            <DetailLine label="Tracked balance" value={formatINR(account.balance)} valueClassName="type-label-l" />
            <DetailLine
              label="Difference"
              value={hasValue ? diffLabel : "—"}
              valueClassName={cn("type-label-l", diff > 0 ? "text-wl-fg-success" : diff < 0 ? "text-wl-fg-danger" : "text-wl-fg")}
              last
            />
          </div>

          {hasValue && diff !== 0 && (
            <div className="flex items-center gap-2.5 rounded-wl-md bg-wl-brand-subtle px-3.5 py-3">
              <CategoryIcon icon={SparkleIcon} tone="violet" size="s" />
              <p className="min-w-0 flex-1 type-body-s text-wl-fg-brand">
                The {diffLabel} difference is applied as a balance adjustment, not logged as {diff > 0 ? "income" : "an expense"}.
              </p>
            </div>
          )}
        </div>
      </WealthSheet>

      <MobileDiscardSheet open={confirmOpen} noun="balance" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

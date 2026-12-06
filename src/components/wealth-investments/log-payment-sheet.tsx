"use client";

import * as React from "react";
import { ArrowsLeftRightIcon, BankIcon, CalendarBlankIcon, CaretDownIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "@/components/mobile/bottom-sheet";
import { MobileListPicker } from "@/components/mobile/list-picker";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "@/components/mobile/discard-guard";
import { AmountDisplay, Button, CategoryIcon, ChipGroup, Field, fieldBoxClass, SelectField } from "@/components/mobile/ui";
import { AccountIcon } from "@/components/finance/account-icon";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { Liability } from "@/lib/types";
import { cn } from "@/lib/utils";

type Preset = "full" | "monthly" | "custom";

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Figma "Sheet · Log payment". Records the payment as a transfer linked to
 * the debt (liabilityId), so the store reduces the outstanding balance and
 * it never counts as spending.
 */
export function LogPaymentSheet({
  liability,
  open,
  onOpenChange,
}: {
  liability: Liability;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const accounts = useAppStore((s) => s.accounts);
  const categories = useAppStore((s) => s.categories);
  const addTransaction = useAppStore((s) => s.addTransaction);

  const fromAccounts = accounts.filter((a) => a.id !== liability.accountId && !a.isLiabilityAccount);
  const hasMonthly = liability.monthlyPayment > 0 && liability.monthlyPayment < liability.outstanding;
  const [preset, setPreset] = React.useState<Preset>("full");
  const [amount, setAmount] = React.useState(liability.outstanding > 0 ? String(Math.round(liability.outstanding)) : "");
  const [accountId, setAccountId] = React.useState(fromAccounts[0]?.id ?? "");
  const [date, setDate] = React.useState(todayIso());
  const [accountPickerOpen, setAccountPickerOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const amountRef = React.useRef<HTMLInputElement>(null);

  const isDirty = useIsDirty({ amount, accountId, date, preset });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  const numericAmount = Number(amount) || 0;
  const remaining = Math.max(0, liability.outstanding - numericAmount);
  const account = accounts.find((a) => a.id === accountId);
  const isCard = liability.type === "credit_card";

  function choose(p: Preset) {
    setPreset(p);
    if (p === "full") setAmount(String(Math.round(liability.outstanding)));
    else if (p === "monthly") setAmount(String(Math.round(liability.monthlyPayment)));
    else requestAnimationFrame(() => amountRef.current?.focus());
  }

  async function handleSubmit() {
    if (numericAmount <= 0 || !accountId) return;
    const categoryId = categories.find((c) => c.kind === "transfer")?.id ?? categories[0]?.id ?? "";
    setSubmitting(true);
    try {
      const created = await addTransaction({
        type: "transfer",
        amount: numericAmount,
        merchant: `${liability.name} payment`,
        categoryId,
        accountId,
        toAccountId: liability.accountId && liability.accountId !== accountId ? liability.accountId : undefined,
        liabilityId: liability.id,
        date,
      });
      if (created) {
        toast.success("Payment logged", { description: `${formatINR(numericAmount)} to ${liability.name}` });
        onOpenChange(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const presets: { value: Preset; label: string }[] = [
    { value: "full", label: `Full ${formatINR(liability.outstanding)}` },
    ...(hasMonthly ? [{ value: "monthly" as const, label: `${isCard ? "Monthly" : "EMI"} ${formatINR(liability.monthlyPayment)}` }] : []),
    { value: "custom", label: "Custom" },
  ];

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title="Log a payment"
        footer={
          <Button fullWidth disabled={submitting || numericAmount <= 0 || !accountId} onClick={handleSubmit}>
            <Morph active={submitting} off="Log payment" on="Saving…" />
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <p className="type-body-s text-wl-fg-3">
            {liability.name} · {formatINR(liability.outstanding)} outstanding
          </p>

          <ChipGroup className="-mx-5 px-5" options={presets} value={preset} onChange={choose} />

          <AmountDisplay meta={numericAmount >= liability.outstanding ? "Clears this balance" : `${formatINR(remaining)} left after this`}>
            <label className="inline-flex items-baseline justify-center">
              <span>₹</span>
              <input
                ref={amountRef}
                value={amount ? Number(amount).toLocaleString("en-IN") : ""}
                onChange={(e) => {
                  setPreset("custom");
                  setAmount(e.target.value.replace(/[^0-9]/g, ""));
                }}
                placeholder="0"
                inputMode="numeric"
                aria-label="Amount"
                style={{ width: `${Math.max(1, amount ? Number(amount).toLocaleString("en-IN").length : 1) + 0.5}ch` }}
                className="bg-transparent text-center outline-none placeholder:text-wl-fg-3"
              />
            </label>
          </AmountDisplay>

          <Field label="Paid from">
            <SelectField
              leadingIcon={BankIcon}
              value={account ? `${account.name} · ${formatINR(account.balance)}` : undefined}
              placeholder={fromAccounts.length ? "Select account" : "Add an account first"}
              onClick={() => fromAccounts.length && setAccountPickerOpen(true)}
            />
          </Field>

          <Field label="Date">
            <label className={cn(fieldBoxClass, "relative")}>
              <CalendarBlankIcon className="size-5 shrink-0 text-wl-fg" weight="fill" />
              <input
                type="date"
                value={date}
                max={todayIso()}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                className="h-full min-w-0 flex-1 bg-transparent text-wl-fg outline-none [color-scheme:light_dark]"
              />
              <CaretDownIcon className="pointer-events-none size-5 shrink-0 text-wl-fg" weight="bold" />
            </label>
          </Field>

          <div className="flex items-center gap-2.5 rounded-wl-md bg-wl-brand-subtle px-3.5 py-3">
            <CategoryIcon icon={ArrowsLeftRightIcon} tone="violet" size="s" />
            <p className="min-w-0 flex-1 type-body-s text-wl-fg-brand">Logged as a transfer, so it won’t count as spending twice.</p>
          </div>
        </div>
      </MobileBottomSheet>

      {accountPickerOpen && (
        <MobileBottomSheet
          open={accountPickerOpen}
          onOpenChange={setAccountPickerOpen}
          onRequestClose={() => setAccountPickerOpen(false)}
          title="Paid from"
          stacked
        >
          <MobileListPicker
            options={fromAccounts.map((a) => ({
              id: a.id,
              label: a.name,
              subtitle: formatINR(a.balance),
              icon: <AccountIcon name={a.name} institution={a.institution} group={a.group} className="size-6 shrink-0 text-wl-fg" />,
            }))}
            selectedId={accountId}
            onSelect={(id) => {
              setAccountId(id);
              setAccountPickerOpen(false);
            }}
          />
        </MobileBottomSheet>
      )}

      <MobileDiscardSheet open={confirmOpen} noun="payment" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

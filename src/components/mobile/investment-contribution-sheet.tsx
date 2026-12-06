"use client";

import * as React from "react";
import { toast } from "sonner";
import { Rise, Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileFieldRow } from "./field-row";
import { MobileListPicker } from "./list-picker";
import { MobileDateField } from "./date-field";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { formatINR } from "@/lib/calculations";
import { isUnitBasedAssetClass } from "@/lib/investment-selectors";
import { AccountIcon } from "@/components/finance/account-icon";
import { useAppStore } from "@/lib/store";

interface MobileInvestmentContributionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Value-based holdings (FD/EPF/PPF/Bonds) don't have unit-level Buy/Sell —
// a contribution just adds to the invested amount, via a normal "investment"
// transaction linked to the holding (see store.ts's applyTransactionEffects,
// same mechanism as the desktop Add Transaction dialog's Investment tab).
export function MobileInvestmentContributionSheet({ open, onOpenChange }: MobileInvestmentContributionSheetProps) {
  const investments = useAppStore((s) => s.investments);
  const accounts = useAppStore((s) => s.accounts);
  const categories = useAppStore((s) => s.categories);
  const addTransaction = useAppStore((s) => s.addTransaction);

  const valueBasedHoldings = investments.filter((i) => !isUnitBasedAssetClass(i.assetClass));

  const [holdingPickerOpen, setHoldingPickerOpen] = React.useState(false);
  const [sourceAccountPickerOpen, setSourceAccountPickerOpen] = React.useState(false);
  const [investmentAccountPickerOpen, setInvestmentAccountPickerOpen] = React.useState(false);
  const [amount, setAmount] = React.useState("");
  const [investmentId, setInvestmentId] = React.useState(valueBasedHoldings[0]?.id ?? "");
  const [description, setDescription] = React.useState("Monthly contribution");
  const [sourceAccountId, setSourceAccountId] = React.useState(accounts[0]?.id ?? "");
  const [investmentAccountId, setInvestmentAccountId] = React.useState(valueBasedHoldings[0]?.accountId ?? "");
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = React.useState("");
  const [tags, setTags] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);

  const selectedHolding = investments.find((i) => i.id === investmentId);

  const isDirty = useIsDirty({ amount, investmentId, description, sourceAccountId, investmentAccountId, date, notes, tags });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  function selectHolding(id: string) {
    setInvestmentId(id);
    const holding = investments.find((i) => i.id === id);
    if (holding) setInvestmentAccountId(holding.accountId);
    setHoldingPickerOpen(false);
  }

  async function handleSubmit() {
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0 || !investmentId || !sourceAccountId) return;

    const fallbackCategory = categories.find((c) => c.kind === "investment")?.id ?? categories[0]?.id ?? "";
    setSubmitting(true);
    try {
      await addTransaction({
        type: "investment",
        amount: numericAmount,
        merchant: description || selectedHolding?.name || "Contribution",
        categoryId: fallbackCategory,
        accountId: sourceAccountId,
        toAccountId: investmentAccountId || undefined,
        investmentId,
        date,
        notes: notes || undefined,
        tags: tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
      });
      toast.success("Contribution saved", { description: selectedHolding?.name });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
    <MobileBottomSheet open={open} onOpenChange={onOpenChange} onRequestClose={requestClose} title="Investment contribution">
      {valueBasedHoldings.length === 0 ? (
        <p className="text-[14px] font-medium leading-5 text-wl-muted">
          Add an FD, EPF, PPF, or Bonds holding first — contributions apply to those.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[48px] font-semibold leading-[56px] tracking-[-3.84px] text-wl-ink">{formatINR(Number(amount) || 0)}</p>
          <div className="flex h-16 flex-col justify-center gap-1 border-b border-wl-border">
            <label className="text-[12px] font-medium leading-4 tracking-[-0.48px] text-wl-muted">Amount</label>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="0"
              inputMode="numeric"
              className="bg-transparent text-[16px] font-semibold leading-6 tracking-[-0.32px] text-wl-ink placeholder:text-wl-muted focus:outline-none"
            />
          </div>

          <MobileFieldRow label="Holding" value={selectedHolding?.name ?? "Select"} onClick={() => setHoldingPickerOpen(true)} />
          <div className="flex h-16 flex-col justify-center gap-1 border-b border-wl-border">
            <label className="text-[12px] font-medium leading-4 tracking-[-0.48px] text-wl-muted">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-transparent text-[16px] font-semibold leading-6 tracking-[-0.32px] text-wl-ink placeholder:text-wl-muted focus:outline-none"
            />
          </div>
          <MobileFieldRow label="Source account" value={accounts.find((a) => a.id === sourceAccountId)?.name ?? "Select"} onClick={() => setSourceAccountPickerOpen(true)} />
          <MobileFieldRow label="Investment account" value={accounts.find((a) => a.id === investmentAccountId)?.name ?? "Select"} onClick={() => setInvestmentAccountPickerOpen(true)} />

          <MobileDateField label="Date" value={date} onChange={setDate} />

          <button type="button" onClick={() => setMoreOpen((v) => !v)} className="flex h-14 w-full items-center justify-between text-left">
            <span className="text-[14px] font-semibold leading-5 tracking-[-0.56px] text-wl-ink">More details</span>
            <Morph active={moreOpen} off="+" on="−" className="text-[18px] text-wl-muted" />
          </button>
          <Rise show={moreOpen} className="flex flex-col gap-3">
              <div className="flex h-16 flex-col justify-center gap-1 border-b border-wl-border">
                <label className="text-[12px] font-medium leading-4 tracking-[-0.48px] text-wl-muted">Notes</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add a note…"
                  className="bg-transparent text-[16px] font-semibold leading-6 tracking-[-0.32px] text-wl-ink placeholder:text-wl-muted focus:outline-none"
                />
              </div>
              <div className="flex h-16 flex-col justify-center gap-1 border-b border-wl-border">
                <label className="text-[12px] font-medium leading-4 tracking-[-0.48px] text-wl-muted">Tags</label>
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="comma, separated"
                  className="bg-transparent text-[16px] font-semibold leading-6 tracking-[-0.32px] text-wl-ink placeholder:text-wl-muted focus:outline-none"
                />
              </div>
          </Rise>

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="mt-1 flex h-14 items-center justify-center rounded-full bg-wl-accent text-[15px] font-semibold text-white transition-transform active:scale-[0.98] disabled:bg-wl-disabled disabled:text-wl-muted"
          >
            <Morph active={submitting} off="Save contribution" on="Saving…" />
          </button>
        </div>
      )}
    </MobileBottomSheet>

    {holdingPickerOpen && (
      <MobileBottomSheet
        open={holdingPickerOpen}
        onOpenChange={setHoldingPickerOpen}
        onRequestClose={() => setHoldingPickerOpen(false)}
        title="Holding"
        stacked
      >
        <MobileListPicker options={valueBasedHoldings.map((h) => ({ id: h.id, label: h.name }))} selectedId={investmentId} onSelect={selectHolding} />
      </MobileBottomSheet>
    )}

    {sourceAccountPickerOpen && (
      <MobileBottomSheet
        open={sourceAccountPickerOpen}
        onOpenChange={setSourceAccountPickerOpen}
        onRequestClose={() => setSourceAccountPickerOpen(false)}
        title="Source account"
        stacked
      >
        <MobileListPicker
          options={accounts.map((a) => ({
            id: a.id,
            label: a.name,
            subtitle: formatINR(a.balance),
            icon: <AccountIcon name={a.name} institution={a.institution} group={a.group} className="size-6 shrink-0 text-wl-ink" />,
          }))}
          selectedId={sourceAccountId}
          onSelect={(id) => {
            setSourceAccountId(id);
            setSourceAccountPickerOpen(false);
          }}
        />
      </MobileBottomSheet>
    )}

    {investmentAccountPickerOpen && (
      <MobileBottomSheet
        open={investmentAccountPickerOpen}
        onOpenChange={setInvestmentAccountPickerOpen}
        onRequestClose={() => setInvestmentAccountPickerOpen(false)}
        title="Investment account"
        stacked
      >
        <MobileListPicker
          options={accounts.map((a) => ({
            id: a.id,
            label: a.name,
            subtitle: formatINR(a.balance),
            icon: <AccountIcon name={a.name} institution={a.institution} group={a.group} className="size-6 shrink-0 text-wl-ink" />,
          }))}
          selectedId={investmentAccountId}
          onSelect={(id) => {
            setInvestmentAccountId(id);
            setInvestmentAccountPickerOpen(false);
          }}
        />
      </MobileBottomSheet>
    )}

    <MobileDiscardSheet open={confirmOpen} noun="contribution" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

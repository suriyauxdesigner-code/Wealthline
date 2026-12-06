"use client";

import * as React from "react";
import { toast } from "sonner";
import { ChartPieSliceIcon } from "@phosphor-icons/react";
import { Rise, Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileFieldRow } from "./field-row";
import { MobileListPicker } from "./list-picker";
import { MobileDateField } from "./date-field";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { MobileAccountPickerSheet, AccountFieldIcon } from "./account-picker-sheet";
import { toISODate } from "./date-picker-sheet";
import { AmountDisplay, Button, CategoryIcon, Field, TextInput } from "./ui";
import { ASSET_CLASS_LABEL, isUnitBasedAssetClass } from "@/lib/investment-selectors";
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
  const [date, setDate] = React.useState(toISODate(new Date()));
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

  const accountOptions = (selectedId: string, onPick: (id: string) => void, title: string, open: boolean, setOpen: (v: boolean) => void) => (
    <MobileAccountPickerSheet
      open={open}
      onOpenChange={setOpen}
      title={title}
      accounts={accounts}
      selectedId={selectedId}
      onSelect={(id) => {
        onPick(id);
        setOpen(false);
      }}
    />
  );
  const sourceAccount = accounts.find((a) => a.id === sourceAccountId);
  const investmentAccount = accounts.find((a) => a.id === investmentAccountId);

  return (
    <>
    <MobileBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      onRequestClose={requestClose}
      title="Investment contribution"
      footer={
        valueBasedHoldings.length > 0 ? (
          <Button fullWidth disabled={submitting} onClick={handleSubmit}>
            <Morph active={submitting} off="Save contribution" on="Saving…" />
          </Button>
        ) : undefined
      }
    >
      {valueBasedHoldings.length === 0 ? (
        <p className="type-body-m text-wl-fg-2">Add an FD, EPF, PPF, or Bonds holding first — contributions apply to those.</p>
      ) : (
        <div className="flex flex-col gap-3.5 pb-1">
          <AmountDisplay meta={selectedHolding ? `${ASSET_CLASS_LABEL[selectedHolding.assetClass]} · ${selectedHolding.name}` : undefined}>
            <input
              value={amount ? `₹${Number(amount).toLocaleString("en-IN")}` : ""}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="₹0"
              inputMode="numeric"
              aria-label="Amount"
              className="w-full bg-transparent text-center caret-wl-brand outline-none placeholder:text-wl-fg-3"
            />
          </AmountDisplay>

          <MobileFieldRow label="Holding" value={selectedHolding?.name ?? ""} leadingIcon={ChartPieSliceIcon} onClick={() => setHoldingPickerOpen(true)} />
          <Field label="Description">
            <TextInput value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Monthly contribution" />
          </Field>
          <MobileFieldRow
            label="Source account"
            value={sourceAccount?.name ?? ""}
            leading={sourceAccount ? <AccountFieldIcon account={sourceAccount} /> : undefined}
            onClick={() => setSourceAccountPickerOpen(true)}
          />
          <MobileFieldRow
            label="Investment account"
            value={investmentAccount?.name ?? ""}
            leading={investmentAccount ? <AccountFieldIcon account={investmentAccount} /> : undefined}
            onClick={() => setInvestmentAccountPickerOpen(true)}
          />

          <MobileDateField label="Date" value={date} onChange={setDate} />

          <button type="button" onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen} className="flex w-full items-center gap-3 py-1 text-left">
            <span className="flex-1 type-label-l text-wl-fg">More details</span>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-wl-line-subtle bg-wl-surface-2 type-h3 text-wl-fg-2">
              <Morph active={moreOpen} off="+" on="−" />
            </span>
          </button>
          <Rise show={moreOpen} className="flex flex-col gap-3.5">
            <Field label="Notes">
              <TextInput value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add a note…" />
            </Field>
            <Field label="Tags">
              <TextInput value={tags} onChange={(e) => setTags(e.target.value)} placeholder="comma, separated" />
            </Field>
          </Rise>
        </div>
      )}
    </MobileBottomSheet>

    <MobileBottomSheet open={holdingPickerOpen} onOpenChange={setHoldingPickerOpen} title="Holding" stacked>
      <MobileListPicker
        options={valueBasedHoldings.map((h) => ({
          id: h.id,
          label: h.name,
          subtitle: ASSET_CLASS_LABEL[h.assetClass],
          icon: <CategoryIcon icon={ChartPieSliceIcon} tone="violet" />,
        }))}
        selectedId={investmentId}
        onSelect={selectHolding}
      />
    </MobileBottomSheet>

    {accountOptions(sourceAccountId, setSourceAccountId, "Source account", sourceAccountPickerOpen, setSourceAccountPickerOpen)}
    {accountOptions(investmentAccountId, setInvestmentAccountId, "Investment account", investmentAccountPickerOpen, setInvestmentAccountPickerOpen)}

    <MobileDiscardSheet open={confirmOpen} noun="contribution" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

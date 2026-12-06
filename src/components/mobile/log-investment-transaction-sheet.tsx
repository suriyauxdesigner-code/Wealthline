"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileDateField } from "./date-field";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { toISODate } from "./date-picker-sheet";
import { AmountDisplay, Button, Field, SegmentedControl, TextInput } from "./ui";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { Investment, InvestmentTransaction, InvestmentTransactionType } from "@/lib/types";

const TYPE_LABEL: Record<InvestmentTransactionType, string> = { buy: "Buy", sell: "Sell", dividend: "Dividend" };

interface MobileLogInvestmentTransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  investment: Investment;
  editEntry?: InvestmentTransaction;
  openingBalance?: { quantity: number; price: number };
  onLogged?: () => void;
}

export function MobileLogInvestmentTransactionSheet({
  open,
  onOpenChange,
  investment,
  editEntry,
  openingBalance,
  onLogged,
}: MobileLogInvestmentTransactionSheetProps) {
  const isEdit = !!editEntry;
  const logInvestmentTransaction = useAppStore((s) => s.logInvestmentTransaction);
  const updateInvestmentTransactionEntry = useAppStore((s) => s.updateInvestmentTransactionEntry);
  const deleteInvestmentTransactionEntry = useAppStore((s) => s.deleteInvestmentTransactionEntry);

  const [type, setType] = React.useState<InvestmentTransactionType>(editEntry?.type ?? "buy");
  const [quantity, setQuantity] = React.useState(
    editEntry ? String(editEntry.quantity) : openingBalance ? String(openingBalance.quantity) : ""
  );
  const [price, setPrice] = React.useState(
    editEntry
      ? String(editEntry.price)
      : openingBalance
        ? String(openingBalance.price)
        : investment.currentPrice
          ? String(investment.currentPrice)
          : ""
  );
  const [amount, setAmount] = React.useState(editEntry?.type === "dividend" ? String(editEntry.price) : "");
  const [date, setDate] = React.useState(editEntry?.date ?? toISODate(new Date()));
  const [submitting, setSubmitting] = React.useState(false);

  const isDividend = type === "dividend";
  const numericQuantity = Number(quantity);
  const numericPrice = Number(price);
  const value = numericQuantity && numericPrice ? numericQuantity * numericPrice : 0;

  const isDirty = useIsDirty({ type, quantity, price, amount, date });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  async function handleSubmit() {
    const input = isDividend
      ? { type, quantity: 1, price: Number(amount), date }
      : { type, quantity: numericQuantity, price: numericPrice, date };
    if (!input.quantity || !input.price) return;

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateInvestmentTransactionEntry(investment.id, editEntry!.id, input);
        toast.success(`${TYPE_LABEL[type]} updated`, { description: investment.name });
      } else {
        await logInvestmentTransaction(investment.id, input);
        toast.success(`${TYPE_LABEL[type]} logged`, { description: investment.name });
      }
      onOpenChange(false);
      onLogged?.();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editEntry) return;
    await deleteInvestmentTransactionEntry(investment.id, editEntry.id);
    toast.success("Transaction removed");
    onOpenChange(false);
    onLogged?.();
  }

  const typeOptions = (Object.keys(TYPE_LABEL) as InvestmentTransactionType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }));

  return (
    <>
    <MobileBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      onRequestClose={requestClose}
      title={isEdit ? "Edit transaction" : "Log transaction"}
      footer={
        <div className="flex flex-col gap-2">
          <Button fullWidth disabled={submitting} onClick={handleSubmit}>
            <Morph active={submitting} off={isEdit ? "Save changes" : "Log transaction"} on="Saving…" />
          </Button>
          {isEdit && (
            <Button variant="ghost" fullWidth onClick={handleDelete} className="text-wl-fg-danger">
              Delete transaction
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-3.5 pb-1">
        {openingBalance && !isEdit && (
          <p className="rounded-wl-lg bg-wl-brand-subtle p-3 type-body-s text-wl-fg-brand">
            We found {openingBalance.quantity.toLocaleString("en-IN")} units at {formatINR(openingBalance.price, { decimals: 4 })} avg. cost with
            no logged history — pre-filled below as your opening Buy.
          </p>
        )}
        <SegmentedControl options={typeOptions} value={type} onChange={setType} />

        <AmountDisplay
          label={isDividend ? "Amount received" : type === "buy" ? "Total cost" : "Total proceeds"}
          meta={`${investment.name}${!isDividend && numericQuantity ? ` · ${numericQuantity.toLocaleString("en-IN")} units` : ""}`}
        >
          {isDividend ? (
            <input
              value={amount ? `₹${amount}` : ""}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="₹0"
              inputMode="decimal"
              aria-label="Amount received"
              className="w-full bg-transparent text-center caret-wl-brand outline-none placeholder:text-wl-fg-3"
            />
          ) : (
            <span className={value > 0 ? "text-wl-fg" : "text-wl-fg-3"}>{formatINR(value, { decimals: value % 1 ? 2 : 0 })}</span>
          )}
        </AmountDisplay>

        {!isDividend && (
          <>
            <Field label="Quantity / units">
              <TextInput
                value={quantity}
                onChange={(e) => setQuantity(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="0"
                inputMode="decimal"
              />
            </Field>
            <Field label="Price / NAV">
              <TextInput
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="0"
                inputMode="decimal"
              />
            </Field>
          </>
        )}

        <MobileDateField label="Date" value={date} onChange={setDate} />
      </div>
    </MobileBottomSheet>

    <MobileDiscardSheet open={confirmOpen} noun="transaction" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

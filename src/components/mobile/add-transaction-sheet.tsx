"use client";

import * as React from "react";
import { toast } from "sonner";
import { ScanLine } from "lucide-react";

import { Rise, Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileFieldRow } from "./field-row";
import { MobileListPicker } from "./list-picker";
import { MobileDateField } from "./date-field";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { Switch } from "@/components/ui/switch";
import { resolveIcon } from "@/components/finance/icon-map";
import { AccountIcon } from "@/components/finance/account-icon";
import { MobileMerchantField } from "./merchant-autocomplete-field";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import { useReceiptScan } from "@/hooks/use-receipt-scan";
import type { Transaction, TransactionType } from "@/lib/types";

type MobileTransactionType = Extract<TransactionType, "expense" | "income" | "transfer">;

const SHEET_TITLE: Record<MobileTransactionType, string> = {
  expense: "Add expense",
  income: "Add income",
  transfer: "Transfer money",
};

const EDIT_SHEET_TITLE: Record<MobileTransactionType, string> = {
  expense: "Edit expense",
  income: "Edit income",
  transfer: "Edit transfer",
};

const SAVE_LABEL: Record<MobileTransactionType, string> = {
  expense: "Save expense",
  income: "Save income",
  transfer: "Save transfer",
};

const TYPE_TO_CATEGORY_KIND: Record<MobileTransactionType, string> = {
  expense: "expense",
  income: "income",
  transfer: "transfer",
};

const FROM_ACCOUNT_LABEL: Record<MobileTransactionType, string> = {
  expense: "Paid from",
  income: "Received in",
  transfer: "From account",
};

type PickerTarget = "category" | "fromAccount" | "toAccount" | "debt";

interface MobileAddTransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: MobileTransactionType;
  editTransaction?: Transaction;
}

export function MobileAddTransactionSheet({
  open,
  onOpenChange,
  defaultType = "expense",
  editTransaction,
}: MobileAddTransactionSheetProps) {
  const isEdit = !!editTransaction;
  const type = (editTransaction?.type as MobileTransactionType | undefined) ?? defaultType;

  const accounts = useAppStore((s) => s.accounts);
  const categories = useAppStore((s) => s.categories);
  const liabilities = useAppStore((s) => s.liabilities);
  const transactions = useAppStore((s) => s.transactions);
  const addTransaction = useAppStore((s) => s.addTransaction);
  const updateTransaction = useAppStore((s) => s.updateTransaction);
  const pastMerchantNames = React.useMemo(() => transactions.map((t) => t.merchant), [transactions]);

  const [pickerTarget, setPickerTarget] = React.useState<PickerTarget | null>(null);

  const [amount, setAmount] = React.useState(editTransaction ? String(editTransaction.amount) : "");
  const [merchant, setMerchant] = React.useState(editTransaction?.merchant ?? "");
  const [categoryId, setCategoryId] = React.useState(editTransaction?.categoryId ?? "");
  const [accountId, setAccountId] = React.useState(editTransaction?.accountId ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = React.useState(editTransaction?.toAccountId ?? "");
  const [liabilityId, setLiabilityId] = React.useState(editTransaction?.liabilityId ?? "");
  const [date, setDate] = React.useState(editTransaction?.date ?? new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = React.useState(editTransaction?.notes ?? "");
  const [tags, setTags] = React.useState(editTransaction?.tags?.join(", ") ?? "");
  const [recurring, setRecurring] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const relevantCategories = categories.filter((c) => c.kind === TYPE_TO_CATEGORY_KIND[type]);
  const showDebtField = type === "expense" || type === "transfer";

  const receiptInputRef = React.useRef<HTMLInputElement>(null);
  const { scanning, scan } = useReceiptScan();
  async function handleReceiptFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const parsed = await scan(file);
    if (!parsed) return;

    if (parsed.merchant) setMerchant(parsed.merchant);
    if (parsed.amount) setAmount(String(parsed.amount));
    if (parsed.date) setDate(parsed.date);
    if (parsed.suggestedCategoryName) {
      const match = relevantCategories.find((c) => c.name.toLowerCase() === parsed.suggestedCategoryName!.toLowerCase());
      if (match) setCategoryId(match.id);
    }
    const extra = [parsed.paymentMethod, parsed.referenceId ? `Ref: ${parsed.referenceId}` : null].filter(Boolean).join(" · ");
    if (extra) setNotes((prev) => (prev ? `${prev}\n${extra}` : extra));
  }

  const isDirty = useIsDirty({ amount, merchant, categoryId, accountId, toAccountId, liabilityId, date, notes, tags, recurring });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  function openPicker(target: PickerTarget) {
    setPickerTarget(target);
  }

  async function handleSubmit() {
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0 || !merchant || !accountId) return;
    if (type === "transfer" && !toAccountId) return;

    const fallbackCategory = relevantCategories[0]?.id ?? categories[0]?.id ?? "";
    const payload = {
      type: type as TransactionType,
      amount: numericAmount,
      merchant,
      categoryId: categoryId || fallbackCategory,
      accountId,
      toAccountId: type === "transfer" ? toAccountId || undefined : undefined,
      liabilityId: showDebtField ? liabilityId || undefined : undefined,
      date,
      notes: notes || undefined,
      tags: tags
        ? tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : undefined,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateTransaction(editTransaction!.id, payload);
        toast.success("Transaction updated", { description: merchant });
      } else {
        await addTransaction(payload);
        toast.success(`${type[0].toUpperCase()}${type.slice(1)} added`, { description: merchant });
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  const pickerConfig = (() => {
    if (pickerTarget === "category") {
      return {
        title: `${type[0].toUpperCase()}${type.slice(1)} category`,
        options: relevantCategories.map((c) => ({
          id: c.id,
          label: c.name,
          icon: React.createElement(resolveIcon(c.icon), { className: "size-6 text-wl-ink", strokeWidth: 1.75 }),
        })),
        selectedId: categoryId,
        onSelect: (id: string) => {
          setCategoryId(id);
          setPickerTarget(null);
        },
      };
    }
    if (pickerTarget === "fromAccount") {
      return {
        title: FROM_ACCOUNT_LABEL[type],
        options: accounts.map((a) => ({
          id: a.id,
          label: a.name,
          subtitle: formatINR(a.balance),
          icon: <AccountIcon name={a.name} institution={a.institution} group={a.group} className="size-6 shrink-0 text-wl-ink" />,
        })),
        selectedId: accountId,
        onSelect: (id: string) => {
          setAccountId(id);
          setPickerTarget(null);
        },
      };
    }
    if (pickerTarget === "toAccount") {
      return {
        title: "To account",
        options: accounts.filter((a) => a.id !== accountId).map((a) => ({
          id: a.id,
          label: a.name,
          subtitle: formatINR(a.balance),
          icon: <AccountIcon name={a.name} institution={a.institution} group={a.group} className="size-6 shrink-0 text-wl-ink" />,
        })),
        selectedId: toAccountId,
        onSelect: (id: string) => {
          setToAccountId(id);
          setPickerTarget(null);
        },
      };
    }
    if (pickerTarget === "debt") {
      return {
        title: "Pay toward a debt",
        options: [{ id: "", label: "None" }, ...liabilities.map((l) => ({ id: l.id, label: l.name }))],
        selectedId: liabilityId,
        onSelect: (id: string) => {
          setLiabilityId(id);
          setPickerTarget(null);
        },
      };
    }
    return null;
  })();

  const title = isEdit ? EDIT_SHEET_TITLE[type] : SHEET_TITLE[type];
  const noun = type === "transfer" ? "transfer" : type;

  return (
    <>
    <MobileBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      onRequestClose={requestClose}
      title={title}
    >
        <div className="flex flex-col gap-3">
          {type === "expense" && !isEdit && (
            <div className="flex flex-col gap-1">
              <input
                ref={receiptInputRef}
                type="file"
                accept="image/*"
                onChange={handleReceiptFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={scanning}
                onClick={() => receiptInputRef.current?.click()}
                className="flex h-12 items-center justify-center gap-2 rounded-full border border-wl-border text-[14px] font-semibold text-wl-ink disabled:opacity-60"
              >
                <ScanLine className="size-[18px]" strokeWidth={1.75} />
                {scanning ? "Scanning screenshot…" : "Upload payment screenshot"}
              </button>
              <p className="text-[12px] font-medium leading-4 tracking-[-0.48px] text-wl-muted">
                Reads what it can and fills in the fields below — review before saving.
              </p>
            </div>
          )}

          <div className="flex flex-col items-start gap-1">
            <label htmlFor="mobile-tx-amount" className="text-[12px] font-medium leading-4 tracking-[-0.48px] text-wl-muted">
              Amount · INR
            </label>
            <input
              id="mobile-tx-amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="0"
              inputMode="decimal"
              className="w-full bg-transparent text-[48px] font-semibold leading-[56px] tracking-[-3.84px] text-wl-ink placeholder:text-wl-disabled focus:outline-none"
            />
          </div>

          <div className="flex flex-col">
            <MobileMerchantField
              label={type === "income" ? "Source" : "Merchant / description"}
              placeholder={type === "income" ? "e.g. Salary" : "e.g. Swiggy"}
              value={merchant}
              onChange={setMerchant}
              pastMerchantNames={pastMerchantNames}
              categoryIcon={categories.find((c) => c.id === categoryId)?.icon ?? relevantCategories[0]?.icon ?? "MoreHorizontal"}
            />

            {type !== "transfer" && (
              <MobileFieldRow
                label="Category"
                value={categories.find((c) => c.id === categoryId)?.name ?? relevantCategories[0]?.name ?? "Select"}
                onClick={() => openPicker("category")}
              />
            )}

            <MobileFieldRow
              label={FROM_ACCOUNT_LABEL[type]}
              value={accounts.find((a) => a.id === accountId)?.name ?? "Select"}
              onClick={() => openPicker("fromAccount")}
            />

            {type === "transfer" && (
              <MobileFieldRow
                label="To account"
                value={accounts.find((a) => a.id === toAccountId)?.name ?? "Select"}
                onClick={() => openPicker("toAccount")}
              />
            )}

            <MobileDateField label="Date" value={date} onChange={setDate} />

            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="flex h-14 w-full items-center justify-between text-left"
            >
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold leading-5 tracking-[-0.56px] text-wl-ink">More details</span>
                {!moreOpen && (
                  <span className="text-[12px] font-medium leading-4 tracking-[-0.48px] text-wl-muted">
                    Notes, tags{showDebtField ? ", recurring or debt payment" : " or recurring"}
                  </span>
                )}
              </div>
              <Morph active={moreOpen} off="+" on="−" className="text-[18px] text-wl-muted" />
            </button>

            <Rise show={moreOpen} className="flex flex-col gap-3 pb-1">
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
                {showDebtField && liabilities.length > 0 && (
                  <MobileFieldRow
                    label="Pay toward a debt"
                    value={liabilities.find((l) => l.id === liabilityId)?.name ?? "None"}
                    onClick={() => openPicker("debt")}
                  />
                )}
                {!isEdit && (
                  <div className="flex h-14 items-center justify-between border-b border-wl-border last:border-b-0">
                    <span className="text-[14px] font-semibold leading-5 tracking-[-0.56px] text-wl-ink">Repeat monthly</span>
                    <Switch checked={recurring} onCheckedChange={setRecurring} />
                  </div>
                )}
            </Rise>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="flex h-14 items-center justify-center rounded-full bg-wl-accent text-[15px] font-semibold text-white transition-transform active:scale-[0.98] disabled:bg-wl-disabled disabled:text-wl-muted"
          >
            <Morph active={submitting} off={isEdit ? "Save changes" : SAVE_LABEL[type]} on="Saving…" />
          </button>
        </div>
    </MobileBottomSheet>

    {pickerTarget && pickerConfig && (
      <MobileBottomSheet
        open={!!pickerTarget}
        onOpenChange={(v) => !v && setPickerTarget(null)}
        onRequestClose={() => setPickerTarget(null)}
        title={pickerConfig.title}
        stacked
      >
        <MobileListPicker options={pickerConfig.options} selectedId={pickerConfig.selectedId} onSelect={pickerConfig.onSelect} />
      </MobileBottomSheet>
    )}

    <MobileDiscardSheet open={confirmOpen} noun={noun} onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

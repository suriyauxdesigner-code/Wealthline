"use client";

import * as React from "react";
import { toast } from "sonner";
import { ChartPieSliceIcon, ScanIcon } from "@phosphor-icons/react";
import { Rise, Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileFieldRow } from "./field-row";
import { MobileListPicker } from "./list-picker";
import { MobileDateField } from "./date-field";
import { MobileTimeField, toTimeValue } from "./time-field";
import { MobileCategoryPickerSheet } from "./category-picker-sheet";
import { MobileAccountPickerSheet, AccountFieldIcon } from "./account-picker-sheet";
import { parseISODate, toISODate } from "./date-picker-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { MobileMerchantField } from "./merchant-autocomplete-field";
import { AmountDisplay, Button, CategoryIcon, Field, SegmentedControl, TextInput, Toggle } from "./ui";
import { resolveIcon } from "@/components/finance/icon-map";
import { formatINR } from "@/lib/calculations";
import { ASSET_CLASS_LABEL, isUnitBasedAssetClass } from "@/lib/investment-selectors";
import * as investmentTransactionsRepo from "@/lib/repositories/investment-transactions";
import { useAppStore } from "@/lib/store";
import { useReceiptScan } from "@/hooks/use-receipt-scan";
import { cn } from "@/lib/utils";
import type { Account, Investment, Transaction, TransactionType } from "@/lib/types";

type BuySell = "buy" | "sell";

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
  { value: "investment", label: "Invest" },
];

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: "Expense",
  income: "Income",
  transfer: "Transfer",
  investment: "Investment",
};

const SAVE_LABEL: Record<TransactionType, string> = {
  expense: "Save expense",
  income: "Save income",
  transfer: "Save transfer",
  investment: "Save investment",
};

const FROM_ACCOUNT_LABEL: Record<TransactionType, string> = {
  expense: "Paid from",
  income: "Received in",
  transfer: "From",
  investment: "Paid from",
};

const BUY_SELL_OPTIONS: { value: BuySell; label: string }[] = [
  { value: "buy", label: "Buy" },
  { value: "sell", label: "Sell" },
];

type PickerTarget = "category" | "fromAccount" | "toAccount" | "debt" | "holding";

export interface MobileAddTransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: TransactionType;
  editTransaction?: Transaction;
}

/** "₹1,25,000.5" from the raw "125000.5" the user typed. */
function formatAmountInput(raw: string): string {
  if (!raw) return "";
  const [int, dec] = raw.split(".");
  const intFmt = int ? Number(int).toLocaleString("en-IN") : "0";
  return `₹${intFmt}${raw.includes(".") ? `.${dec ?? ""}` : ""}`;
}

function sanitizeAmount(input: string): string {
  const digits = input.replace(/[^0-9.]/g, "");
  const [int, ...rest] = digits.split(".");
  const cleanInt = int.replace(/^0+(?=\d)/, "");
  if (rest.length === 0) return cleanInt;
  return `${cleanInt}.${rest.join("").slice(0, 2)}`;
}

/** "Today" / "Yesterday" / "06 Dec 2026" for the amount meta line. */
function shortDateLabel(value: string): string {
  const iso = value.slice(0, 10);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (iso === toISODate(today)) return "Today";
  if (iso === toISODate(yesterday)) return "Yesterday";
  return parseISODate(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/**
 * Figma flow "3 · Add transaction": one "Add" sheet with an Expense /
 * Income / Transfer / Invest segmented control, the Amount input, select
 * fields that open stacked picker sheets (category / account / date), the
 * merchant field (autocomplete + Brandfetch logos), "Scan receipt or UPI
 * screenshot", and the primary CTA in the sheet footer. Also the "Edit
 * transaction" sheet when `editTransaction` is set.
 *
 * Every open starts from a fresh form (the FAB keeps this mounted).
 */
export function MobileAddTransactionSheet(props: MobileAddTransactionSheetProps) {
  const [session, setSession] = React.useState(0);
  const [prevOpen, setPrevOpen] = React.useState(props.open);
  if (props.open !== prevOpen) {
    setPrevOpen(props.open);
    if (props.open) setSession((s) => s + 1);
  }
  return <AddTransactionForm key={session} {...props} />;
}

function AddTransactionForm({ open, onOpenChange, defaultType = "expense", editTransaction }: MobileAddTransactionSheetProps) {
  const isEdit = !!editTransaction;

  const accounts = useAppStore((s) => s.accounts);
  const categories = useAppStore((s) => s.categories);
  const liabilities = useAppStore((s) => s.liabilities);
  const investments = useAppStore((s) => s.investments);
  const transactions = useAppStore((s) => s.transactions);
  const addTransaction = useAppStore((s) => s.addTransaction);
  const updateTransaction = useAppStore((s) => s.updateTransaction);
  const linkInvestmentTransaction = useAppStore((s) => s.linkInvestmentTransaction);
  const updateLinkedInvestmentTransaction = useAppStore((s) => s.updateLinkedInvestmentTransaction);
  const unlinkInvestmentTransaction = useAppStore((s) => s.unlinkInvestmentTransaction);
  const pastMerchantNames = React.useMemo(() => transactions.map((t) => t.merchant), [transactions]);

  const [type, setType] = React.useState<TransactionType>(editTransaction?.type ?? defaultType);
  const [pickerTarget, setPickerTarget] = React.useState<PickerTarget | null>(null);

  const [amount, setAmount] = React.useState(editTransaction ? String(editTransaction.amount) : "");
  const [merchant, setMerchant] = React.useState(editTransaction?.merchant ?? "");
  const [categoryId, setCategoryId] = React.useState(editTransaction?.categoryId ?? "");
  const [accountId, setAccountId] = React.useState(editTransaction?.accountId ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = React.useState(editTransaction?.toAccountId ?? "");
  const [liabilityId, setLiabilityId] = React.useState(editTransaction?.liabilityId ?? "");
  const [date, setDate] = React.useState(editTransaction?.date ?? toISODate(new Date()));
  // Transaction time — defaults to now; an edited entry keeps its own time.
  const [time, setTime] = React.useState(() =>
    toTimeValue(editTransaction?.createdAt ? new Date(editTransaction.createdAt) : new Date())
  );
  const [notes, setNotes] = React.useState(editTransaction?.notes ?? "");
  const [tags, setTags] = React.useState(editTransaction?.tags?.join(", ") ?? "");
  const [recurring, setRecurring] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [attempted, setAttempted] = React.useState(false);
  const [scanned, setScanned] = React.useState(false);

  // Invest tab — same model as the desktop Add Transaction dialog: picking
  // a holding logs a Buy/Sell against it (unit-based, via the linked
  // investment_transactions ledger) or adds to its invested total
  // (FD/EPF/PPF/Bonds), on top of moving money between accounts.
  const [investmentId, setInvestmentId] = React.useState(editTransaction?.investmentId ?? "");
  const [direction, setDirection] = React.useState<BuySell>("buy");
  const [units, setUnits] = React.useState("");
  const [investTouched, setInvestTouched] = React.useState(false);
  const [linkedLedgerId, setLinkedLedgerId] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    if (!editTransaction?.investmentId) return;
    let cancelled = false;
    investmentTransactionsRepo.getInvestmentTransactionByLinkedTransaction(editTransaction.id).then((ledger) => {
      if (cancelled || !ledger) return;
      setLinkedLedgerId(ledger.id);
      setDirection(ledger.type === "sell" ? "sell" : "buy");
      setUnits(String(ledger.quantity));
    });
    return () => {
      cancelled = true;
    };
  }, [editTransaction?.id, editTransaction?.investmentId]);

  const isInvest = type === "investment";
  const selectedInvestment = investments.find((i) => i.id === investmentId);
  const isUnitBased = isInvest && !!selectedInvestment && isUnitBasedAssetClass(selectedInvestment.assetClass);
  const isSell = isUnitBased && direction === "sell";
  const relevantCategories = categories.filter((c) => c.kind === type);
  const chosenCategory = categories.find((c) => c.id === categoryId);
  const selectedCategory = chosenCategory?.kind === type ? chosenCategory : relevantCategories[0];
  const showDebtField = (type === "expense" || type === "transfer") && liabilities.length > 0;
  const fromAccount = accounts.find((a) => a.id === accountId);
  const toAccount = accounts.find((a) => a.id === toAccountId);

  // Transfers have no merchant field in the design — describe them by their
  // destination (an edited transfer keeps its existing description). A
  // picked holding names an investment, as on desktop.
  const effectiveMerchant =
    isInvest && selectedInvestment
      ? selectedInvestment.name
      : merchant.trim() || (type === "transfer" && toAccount ? `Transfer to ${toAccount.name}` : "");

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
    if (parsed.merchant || parsed.amount || parsed.date) setScanned(true);
  }

  const fieldsDirty = useIsDirty({ amount, merchant, categoryId, accountId, toAccountId, liabilityId, date, time, notes, tags, recurring, investmentId });
  const isDirty = fieldsDirty || investTouched;
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  function changeType(next: TransactionType) {
    setType(next);
    setAttempted(false);
  }

  function applyInvestmentAccountRoles(inv: Investment, dir: BuySell) {
    if (dir === "sell") {
      setAccountId(inv.accountId);
      setToAccountId((prev) => (prev && prev !== inv.accountId ? prev : (accounts.find((a) => a.id !== inv.accountId)?.id ?? prev)));
    } else {
      setToAccountId(inv.accountId);
      // Money normally moves from a bank into the broker — if the source is
      // already the holding's own account, swap to a different one.
      setAccountId((prev) => (prev === inv.accountId ? (accounts.find((a) => a.id !== inv.accountId)?.id ?? prev) : prev));
    }
  }

  function selectHolding(id: string) {
    const nextId = id === "none" ? "" : id;
    setInvestmentId(nextId);
    setPickerTarget(null);
    const inv = investments.find((i) => i.id === nextId);
    if (!inv) return;
    setMerchant(inv.name);
    if (isUnitBasedAssetClass(inv.assetClass)) applyInvestmentAccountRoles(inv, direction);
    else setToAccountId(inv.accountId);
  }

  function changeDirection(next: BuySell) {
    setDirection(next);
    setInvestTouched(true);
    if (selectedInvestment && isUnitBasedAssetClass(selectedInvestment.assetClass)) applyInvestmentAccountRoles(selectedInvestment, next);
  }

  // Keeps the investment_transactions ledger (unit-based holdings only) in
  // sync with this transaction — create, update, move holding, or unlink.
  async function syncInvestmentLedger(transactionId: string, isoDate: string, quantity: number, price: number) {
    const wasLinkedTo = editTransaction?.investmentId;
    const wasUnitBasedLinked = !!linkedLedgerId;

    if (isUnitBased && investmentId) {
      const details = { type: direction, quantity, price, date: isoDate };
      if (wasUnitBasedLinked && wasLinkedTo === investmentId) {
        await updateLinkedInvestmentTransaction(linkedLedgerId!, investmentId, details);
      } else {
        if (wasUnitBasedLinked && wasLinkedTo) await unlinkInvestmentTransaction(linkedLedgerId!, wasLinkedTo);
        await linkInvestmentTransaction(transactionId, investmentId, details);
      }
    } else if (wasUnitBasedLinked && wasLinkedTo) {
      await unlinkInvestmentTransaction(linkedLedgerId!, wasLinkedTo);
    }
  }

  const numericAmount = Number(amount);
  const numericUnits = Number(units);
  const amountInvalid = attempted && !(numericAmount > 0);
  const merchantInvalid = attempted && !effectiveMerchant;
  const accountInvalid = attempted && !accountId;
  const toAccountInvalid = attempted && type === "transfer" && !toAccountId;
  const unitsInvalid = attempted && isUnitBased && !(numericUnits > 0);

  async function handleSubmit() {
    setAttempted(true);
    if (!numericAmount || numericAmount <= 0 || !effectiveMerchant || !accountId) return;
    if (type === "transfer" && !toAccountId) return;
    if (isUnitBased && !(numericUnits > 0)) return;

    const fallbackCategory = relevantCategories[0]?.id ?? categories[0]?.id ?? "";
    const isoDate = date.slice(0, 10);
    const payload = {
      type,
      amount: numericAmount,
      merchant: effectiveMerchant,
      categoryId: (chosenCategory?.kind === type ? categoryId : "") || fallbackCategory,
      accountId,
      toAccountId: type === "transfer" || isInvest ? toAccountId || undefined : undefined,
      liabilityId: showDebtField ? liabilityId || undefined : undefined,
      investmentId: isInvest ? investmentId || undefined : undefined,
      date,
      createdAt: new Date(`${isoDate}T${time}:00`).toISOString(),
      notes: notes || undefined,
      tags: tags
        ? tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : undefined,
    };
    const price = isUnitBased ? numericAmount / numericUnits : 0;

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateTransaction(editTransaction!.id, payload);
        if (isInvest || linkedLedgerId) await syncInvestmentLedger(editTransaction!.id, isoDate, numericUnits, price);
        toast.success("Transaction updated", { description: effectiveMerchant });
      } else {
        const created = await addTransaction(payload);
        if (created && isInvest) await syncInvestmentLedger(created.id, isoDate, numericUnits, price);
        toast.success(`${TYPE_LABEL[type]} added`, { description: effectiveMerchant });
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  // ── Amount meta line ────────────────────────────────────────────────────
  const dateLabel = shortDateLabel(date);
  let meta: React.ReactNode;
  if (amountInvalid) meta = <span className="text-wl-fg-danger">Enter an amount</span>;
  else if (type === "transfer") meta = "Moves money — not counted as spending";
  else if (isUnitBased && numericUnits > 0 && numericAmount > 0)
    meta = `${dateLabel} · ${numericUnits.toLocaleString("en-IN")} units @ ${formatINR(numericAmount / numericUnits, { decimals: 2 })}`;
  else if (isInvest) meta = `${dateLabel} · ${selectedInvestment ? ASSET_CLASS_LABEL[selectedInvestment.assetClass] : "General"}`;
  else meta = [dateLabel, fromAccount?.name].filter(Boolean).join(" · ");

  const accountLeading = (a: Account | undefined) => (a ? <AccountFieldIcon account={a} /> : undefined);
  const showScan = (type === "expense" || type === "income") && !isEdit && !scanned;
  const showMerchant = type === "expense" || type === "income" || (isInvest && !selectedInvestment);
  const showRepeat = !isEdit && type !== "transfer" && !isInvest;
  const noun = isEdit ? "changes" : TYPE_LABEL[type].toLowerCase();

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title={isEdit ? "Edit transaction" : "Add"}
        footer={
          <Button fullWidth disabled={submitting} onClick={handleSubmit}>
            <Morph active={submitting} off={isEdit ? "Save changes" : SAVE_LABEL[type]} on="Saving…" />
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={changeType} />

          <Rise show={scanned} className="flex items-center gap-3 rounded-wl-lg bg-wl-brand-subtle p-3">
            <CategoryIcon icon={ScanIcon} tone="violet" size="s" />
            <p className="flex-1 type-body-m text-wl-fg-brand">Filled from your UPI screenshot — check the details before saving.</p>
          </Rise>

          <AmountDisplay meta={meta}>
            <input
              value={formatAmountInput(amount)}
              onChange={(e) => setAmount(sanitizeAmount(e.target.value))}
              placeholder="₹0"
              inputMode="decimal"
              aria-label="Amount"
              aria-invalid={amountInvalid || undefined}
              className="w-full bg-transparent text-center caret-wl-brand outline-none placeholder:text-wl-fg-3"
            />
          </AmountDisplay>

          {isInvest && (
            <MobileFieldRow
              label="Investment"
              value={selectedInvestment?.name ?? "General (no specific holding)"}
              leadingIcon={ChartPieSliceIcon}
              onClick={() => setPickerTarget("holding")}
            />
          )}

          {isUnitBased && <SegmentedControl options={BUY_SELL_OPTIONS} value={direction} onChange={changeDirection} />}

          {(type === "expense" || type === "income") && (
            <MobileFieldRow
              label="Category"
              value={selectedCategory?.name ?? ""}
              placeholder="Choose a category"
              leadingIcon={selectedCategory ? resolveIcon(selectedCategory.icon) : undefined}
              onClick={() => setPickerTarget("category")}
            />
          )}

          {isSell ? (
            <MobileFieldRow
              label="Received in"
              value={toAccount?.name ?? ""}
              placeholder="Choose an account"
              leading={accountLeading(toAccount)}
              onClick={() => setPickerTarget("toAccount")}
            />
          ) : (
            <MobileFieldRow
              label={FROM_ACCOUNT_LABEL[type]}
              value={fromAccount?.name ?? ""}
              placeholder="Choose an account"
              leading={accountLeading(fromAccount)}
              invalid={accountInvalid}
              onClick={() => setPickerTarget("fromAccount")}
            />
          )}

          {type === "transfer" && (
            <MobileFieldRow
              label="To"
              value={toAccount?.name ?? ""}
              placeholder="Choose an account"
              leading={accountLeading(toAccount)}
              invalid={toAccountInvalid}
              onClick={() => setPickerTarget("toAccount")}
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <MobileDateField label="Date" value={date} onChange={setDate} />
            <MobileTimeField label="Time" value={time} onChange={setTime} />
          </div>

          {showMerchant && (
            <MobileMerchantField
              label={type === "expense" ? "Merchant" : type === "income" ? "From" : "Description"}
              placeholder={type === "expense" ? "e.g. Swiggy" : type === "income" ? "e.g. Employer or client" : "e.g. Monthly SIP"}
              value={merchant}
              onChange={setMerchant}
              pastMerchantNames={pastMerchantNames}
              categoryIcon={selectedCategory?.icon ?? "MoreHorizontal"}
              invalid={merchantInvalid}
            />
          )}

          {type === "transfer" && (
            <Field label="Note">
              <TextInput value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Card bill for Nov" />
            </Field>
          )}

          {isUnitBased && (
            <Field label="Units" error={unitsInvalid ? "Enter the units bought or sold" : undefined} helper="Price / NAV is worked out as amount ÷ units">
              <TextInput
                value={units}
                onChange={(e) => {
                  setUnits(e.target.value.replace(/[^0-9.]/g, ""));
                  setInvestTouched(true);
                }}
                placeholder="e.g. 35.12"
                inputMode="decimal"
                invalid={unitsInvalid}
              />
            </Field>
          )}

          <button type="button" onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen} className="flex w-full items-center gap-3 py-1 text-left">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="type-label-l text-wl-fg">More details</span>
              {!moreOpen && (
                <span className="type-body-s text-wl-fg-3">
                  {type === "transfer" ? "Tags" : "Notes, tags"}
                  {showDebtField ? ", debt payment" : ""}
                  {showRepeat ? " or repeat monthly" : ""}
                </span>
              )}
            </span>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-wl-line-subtle bg-wl-surface-2 type-h3 text-wl-fg-2">
              <Morph active={moreOpen} off="+" on="−" />
            </span>
          </button>

          <Rise show={moreOpen} className="flex flex-col gap-3.5">
            {type !== "transfer" && (
              <Field label="Notes">
                <TextInput value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add a note…" />
              </Field>
            )}
            <Field label="Tags">
              <TextInput value={tags} onChange={(e) => setTags(e.target.value)} placeholder="comma, separated" />
            </Field>
            {showDebtField && (
              <MobileFieldRow
                label="Pay toward a debt"
                value={liabilities.find((l) => l.id === liabilityId)?.name ?? "None"}
                onClick={() => setPickerTarget("debt")}
              />
            )}
            {showRepeat && (
              <div className="flex items-center justify-between gap-3">
                <span className="type-label-l text-wl-fg">Repeat monthly</span>
                <Toggle checked={recurring} onCheckedChange={setRecurring} label="Repeat monthly" />
              </div>
            )}
          </Rise>

          {showScan && (
            <>
              <input ref={receiptInputRef} type="file" accept="image/*" onChange={handleReceiptFile} className="hidden" />
              <Button
                variant="tertiary"
                fullWidth
                leadingIcon={ScanIcon}
                iconWeight="fill"
                disabled={scanning}
                onClick={() => receiptInputRef.current?.click()}
                className={cn(scanning && "animate-pulse")}
              >
                <Morph active={scanning} off="Scan receipt or UPI screenshot" on="Reading screenshot…" />
              </Button>
            </>
          )}
        </div>
      </MobileBottomSheet>

      <MobileCategoryPickerSheet
        open={pickerTarget === "category"}
        onOpenChange={(v) => !v && setPickerTarget(null)}
        categories={relevantCategories}
        selectedId={selectedCategory?.id ?? ""}
        onSelect={(id) => {
          setCategoryId(id);
          setPickerTarget(null);
        }}
      />

      <MobileAccountPickerSheet
        open={pickerTarget === "fromAccount"}
        onOpenChange={(v) => !v && setPickerTarget(null)}
        title={FROM_ACCOUNT_LABEL[type]}
        accounts={accounts}
        selectedId={accountId}
        onSelect={(id) => {
          setAccountId(id);
          setPickerTarget(null);
        }}
      />

      <MobileAccountPickerSheet
        open={pickerTarget === "toAccount"}
        onOpenChange={(v) => !v && setPickerTarget(null)}
        title={isSell ? "Received in" : "To"}
        accounts={accounts.filter((a) => a.id !== accountId)}
        selectedId={toAccountId}
        onSelect={(id) => {
          setToAccountId(id);
          setPickerTarget(null);
        }}
      />

      <MobileBottomSheet open={pickerTarget === "debt"} onOpenChange={(v) => !v && setPickerTarget(null)} title="Pay toward a debt" stacked>
        <MobileListPicker
          options={[{ id: "", label: "None" }, ...liabilities.map((l) => ({ id: l.id, label: l.name }))]}
          selectedId={liabilityId}
          onSelect={(id) => {
            setLiabilityId(id);
            setPickerTarget(null);
          }}
        />
      </MobileBottomSheet>

      <MobileBottomSheet open={pickerTarget === "holding"} onOpenChange={(v) => !v && setPickerTarget(null)} title="Investment" stacked>
        <MobileListPicker
          options={[
            { id: "none", label: "General (no specific holding)", icon: <CategoryIcon icon={ChartPieSliceIcon} tone="neutral" /> },
            ...investments.map((inv) => ({
              id: inv.id,
              label: inv.name,
              subtitle: ASSET_CLASS_LABEL[inv.assetClass],
              icon: <CategoryIcon icon={ChartPieSliceIcon} tone="violet" />,
            })),
          ]}
          selectedId={investmentId || "none"}
          onSelect={selectHolding}
        />
      </MobileBottomSheet>

      <MobileDiscardSheet open={confirmOpen} noun={noun} onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

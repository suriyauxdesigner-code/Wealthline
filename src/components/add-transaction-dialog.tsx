"use client";

import * as React from "react";
import { PaperclipIcon, PlusIcon, ScanIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MerchantIcon } from "@/components/finance/merchant-icon";
import { MerchantAutocomplete } from "@/components/finance/merchant-autocomplete";
import { useReceiptScan } from "@/hooks/use-receipt-scan";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { Switch } from "@/components/ui/switch";
import { formatINR } from "@/lib/calculations";
import { ASSET_CLASS_LABEL, isUnitBasedAssetClass } from "@/lib/investment-selectors";
import * as investmentTransactionsRepo from "@/lib/repositories/investment-transactions";
import { useAppStore } from "@/lib/store";
import type { Investment, Transaction, TransactionType } from "@/lib/types";

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: "Expense",
  income: "Income",
  transfer: "Transfer",
  investment: "Investment",
};

const TYPE_TO_CATEGORY_KIND: Record<TransactionType, string> = {
  expense: "expense",
  income: "income",
  transfer: "transfer",
  investment: "investment",
};

type BuySell = "buy" | "sell";

const DIRECTION_LABEL: Record<BuySell, string> = { buy: "Buy", sell: "Sell" };

interface AddTransactionDialogProps {
  trigger?: React.ReactNode;
  defaultType?: TransactionType;
  /** When set, the dialog edits this transaction instead of creating one. */
  editTransaction?: Transaction;
  /** Controlled open state — used when opened from a row action menu with no trigger element. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddTransactionDialog({
  trigger,
  defaultType = "expense",
  editTransaction,
  open: openProp,
  onOpenChange,
}: AddTransactionDialogProps) {
  const isEdit = !!editTransaction;
  const [openState, setOpenState] = React.useState(false);
  const open = openProp ?? openState;
  const setOpen = onOpenChange ?? setOpenState;

  const accounts = useAppStore((s) => s.accounts);
  const categories = useAppStore((s) => s.categories);
  const liabilities = useAppStore((s) => s.liabilities);
  const investments = useAppStore((s) => s.investments);
  const transactions = useAppStore((s) => s.transactions);
  const pastMerchantNames = React.useMemo(() => transactions.map((t) => t.merchant), [transactions]);
  const addTransaction = useAppStore((s) => s.addTransaction);
  const updateTransaction = useAppStore((s) => s.updateTransaction);
  const linkInvestmentTransaction = useAppStore((s) => s.linkInvestmentTransaction);
  const updateLinkedInvestmentTransaction = useAppStore((s) => s.updateLinkedInvestmentTransaction);
  const unlinkInvestmentTransaction = useAppStore((s) => s.unlinkInvestmentTransaction);

  const [type, setType] = React.useState<TransactionType>(editTransaction?.type ?? defaultType);
  const [amount, setAmount] = React.useState(editTransaction ? String(editTransaction.amount) : "");
  const [merchant, setMerchant] = React.useState(editTransaction?.merchant ?? "");
  const [categoryId, setCategoryId] = React.useState(editTransaction?.categoryId ?? "");
  const [accountId, setAccountId] = React.useState(editTransaction?.accountId ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = React.useState(editTransaction?.toAccountId ?? "");
  const [liabilityId, setLiabilityId] = React.useState(editTransaction?.liabilityId ?? "");
  const [date, setDate] = React.useState<Date>(editTransaction ? new Date(editTransaction.date) : new Date());
  const [notes, setNotes] = React.useState(editTransaction?.notes ?? "");
  const [tags, setTags] = React.useState(editTransaction?.tags?.join(", ") ?? "");
  const [recurring, setRecurring] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  // Investment tab — picking a holding here logs a Buy/Sell against it
  // (unit-based) or adds to its invested total (FD/EPF/PPF/Bonds), in
  // addition to moving money between accounts like any other transaction.
  const [investmentId, setInvestmentId] = React.useState(editTransaction?.investmentId ?? "");
  const [investmentDirection, setInvestmentDirection] = React.useState<BuySell>("buy");
  const [investmentQuantity, setInvestmentQuantity] = React.useState("");
  const [investmentPrice, setInvestmentPrice] = React.useState("");
  // The investment_transactions row already linked to this transaction, if
  // any — fetched once on mount so editing a unit-based Buy/Sell prefills
  // its real quantity/price instead of guessing from the plain amount.
  const [linkedLedgerId, setLinkedLedgerId] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    if (!editTransaction?.investmentId) return;
    let cancelled = false;
    investmentTransactionsRepo.getInvestmentTransactionByLinkedTransaction(editTransaction.id).then((ledger) => {
      if (cancelled || !ledger) return;
      setLinkedLedgerId(ledger.id);
      setInvestmentDirection(ledger.type === "sell" ? "sell" : "buy");
      setInvestmentQuantity(String(ledger.quantity));
      setInvestmentPrice(String(ledger.price));
    });
    return () => {
      cancelled = true;
    };
  }, [editTransaction?.id, editTransaction?.investmentId]);

  const showDebtField = (type === "expense" || type === "transfer") && liabilities.length > 0;
  const selectedInvestment = investments.find((i) => i.id === investmentId);
  const isUnitBasedSelected = type === "investment" && !!selectedInvestment && isUnitBasedAssetClass(selectedInvestment.assetClass);
  const isValueBasedSelected = type === "investment" && !!selectedInvestment && !isUnitBasedSelected;
  // Once a specific holding is picked, its name and linked account are
  // derived from it, not typed in — disabled so they can't silently drift
  // out of sync with the selection (as they could before). To change them,
  // change the Investment picker itself (or pick "General").
  const merchantLocked = type === "investment" && !!selectedInvestment;
  const accountLocked = isUnitBasedSelected && investmentDirection === "sell";
  const toAccountLocked = isUnitBasedSelected && investmentDirection === "buy";

  const relevantCategories = categories.filter((c) => c.kind === TYPE_TO_CATEGORY_KIND[type]);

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
    if (parsed.date) setDate(new Date(`${parsed.date}T00:00:00`));
    if (parsed.suggestedCategoryName) {
      const match = relevantCategories.find((c) => c.name.toLowerCase() === parsed.suggestedCategoryName!.toLowerCase());
      if (match) setCategoryId(match.id);
    }
    const extra = [parsed.paymentMethod, parsed.referenceId ? `Ref: ${parsed.referenceId}` : null].filter(Boolean).join(" · ");
    if (extra) setNotes((prev) => (prev ? `${prev}\n${extra}` : extra));
  }
  // The destination select normally excludes the source account (you can't
  // transfer to the same account) — but when it's locked to the holding's
  // own account, that account must stay in the list or Radix has nothing to
  // render the locked value's label from.
  const toAccountOptions = toAccountLocked ? accounts : accounts.filter((a) => a.id !== accountId);

  function applyInvestmentAccountRoles(inv: Investment, direction: BuySell) {
    if (direction === "sell") {
      setAccountId(inv.accountId);
    } else {
      setToAccountId(inv.accountId);
      // The paying account and the holding's own account should normally
      // differ (money moves from your bank into the broker) — if the
      // current source happens to already be the broker itself, swap to a
      // different account so the two fields don't show the same value.
      setAccountId((prev) => (prev === inv.accountId ? (accounts.find((a) => a.id !== inv.accountId)?.id ?? prev) : prev));
    }
  }

  function handleInvestmentSelect(id: string) {
    const nextId = id === "none" ? "" : id;
    setInvestmentId(nextId);
    const inv = investments.find((i) => i.id === nextId);
    if (!inv) return;
    setMerchant(inv.name);
    if (isUnitBasedAssetClass(inv.assetClass)) {
      setInvestmentPrice(inv.currentPrice ? String(inv.currentPrice) : "");
      applyInvestmentAccountRoles(inv, investmentDirection);
    }
  }

  function handleDirectionChange(direction: BuySell) {
    setInvestmentDirection(direction);
    if (selectedInvestment && isUnitBasedAssetClass(selectedInvestment.assetClass)) {
      applyInvestmentAccountRoles(selectedInvestment, direction);
    }
  }

  function reset() {
    if (isEdit) return;
    setType(defaultType);
    setAmount("");
    setMerchant("");
    setCategoryId("");
    setAccountId(accounts[0]?.id ?? "");
    setToAccountId("");
    setLiabilityId("");
    setDate(new Date());
    setNotes("");
    setTags("");
    setRecurring(false);
    setInvestmentId("");
    setInvestmentDirection("buy");
    setInvestmentQuantity("");
    setInvestmentPrice("");
    setLinkedLedgerId(undefined);
  }

  // Keeps the investment_transactions ledger (unit-based holdings only) in
  // sync with whatever this transaction now says — create, update, move to
  // a different holding, or unlink, covering both the create and edit paths.
  async function syncInvestmentLedger(transactionId: string, isoDate: string) {
    const wasLinkedTo = editTransaction?.investmentId;
    const wasUnitBasedLinked = !!linkedLedgerId;

    if (isUnitBasedSelected && investmentId) {
      const details = {
        type: investmentDirection,
        quantity: Number(investmentQuantity),
        price: Number(investmentPrice),
        date: isoDate,
      };
      if (wasUnitBasedLinked && wasLinkedTo === investmentId) {
        await updateLinkedInvestmentTransaction(linkedLedgerId!, investmentId, details);
      } else {
        if (wasUnitBasedLinked && wasLinkedTo) {
          await unlinkInvestmentTransaction(linkedLedgerId!, wasLinkedTo);
        }
        await linkInvestmentTransaction(transactionId, investmentId, details);
      }
    } else if (wasUnitBasedLinked && wasLinkedTo) {
      await unlinkInvestmentTransaction(linkedLedgerId!, wasLinkedTo);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    let numericAmount: number;
    if (isUnitBasedSelected) {
      const qty = Number(investmentQuantity);
      const price = Number(investmentPrice);
      numericAmount = qty * price;
      if (!qty || !price) return;
    } else {
      numericAmount = Number(amount);
    }
    if (!numericAmount || numericAmount <= 0 || !merchant || !accountId) return;

    const fallbackCategory = relevantCategories[0]?.id ?? categories[0]?.id ?? "";
    const isoDate = date.toISOString().slice(0, 10);
    const payload = {
      type,
      amount: numericAmount,
      merchant,
      categoryId: categoryId || fallbackCategory,
      accountId,
      toAccountId: toAccountId || undefined,
      liabilityId: showDebtField ? liabilityId || undefined : undefined,
      investmentId: type === "investment" ? investmentId || undefined : undefined,
      date: isoDate,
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
        if (type === "investment") await syncInvestmentLedger(editTransaction!.id, isoDate);
        toast.success("Transaction updated", { description: `${merchant} · ₹${numericAmount.toLocaleString("en-IN")}` });
      } else {
        const created = await addTransaction(payload);
        if (created && type === "investment") await syncInvestmentLedger(created.id, isoDate);
        toast.success(`${TYPE_LABEL[type]} added`, { description: `${merchant} · ₹${numericAmount.toLocaleString("en-IN")}` });
      }
      reset();
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      {trigger !== null && (
        <DialogTrigger asChild>
          {trigger ?? (
            <Button size="sm">
              <PlusIcon /> Add transaction
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-[22px] tracking-[-0.6px]">{isEdit ? "Edit transaction" : "Add transaction"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update the details of this transaction." : "Log an expense, income, transfer, or investment."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Tabs value={type} onValueChange={(v) => setType(v as TransactionType)}>
            <TabsList className="grid h-11 w-full grid-cols-4">
              {(Object.keys(TYPE_LABEL) as TransactionType[]).map((t) => (
                <TabsTrigger key={t} value={t}>
                  {TYPE_LABEL[t]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {type === "expense" && !isEdit && (
            <div>
              <input
                ref={receiptInputRef}
                type="file"
                accept="image/*"
                onChange={handleReceiptFile}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                className="w-full border-dashed"
                disabled={scanning}
                onClick={() => receiptInputRef.current?.click()}
              >
                <ScanIcon /> {scanning ? "Scanning screenshot…" : "Upload payment screenshot"}
              </Button>
              <p className="mt-1.5 text-center text-xs text-muted-foreground">
                Reads the merchant, amount, date and category where possible — review everything below before saving.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {type === "investment" && (
              <div className="col-span-2 space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground">Investment</Label>
                <Select value={investmentId || "none"} onValueChange={handleInvestmentSelect}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="General (no specific holding)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">General (no specific holding)</SelectItem>
                    {investments.map((inv) => (
                      <SelectItem key={inv.id} value={inv.id}>
                        {inv.name} ({ASSET_CLASS_LABEL[inv.assetClass]})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {isUnitBasedSelected && (
              <div className="col-span-2 space-y-4">
                <Tabs value={investmentDirection} onValueChange={(v) => handleDirectionChange(v as BuySell)}>
                  <TabsList className="grid w-full grid-cols-2">
                    {(Object.keys(DIRECTION_LABEL) as BuySell[]).map((d) => (
                      <TabsTrigger key={d} value={d}>
                        {DIRECTION_LABEL[d]}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="inv-quantity">Quantity / units</Label>
                    <Input
                      id="inv-quantity"
                      inputMode="decimal"
                      autoFocus
                      placeholder="0"
                      value={investmentQuantity}
                      onChange={(e) => setInvestmentQuantity(e.target.value.replace(/[^0-9.]/g, ""))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="inv-price">Price / NAV</Label>
                    <Input
                      id="inv-price"
                      inputMode="decimal"
                      placeholder="0"
                      value={investmentPrice}
                      onChange={(e) => setInvestmentPrice(e.target.value.replace(/[^0-9.]/g, ""))}
                    />
                  </div>
                </div>
                {Number(investmentQuantity) > 0 && Number(investmentPrice) > 0 && (
                  <div className="flex items-baseline justify-between rounded-2xl bg-muted px-4 py-3">
                    <span className="text-[13px] font-medium text-muted-foreground">
                      Total {investmentDirection === "buy" ? "cost" : "proceeds"}
                    </span>
                    <span className="text-xl font-semibold tracking-[-0.5px] tabular-nums">
                      {formatINR(Number(investmentQuantity) * Number(investmentPrice), { decimals: 2 })}
                    </span>
                  </div>
                )}
              </div>
            )}

            {!isUnitBasedSelected && (
              <div className="col-span-2 space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="amount">{isValueBasedSelected ? "Contribution amount" : "Amount"}</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-2xl font-semibold text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    id="amount"
                    inputMode="decimal"
                    autoFocus
                    placeholder="0"
                    className="h-16 rounded-2xl pl-10 text-3xl font-semibold tracking-[-1px] tabular-nums"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                  />
                </div>
                {isValueBasedSelected && (
                  <p className="text-xs text-muted-foreground">This will be added to the holding&apos;s invested amount.</p>
                )}
              </div>
            )}

            <div className="col-span-2 space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="merchant">{type === "income" ? "Source" : "Merchant / description"}</Label>
              <div className="flex items-center gap-2">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-soft">
                  <MerchantIcon
                    merchant={merchant}
                    categoryIcon={categories.find((c) => c.id === categoryId)?.icon ?? relevantCategories[0]?.icon ?? "MoreHorizontal"}
                    className="size-4 text-muted-foreground"
                  />
                </div>
                <MerchantAutocomplete
                  id="merchant"
                  placeholder={type === "income" ? "e.g. Salary" : "e.g. Swiggy"}
                  value={merchant}
                  onChange={setMerchant}
                  pastMerchantNames={pastMerchantNames}
                  disabled={merchantLocked}
                />
              </div>
              {merchantLocked && (
                <p className="text-xs text-muted-foreground">Set from the selected investment — pick &quot;General&quot; to edit.</p>
              )}
            </div>

            {relevantCategories.length > 1 && (
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground">Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {relevantCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className={relevantCategories.length > 1 ? "space-y-2" : "col-span-2 space-y-2"}>
              <Label className="text-[13px] font-medium text-muted-foreground">{accountLocked ? "Account (auto: broker)" : "Account"}</Label>
              <Select value={accountId} onValueChange={setAccountId} disabled={accountLocked}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {accountLocked && (
                <p className="text-xs text-muted-foreground">
                  Pre-filled from {selectedInvestment!.name}&apos;s linked account.
                </p>
              )}
            </div>

            {(type === "transfer" || type === "investment") && (
              <div className="col-span-2 space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground">
                  {type === "transfer"
                    ? "To account"
                    : isUnitBasedSelected && investmentDirection === "sell"
                      ? "Deposit proceeds to"
                      : "Investment account"}
                </Label>
                <Select value={toAccountId} onValueChange={setToAccountId} disabled={toAccountLocked}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select destination" />
                  </SelectTrigger>
                  <SelectContent>
                    {toAccountOptions.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {toAccountLocked && (
                  <p className="text-xs text-muted-foreground">
                    Pre-filled from {selectedInvestment!.name}&apos;s linked account.
                  </p>
                )}
              </div>
            )}

            {showDebtField && (
              <div className="col-span-2 space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground">Pay toward a debt (optional)</Label>
                <Select value={liabilityId || "none"} onValueChange={(v) => setLiabilityId(v === "none" ? "" : v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {liabilities.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {liabilityId && (
                  <p className="text-xs text-muted-foreground">
                    This amount will reduce the outstanding balance on that debt.
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground">Date</Label>
              <DatePicker date={date} onSelect={(d) => d && setDate(d)} />
            </div>

            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="tags">Tags</Label>
              <Input id="tags" placeholder="comma, separated" value={tags} onChange={(e) => setTags(e.target.value)} />
            </div>

            <div className="col-span-2 space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="notes">Notes</Label>
              <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>

            {!isEdit && (
              <div className="col-span-2 flex items-center justify-between rounded-2xl border border-border/70 bg-card px-4 py-3">
                <div>
                  <p className="text-sm font-medium">Recurring</p>
                  <p className="text-xs text-muted-foreground">Repeat this transaction monthly</p>
                </div>
                <Switch checked={recurring} onCheckedChange={setRecurring} />
              </div>
            )}

            <Button type="button" variant="outline" className="col-span-2 border-dashed text-muted-foreground" disabled>
              <PaperclipIcon /> Attach receipt
            </Button>
          </div>

          <DialogFooter className="pt-2">
            <Button size="lg" type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" type="submit" disabled={submitting}>
              {submitting ? "Saving…" : isEdit ? "Save changes" : "Save transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

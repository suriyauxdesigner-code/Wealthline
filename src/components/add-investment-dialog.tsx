"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlusIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ASSET_CLASS_LABEL, isUnitBasedAssetClass } from "@/lib/investment-selectors";
import { formatCurrency } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { AssetClass, Currency, Investment } from "@/lib/types";

const ASSET_CLASSES = Object.keys(ASSET_CLASS_LABEL) as AssetClass[];
const CURRENCIES: Currency[] = ["INR", "USD"];

interface AddInvestmentDialogProps {
  /** When set, the dialog edits this investment instead of creating one. */
  editInvestment?: Investment;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddInvestmentDialog({
  editInvestment,
  trigger,
  open: openProp,
  onOpenChange,
}: AddInvestmentDialogProps) {
  const isEdit = !!editInvestment;
  const [openState, setOpenState] = React.useState(false);
  const open = openProp ?? openState;
  const setOpen = onOpenChange ?? setOpenState;
  const router = useRouter();

  const accounts = useAppStore((s) => s.accounts);
  const addInvestment = useAppStore((s) => s.addInvestment);
  const updateInvestment = useAppStore((s) => s.updateInvestment);

  const [name, setName] = React.useState(editInvestment?.name ?? "");
  const [assetClass, setAssetClass] = React.useState<AssetClass>(editInvestment?.assetClass ?? "equity");
  const [currency, setCurrency] = React.useState<Currency>(editInvestment?.currency ?? "INR");
  const [accountId, setAccountId] = React.useState(editInvestment?.accountId ?? "");
  // Unit-based holdings only ever expose the LTP for editing here — quantity
  // and average cost are derived from the transaction log (see the detail
  // page's "Log transaction"), so they never diverge from that history.
  const [currentPrice, setCurrentPrice] = React.useState(editInvestment ? String(editInvestment.currentPrice) : "");
  // Value-based holdings (FD/EPF/PPF/Bonds) store quantity=1 and reuse
  // averageCost/currentPrice as investedAmount/currentValue — these two
  // fields drive that simplified form instead.
  const [investedAmount, setInvestedAmount] = React.useState(
    editInvestment ? String(editInvestment.quantity * editInvestment.averageCost) : ""
  );
  const [currentValue, setCurrentValue] = React.useState(
    editInvestment ? String(editInvestment.quantity * editInvestment.currentPrice) : ""
  );
  const [submitting, setSubmitting] = React.useState(false);

  const unitBased = isUnitBasedAssetClass(assetClass);

  // Accounts load asynchronously after mount, so default to the first one
  // without a separate effect just to sync that.
  const selectedAccountId = accountId || accounts[0]?.id || "";

  function reset() {
    if (isEdit) return;
    setName("");
    setAssetClass("equity");
    setCurrency("INR");
    setAccountId("");
    setCurrentPrice("");
    setInvestedAmount("");
    setCurrentValue("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !selectedAccountId) return;

    setSubmitting(true);
    try {
      if (unitBased) {
        if (isEdit) {
          const numericCurrentPrice = Number(currentPrice);
          await updateInvestment(editInvestment!.id, {
            name,
            assetClass,
            accountId: selectedAccountId,
            currentPrice: numericCurrentPrice || editInvestment!.currentPrice,
          });
          toast.success("Investment updated", { description: name });
          reset();
          setOpen(false);
        } else {
          const created = await addInvestment({
            name,
            assetClass,
            currency,
            accountId: selectedAccountId,
            quantity: 0,
            averageCost: 0,
            currentPrice: 0,
          });
          reset();
          setOpen(false);
          if (created) {
            toast.success("Investment added", { description: "Now log its units to build a history." });
            router.push(`/investments/${created.id}`);
          }
        }
      } else {
        const numericInvested = Number(investedAmount);
        // A blank Current value defaults to the invested amount (no
        // gain/loss recorded yet) — an *explicit* 0 (e.g. a matured/
        // withdrawn FD you still want on record) is a valid real state and
        // must not be rejected the way a truly empty field should be.
        const numericCurrent = currentValue === "" ? numericInvested : Number(currentValue);
        if (!numericInvested || numericInvested <= 0 || Number.isNaN(numericCurrent) || numericCurrent < 0) {
          setSubmitting(false);
          return;
        }
        const payload = {
          name,
          assetClass,
          currency: "INR" as const,
          accountId: selectedAccountId,
          quantity: 1,
          averageCost: numericInvested,
          currentPrice: numericCurrent,
        };
        if (isEdit) {
          await updateInvestment(editInvestment!.id, payload);
          toast.success("Investment updated", { description: name });
        } else {
          await addInvestment(payload);
          toast.success("Investment added", { description: name });
        }
        reset();
        setOpen(false);
      }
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
              <PlusIcon /> Add investment
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-[22px] tracking-[-0.6px]">{isEdit ? "Edit investment" : "Add investment"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? unitBased
                ? "Update this holding's details. Quantity and average cost come from its transaction log."
                : "Update this holding's details."
              : "Register a holding — you'll log its units and price next."}
          </DialogDescription>
        </DialogHeader>
        {accounts.length === 0 ? (
          <Alert className="rounded-2xl">
            <AlertDescription>
              You need an account to hold this investment first.{" "}
              <Link href="/accounts" className="font-medium text-foreground hover:underline">
                Add an account
              </Link>{" "}
              (e.g. a brokerage or demat account), then come back here.
            </AlertDescription>
          </Alert>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="investment-name">Name</Label>
            <Input
              id="investment-name"
              placeholder="e.g. HDFC Bank Ltd."
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground">Asset class</Label>
              <Select
                value={assetClass}
                onValueChange={(v) => setAssetClass(v as AssetClass)}
                disabled={isEdit}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSET_CLASSES.map((ac) => (
                    <SelectItem key={ac} value={ac}>
                      {ASSET_CLASS_LABEL[ac]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground">Account</Label>
              <Select value={selectedAccountId} onValueChange={setAccountId}>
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
            </div>
          </div>

          {unitBased && !isEdit && (
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground">Currency</Label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as Currency)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c === "USD" ? "USD — US dollar" : "INR — Indian rupee"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {currency === "USD" && (
                <p className="text-xs text-muted-foreground">
                  Price and quantity are entered in USD; converted to INR everywhere else using a daily exchange rate.
                </p>
              )}
            </div>
          )}

          {unitBased ? (
            isEdit && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4 rounded-2xl bg-muted px-4 py-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Quantity</p>
                    <p className="text-[17px] font-semibold tracking-[-0.3px] tabular-nums">{editInvestment!.quantity.toLocaleString("en-IN")}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Avg. cost</p>
                    <p className="text-[17px] font-semibold tracking-[-0.3px] tabular-nums">{formatCurrency(editInvestment!.averageCost, editInvestment!.currency, { decimals: 4 })}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="investment-ltp">Current price / NAV (LTP)</Label>
                  <Input
                    id="investment-ltp"
                    inputMode="decimal"
                    placeholder="0"
                    value={currentPrice}
                    onChange={(e) => setCurrentPrice(e.target.value.replace(/[^0-9.]/g, ""))}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  To change quantity or average cost, log a buy/sell on the holding&apos;s detail page instead.
                </p>
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="investment-invested">Invested amount</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-2xl font-semibold text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    id="investment-invested"
                    inputMode="decimal"
                    className="h-16 rounded-2xl pl-10 text-3xl font-semibold tracking-[-1px] tabular-nums"
                    placeholder="0"
                    value={investedAmount}
                    onChange={(e) => setInvestedAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="investment-current-value">Current value</Label>
                <Input
                  id="investment-current-value"
                  inputMode="decimal"
                  placeholder={investedAmount || "Same as invested"}
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value.replace(/[^0-9.]/g, ""))}
                />
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button size="lg" type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" type="submit" disabled={submitting}>
              {submitting ? "Saving…" : isEdit ? "Save changes" : "Add investment"}
            </Button>
          </DialogFooter>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

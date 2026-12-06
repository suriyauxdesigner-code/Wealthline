"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BankIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileListPicker } from "./list-picker";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { Button, ChipGroup, Field, SegmentedControl, SelectField, TextInput } from "./ui";
import { DetailRows } from "@/components/wealth-investments/shared";
import { ASSET_CLASS_LABEL, isUnitBasedAssetClass } from "@/lib/investment-selectors";
import { formatCurrency, formatINR, formatPercent } from "@/lib/calculations";
import { AccountIcon } from "@/components/finance/account-icon";
import { useAppStore } from "@/lib/store";
import type { AssetClass, Currency, Investment } from "@/lib/types";

// Chip order follows the Figma sheet (Mutual fund, Stocks, Gold, PPF/EPF, FD …),
// then the remaining classes the data model supports.
const ASSET_CLASS_ORDER: AssetClass[] = ["mutual_fund", "equity", "gold", "ppf", "epf", "fd", "etf", "bonds", "crypto"];
const CHIP_LABEL: Record<AssetClass, string> = {
  mutual_fund: "Mutual fund",
  equity: "Stocks",
  gold: "Gold",
  ppf: "PPF",
  epf: "EPF",
  fd: "FD",
  etf: "ETF",
  bonds: "Bonds",
  crypto: "Crypto",
};
const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "INR", label: "₹ INR" },
  { value: "USD", label: "$ USD" },
];

const numeric = (v: string) => v.replace(/[^0-9.]/g, "");

interface MobileAddInvestmentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editInvestment?: Investment;
}

export function MobileAddInvestmentSheet({ open, onOpenChange, editInvestment }: MobileAddInvestmentSheetProps) {
  const isEdit = !!editInvestment;
  const router = useRouter();
  const accounts = useAppStore((s) => s.accounts);
  const addInvestment = useAppStore((s) => s.addInvestment);
  const updateInvestment = useAppStore((s) => s.updateInvestment);
  const deleteInvestment = useAppStore((s) => s.deleteInvestment);
  const logInvestmentTransaction = useAppStore((s) => s.logInvestmentTransaction);

  const [accountPickerOpen, setAccountPickerOpen] = React.useState(false);
  const [name, setName] = React.useState(editInvestment?.name ?? "");
  const [assetClass, setAssetClass] = React.useState<AssetClass>(editInvestment?.assetClass ?? "mutual_fund");
  const [currency, setCurrency] = React.useState<Currency>(editInvestment?.currency ?? "INR");
  const [accountId, setAccountId] = React.useState(editInvestment?.accountId ?? accounts[0]?.id ?? "");
  const [currentPrice, setCurrentPrice] = React.useState(editInvestment ? String(editInvestment.currentPrice) : "");
  // Optional opening position for a new unit-based holding — logged as its first Buy.
  const [units, setUnits] = React.useState("");
  const [unitCost, setUnitCost] = React.useState("");
  const [investedAmount, setInvestedAmount] = React.useState(
    editInvestment ? String(editInvestment.quantity * editInvestment.averageCost) : ""
  );
  const [currentValue, setCurrentValue] = React.useState(
    editInvestment ? String(editInvestment.quantity * editInvestment.currentPrice) : ""
  );
  const [submitting, setSubmitting] = React.useState(false);

  const unitBased = isUnitBasedAssetClass(assetClass);
  const selectedAccountId = accountId || accounts[0]?.id || "";
  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const entryCurrency: Currency = unitBased ? currency : "INR";

  const isDirty = useIsDirty({ name, assetClass, currency, accountId, currentPrice, units, unitCost, investedAmount, currentValue });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  // Live summary (Figma "Summary" card) — invested / current value / returns.
  const summary = React.useMemo(() => {
    if (unitBased) {
      if (isEdit && editInvestment) {
        const inv = editInvestment.quantity * editInvestment.averageCost;
        const cur = editInvestment.quantity * (Number(currentPrice) || editInvestment.currentPrice);
        return inv > 0 ? { invested: inv, current: cur as number | null } : null;
      }
      const inv = (Number(units) || 0) * (Number(unitCost) || 0);
      return inv > 0 ? { invested: inv, current: null } : null;
    }
    const inv = Number(investedAmount) || 0;
    const cur = currentValue === "" ? inv : Number(currentValue) || 0;
    return inv > 0 ? { invested: inv, current: cur as number | null } : null;
  }, [unitBased, isEdit, editInvestment, currentPrice, units, unitCost, investedAmount, currentValue]);

  async function handleSubmit() {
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
          onOpenChange(false);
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
          const q = Number(units);
          const p = Number(unitCost);
          const hasOpening = q > 0 && p > 0;
          if (created && hasOpening) {
            await logInvestmentTransaction(created.id, { type: "buy", quantity: q, price: p, date: new Date().toISOString().slice(0, 10) });
          }
          onOpenChange(false);
          if (created) {
            toast.success("Investment added", { description: hasOpening ? name : "Now log its units to build a history." });
            router.push(`/investments/${created.id}`);
          }
        }
      } else {
        const numericInvested = Number(investedAmount);
        const numericCurrent = currentValue === "" ? numericInvested : Number(currentValue);
        if (!numericInvested || numericInvested <= 0 || Number.isNaN(numericCurrent) || numericCurrent < 0) return;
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
        onOpenChange(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editInvestment) return;
    await deleteInvestment(editInvestment.id);
    toast.success("Investment removed");
    onOpenChange(false);
    router.push("/investments");
  }

  const title = isEdit ? "Edit investment" : "Add investment";
  const money = (v: number) => formatCurrency(v, entryCurrency);
  const delta = summary && summary.current != null ? summary.current - summary.invested : null;

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title={title}
        footer={
          accounts.length > 0 ? (
            <Button fullWidth disabled={submitting} onClick={handleSubmit}>
              <Morph active={submitting} off={isEdit ? "Save changes" : "Add investment"} on="Saving…" />
            </Button>
          ) : undefined
        }
      >
        {accounts.length === 0 ? (
          <p className="type-body-m text-wl-fg-2">Add an account first (see Accounts) before tracking a holding.</p>
        ) : (
          <div className="flex flex-col gap-3.5 pb-1">
            <ChipGroup
              className="-mx-5 px-5"
              options={(isEdit ? [assetClass] : ASSET_CLASS_ORDER).map((ac) => ({ value: ac, label: CHIP_LABEL[ac] }))}
              value={assetClass}
              onChange={(v) => {
                if (!isEdit) setAssetClass(v);
              }}
            />

            <Field label={assetClass === "mutual_fund" ? "Fund" : "Name"}>
              <TextInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={assetClass === "mutual_fund" ? "e.g. Parag Parikh Flexi Cap" : `e.g. ${ASSET_CLASS_LABEL[assetClass]} holding`}
                leadingIcon={MagnifyingGlassIcon}
                autoComplete="off"
              />
            </Field>

            {unitBased && !isEdit && (
              <Field
                label="Currency"
                helper={
                  currency === "USD"
                    ? "Price and quantity are entered in USD; converted to INR everywhere else with a daily exchange rate."
                    : undefined
                }
              >
                <SegmentedControl options={CURRENCIES} value={currency} onChange={setCurrency} />
              </Field>
            )}

            {unitBased ? (
              isEdit ? (
                <Field label="Current price / NAV" helper="To change quantity or average cost, log a buy/sell from the holding's page instead.">
                  <TextInput value={currentPrice} onChange={(e) => setCurrentPrice(numeric(e.target.value))} placeholder="0" inputMode="decimal" />
                </Field>
              ) : (
                <div className="flex gap-2.5">
                  <Field label="Units" className="min-w-0 flex-1">
                    <TextInput value={units} onChange={(e) => setUnits(numeric(e.target.value))} placeholder="0" inputMode="decimal" />
                  </Field>
                  <Field label="Avg. cost / unit" className="min-w-0 flex-1">
                    <TextInput
                      value={unitCost}
                      onChange={(e) => setUnitCost(numeric(e.target.value))}
                      placeholder={currency === "USD" ? "$0" : "₹0"}
                      inputMode="decimal"
                    />
                  </Field>
                </div>
              )
            ) : (
              <div className="flex gap-2.5">
                <Field label="Invested" className="min-w-0 flex-1">
                  <TextInput value={investedAmount} onChange={(e) => setInvestedAmount(numeric(e.target.value))} placeholder="₹0" inputMode="decimal" />
                </Field>
                <Field label="Current value" className="min-w-0 flex-1">
                  <TextInput
                    value={currentValue}
                    onChange={(e) => setCurrentValue(numeric(e.target.value))}
                    placeholder={investedAmount || "Same"}
                    inputMode="decimal"
                  />
                </Field>
              </div>
            )}

            <Field label="Account">
              <SelectField
                leadingIcon={BankIcon}
                value={selectedAccount ? `${selectedAccount.name} · ${formatINR(selectedAccount.balance)}` : undefined}
                placeholder="Select"
                onClick={() => setAccountPickerOpen(true)}
              />
            </Field>

            {summary && (
              <DetailRows
                rows={[
                  { label: "Invested", value: money(summary.invested) },
                  ...(summary.current != null && delta != null
                    ? [
                        { label: "Current value", value: money(summary.current) },
                        {
                          label: "Returns",
                          value: `${delta >= 0 ? "+" : "−"}${money(Math.abs(delta))} · ${formatPercent(Math.abs((delta / summary.invested) * 100), 1)}`,
                          tone: delta >= 0 ? ("success" as const) : ("danger" as const),
                        },
                      ]
                    : []),
                ]}
              />
            )}

            {isEdit && (
              <Button variant="ghost" size="m" fullWidth className="text-wl-fg-danger" onClick={handleDelete}>
                Delete investment
              </Button>
            )}
          </div>
        )}
      </MobileBottomSheet>

      {accountPickerOpen && (
        <MobileBottomSheet
          open={accountPickerOpen}
          onOpenChange={setAccountPickerOpen}
          onRequestClose={() => setAccountPickerOpen(false)}
          title="Account"
          stacked
        >
          <MobileListPicker
            options={accounts.map((a) => ({
              id: a.id,
              label: a.name,
              subtitle: formatINR(a.balance),
              icon: <AccountIcon name={a.name} institution={a.institution} group={a.group} className="size-6 shrink-0 text-wl-fg" />,
            }))}
            selectedId={selectedAccountId}
            onSelect={(id) => {
              setAccountId(id);
              setAccountPickerOpen(false);
            }}
          />
        </MobileBottomSheet>
      )}

      <MobileDiscardSheet open={confirmOpen} noun="investment" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";
import {
  BankIcon,
  CaretRightIcon,
  CreditCardIcon,
  HouseIcon,
  ReceiptIcon,
  TrendUpIcon,
  WalletIcon,
} from "@phosphor-icons/react";

import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { MobileAddInvestmentSheet } from "./add-investment-sheet";
import { AddOtherAssetDialog } from "@/components/add-other-asset-dialog";
import { AccountIcon } from "@/components/finance/account-icon";
import { BankPicker } from "@/components/wealth/bank-picker";
import { EditAccountSheet } from "@/components/wealth/edit-account-sheet";
import { WealthSheet, groupAmount, parseAmount, sanitizeAmount } from "@/components/wealth/wealth-sheet";
import {
  Button,
  CategoryIcon,
  ChipGroup,
  Field,
  SegmentedControl,
  SelectField,
  TextInput,
  type IconComponent,
  type Tone,
} from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import type { Account, LiabilityType } from "@/lib/types";

interface MobileAddAccountSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Legacy entry point — editing now lives in EditAccountSheet. */
  editAccount?: Account;
}

type Kind = "bank" | "cash" | "credit" | "loan";
type Step = "type" | "institution" | "details";

const TYPE_ROWS: { id: Kind | "investment" | "asset"; title: string; subtitle: string; icon: IconComponent; tone: Tone }[] = [
  { id: "bank", title: "Bank account", subtitle: "Savings or current", icon: BankIcon, tone: "neutral" },
  { id: "cash", title: "Cash / wallet", subtitle: "Cash, Paytm, Amazon Pay", icon: WalletIcon, tone: "green" },
  { id: "credit", title: "Credit card", subtitle: "Tracked as a debt", icon: CreditCardIcon, tone: "pink" },
  { id: "loan", title: "Loan", subtitle: "Personal, vehicle, home, education", icon: ReceiptIcon, tone: "blue" },
  { id: "investment", title: "Investment", subtitle: "Mutual fund, stocks, EPF, PPF, gold", icon: TrendUpIcon, tone: "violet" },
  { id: "asset", title: "Property / vehicle", subtitle: "Counts toward net worth", icon: HouseIcon, tone: "teal" },
];

const LOAN_TYPES: { value: LiabilityType; label: string }[] = [
  { value: "personal_loan", label: "Personal" },
  { value: "home_loan", label: "Home" },
  { value: "vehicle_loan", label: "Vehicle" },
  { value: "education_loan", label: "Education" },
];

const BANK_TYPES = [
  { value: "savings", label: "Savings" },
  { value: "current", label: "Current" },
] as const;

function shortBankName(bank: string) {
  return bank.replace(/\s+(bank|bank of india)$/i, "").trim() || bank;
}

/**
 * Figma "Sheet · Add account 1–3" (+ "· Credit card", "· Loan"): pick what
 * to add, pick the bank (Brandfetch-backed search), then fill the details.
 * Bank / cash create an Account; credit card / loan create a Liability (the
 * thing net worth counts as debt); investment and property hand off to
 * their existing add flows.
 */
export function MobileAddAccountSheet({ open, onOpenChange, editAccount }: MobileAddAccountSheetProps) {
  if (editAccount) return <EditAccountSheet account={editAccount} open={open} onOpenChange={onOpenChange} />;
  return <AddFlow open={open} onOpenChange={onOpenChange} />;
}

function AddFlow({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const addAccount = useAppStore((s) => s.addAccount);
  const addLiability = useAppStore((s) => s.addLiability);
  const accounts = useAppStore((s) => s.accounts);

  const [step, setStep] = React.useState<Step>("type");
  const [kind, setKind] = React.useState<Kind>("bank");
  const [handoff, setHandoff] = React.useState<"investment" | "asset" | null>(null);

  // Shared fields
  const [institution, setInstitution] = React.useState("");
  const [name, setName] = React.useState("");
  const [balance, setBalance] = React.useState("");
  // Bank
  const [bankType, setBankType] = React.useState<"savings" | "current">("savings");
  const [last4, setLast4] = React.useState("");
  // Credit card
  const [limit, setLimit] = React.useState("");
  // Loan
  const [loanType, setLoanType] = React.useState<LiabilityType>("personal_loan");
  const [emi, setEmi] = React.useState("");
  const [rate, setRate] = React.useState("");
  const [loanAmount, setLoanAmount] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [showErrors, setShowErrors] = React.useState(false);

  const pastNames = React.useMemo(
    () =>
      Array.from(
        new Set(
          accounts
            .filter((a) => (kind === "cash" ? a.group === "cash" : a.group === "bank"))
            .map((a) => a.institution)
            .filter((i): i is string => !!i && i !== "—")
        )
      ),
    [accounts, kind]
  );

  const isDirty = useIsDirty({ step, institution, name, balance, last4, limit, emi, rate, loanAmount });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  function chooseType(id: (typeof TYPE_ROWS)[number]["id"]) {
    if (id === "investment" || id === "asset") {
      setHandoff(id);
      return;
    }
    setKind(id);
    setShowErrors(false);
    setStep(id === "bank" || id === "cash" ? "institution" : "details");
  }

  const namePlaceholder =
    kind === "bank"
      ? `${institution ? shortBankName(institution) : "HDFC"} ${bankType === "savings" ? "Savings" : "Current"}`
      : kind === "cash"
        ? institution && institution.toLowerCase() !== "cash"
          ? `${institution} wallet`
          : "Cash wallet"
        : kind === "credit"
          ? "e.g. IDFC First Wealth"
          : "e.g. HDFC · Personal loan";

  async function submit() {
    setShowErrors(true);
    const amount = parseAmount(balance);
    setSubmitting(true);
    try {
      if (kind === "bank" || kind === "cash") {
        const finalName = name.trim() || namePlaceholder;
        await addAccount({
          name: finalName,
          institution: institution.trim(),
          balance: Number.isNaN(amount) ? 0 : amount,
          currency: "INR",
          group: kind === "bank" ? "bank" : "cash",
          type: kind === "bank" ? bankType : "cash_wallet",
          isLiabilityAccount: false,
          ...(kind === "bank" && last4.length === 4 ? { last4 } : {}),
        });
        toast.success("Account added", { description: finalName });
      } else if (kind === "credit") {
        const outstanding = Number.isNaN(amount) ? 0 : amount;
        const creditLimit = parseAmount(limit);
        const principal = Number.isNaN(creditLimit) || creditLimit <= 0 ? outstanding : creditLimit;
        if (!name.trim() || principal <= 0) return;
        await addLiability({ name: name.trim(), type: "credit_card", principal, outstanding, interestRate: 0, monthlyPayment: 0 });
        toast.success("Credit card added", { description: name.trim() });
      } else {
        const outstanding = amount;
        const original = parseAmount(loanAmount);
        const principal = Number.isNaN(original) || original <= 0 ? outstanding : original;
        if (!name.trim() || Number.isNaN(outstanding) || outstanding < 0 || !(principal > 0)) return;
        await addLiability({
          name: name.trim(),
          type: loanType,
          principal,
          outstanding,
          interestRate: Number(rate) || 0,
          monthlyPayment: parseAmount(emi) || 0,
        });
        toast.success("Loan added", { description: name.trim() });
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  const amountInput = (value: string, set: (v: string) => void, placeholder = "₹0", invalid?: boolean) => (
    <TextInput
      value={value ? `₹${groupAmount(value)}` : ""}
      onChange={(e) => set(sanitizeAmount(e.target.value))}
      placeholder={placeholder}
      inputMode="decimal"
      invalid={invalid}
    />
  );

  // ── Step content ────────────────────────────────────────────────────────
  let title = "Add to Wealth";
  let stepLabel = "Step 1 of 3";
  let body: React.ReactNode;
  let footer: React.ReactNode = null;
  let onBack: (() => void) | undefined;

  const cta = (label: string) => (
    <Button fullWidth disabled={submitting} onClick={submit}>
      <Morph active={submitting} off={label} on="Saving…" />
    </Button>
  );

  if (step === "type") {
    body = (
      <div className="flex flex-col overflow-hidden rounded-wl-xl border border-wl-line-subtle bg-wl-surface-2 py-1">
        {TYPE_ROWS.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => chooseType(row.id)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-wl-surface-3"
          >
            <CategoryIcon icon={row.icon} tone={row.tone} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate type-label-l text-wl-fg">{row.title}</span>
              <span className="truncate type-body-s text-wl-fg-2">{row.subtitle}</span>
            </span>
            <CaretRightIcon className="size-5 shrink-0 text-wl-fg-3" weight="bold" />
          </button>
        ))}
      </div>
    );
  } else if (step === "institution") {
    title = kind === "bank" ? "Choose your bank" : "Choose your wallet";
    stepLabel = "Step 2 of 3";
    onBack = () => setStep("type");
    body = (
      <BankPicker
        kind={kind === "bank" ? "bank" : "wallet"}
        pastNames={pastNames}
        selected={institution}
        onSelect={(picked) => {
          setInstitution(picked);
          setStep("details");
        }}
      />
    );
  } else if (kind === "bank" || kind === "cash") {
    title = "Account details";
    stepLabel = "Step 3 of 3";
    onBack = () => setStep("institution");
    body = (
      <div className="flex flex-col gap-4 pb-1">
        <Field label={kind === "bank" ? "Bank" : "Wallet"}>
          <SelectField
            value={institution}
            placeholder={kind === "bank" ? "Choose a bank" : "Choose a wallet"}
            onClick={() => setStep("institution")}
            leading={
              institution ? (
                <AccountIcon name={institution} institution={institution} group={kind} className="size-5 shrink-0 rounded-wl-xs object-contain text-wl-fg" />
              ) : undefined
            }
          />
        </Field>
        <Field label="Nickname">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder={namePlaceholder} />
        </Field>
        {kind === "bank" && (
          <>
            <Field label="Account type">
              <SegmentedControl options={BANK_TYPES.map((t) => ({ value: t.value, label: t.label }))} value={bankType} onChange={setBankType} />
            </Field>
            <Field label="Last 4 digits">
              <TextInput
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
                placeholder="Optional"
                inputMode="numeric"
              />
            </Field>
          </>
        )}
        <Field label="Current balance">{amountInput(balance, setBalance)}</Field>
      </div>
    );
    footer = cta("Add account");
  } else if (kind === "credit") {
    title = "Credit card";
    stepLabel = "Step 3 of 3";
    onBack = () => setStep("type");
    const principalMissing = showErrors && !(parseAmount(limit) > 0) && !(parseAmount(balance) > 0);
    body = (
      <div className="flex flex-col gap-4 pb-1">
        <Field label="Card name" error={showErrors && !name.trim() ? "Give the card a name" : undefined}>
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={namePlaceholder}
            leadingIcon={CreditCardIcon}
            invalid={showErrors && !name.trim()}
          />
        </Field>
        <Field label="Credit limit" error={principalMissing ? "Enter the credit limit" : undefined}>
          {amountInput(limit, setLimit, "₹0", principalMissing)}
        </Field>
        <Field label="Outstanding now" helper="Counted as debt in your net worth">
          {amountInput(balance, setBalance)}
        </Field>
      </div>
    );
    footer = cta("Add credit card");
  } else {
    title = "Loan";
    stepLabel = "Step 3 of 3";
    onBack = () => setStep("type");
    body = (
      <div className="flex flex-col gap-4 pb-1">
        <ChipGroup options={LOAN_TYPES} value={loanType} onChange={setLoanType} className="-mx-5 px-5" />
        <Field label="Lender & name" error={showErrors && !name.trim() ? "Add the lender or a name" : undefined}>
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={namePlaceholder}
            leadingIcon={BankIcon}
            invalid={showErrors && !name.trim()}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Outstanding" error={showErrors && Number.isNaN(parseAmount(balance)) ? "Required" : undefined}>
            {amountInput(balance, setBalance, "₹0", showErrors && Number.isNaN(parseAmount(balance)))}
          </Field>
          <Field label="Monthly EMI">{amountInput(emi, setEmi)}</Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Interest rate">
            <TextInput
              value={rate}
              onChange={(e) => setRate(sanitizeAmount(e.target.value))}
              placeholder="0% p.a."
              inputMode="decimal"
              trailing={rate ? <span className="shrink-0 type-body-m text-wl-fg-2">% p.a.</span> : undefined}
            />
          </Field>
          <Field label="Loan amount">{amountInput(loanAmount, setLoanAmount, "Same as outstanding")}</Field>
        </div>
      </div>
    );
    footer = cta("Add loan");
  }

  const stepAlign = step === "details" && (kind === "credit" || kind === "loan") ? "start" : "center";

  return (
    <>
      <WealthSheet
        open={open && !handoff}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title={title}
        onBack={onBack}
        step={stepLabel}
        stepAlign={stepAlign}
        footer={footer}
      >
        {body}
      </WealthSheet>

      <MobileDiscardSheet open={confirmOpen} noun="account" onKeepEditing={keepEditing} onDiscard={discardChanges} />

      {handoff === "investment" && (
        <MobileAddInvestmentSheet
          open
          onOpenChange={(v) => {
            if (!v) {
              setHandoff(null);
              onOpenChange(false);
            }
          }}
        />
      )}
      {handoff === "asset" && (
        <AddOtherAssetDialog
          trigger={null}
          open
          onOpenChange={(v) => {
            if (!v) {
              setHandoff(null);
              onOpenChange(false);
            }
          }}
        />
      )}
    </>
  );
}

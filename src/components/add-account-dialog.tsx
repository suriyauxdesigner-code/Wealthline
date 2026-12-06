"use client";

import * as React from "react";
import { PlusIcon } from "@phosphor-icons/react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AccountIcon } from "@/components/finance/account-icon";
import { MerchantAutocomplete } from "@/components/finance/merchant-autocomplete";
import { useAppStore } from "@/lib/store";
import type { Account, AccountGroup, AccountType } from "@/lib/types";

// Accounts are places that hold money (a bank, a wallet, a card, a
// brokerage/demat account) — asset classes like Mutual Fund, ETF, Gold, FD,
// EPF, PPF, and Crypto belong to individual holdings (see Investments' own
// "Asset class" field) rather than to the account itself, so they aren't
// offered here.
export const ACCOUNT_TYPE_OPTIONS: { group: AccountGroup; type: AccountType; label: string }[] = [
  { group: "cash", type: "cash_wallet", label: "Cash wallet" },
  { group: "bank", type: "savings", label: "Savings account" },
  { group: "bank", type: "current", label: "Current account" },
  { group: "credit", type: "credit_card", label: "Credit card" },
  { group: "investment", type: "brokerage", label: "Brokerage / demat account" },
];

// An account created before investment-instrument types were removed from
// this list (e.g. an old "Gold" or "PPF" account) must keep showing and
// saving its real type when edited — falling back to index 0 would silently
// rewrite it to "Cash wallet" the next time someone hits Save.
export function typeOptionsFor(editAccount?: Account) {
  if (editAccount && !ACCOUNT_TYPE_OPTIONS.some((o) => o.group === editAccount.group && o.type === editAccount.type)) {
    const legacyLabel = editAccount.type
      .split("_")
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
    return [...ACCOUNT_TYPE_OPTIONS, { group: editAccount.group, type: editAccount.type, label: legacyLabel }];
  }
  return ACCOUNT_TYPE_OPTIONS;
}

export function typeIndexFor(options: typeof ACCOUNT_TYPE_OPTIONS, group: AccountGroup, type: AccountType): string {
  const i = options.findIndex((o) => o.group === group && o.type === type);
  return String(i === -1 ? 0 : i);
}

interface AddAccountDialogProps {
  /** When set, the dialog edits this account instead of creating one. */
  editAccount?: Account;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddAccountDialog({ editAccount, trigger, open: openProp, onOpenChange }: AddAccountDialogProps) {
  const isEdit = !!editAccount;
  const [openState, setOpenState] = React.useState(false);
  const open = openProp ?? openState;
  const setOpen = onOpenChange ?? setOpenState;

  const addAccount = useAppStore((s) => s.addAccount);
  const updateAccount = useAppStore((s) => s.updateAccount);
  const accounts = useAppStore((s) => s.accounts);
  const pastInstitutionNames = React.useMemo(
    () => accounts.map((a) => a.institution).filter((i): i is string => !!i && i !== "—"),
    [accounts]
  );

  const [name, setName] = React.useState(editAccount?.name ?? "");
  const [institution, setInstitution] = React.useState(editAccount?.institution ?? "");
  const [balance, setBalance] = React.useState(editAccount ? String(editAccount.balance) : "");
  const typeOptions = React.useMemo(() => typeOptionsFor(editAccount), [editAccount]);
  const [typeIndex, setTypeIndex] = React.useState(
    editAccount ? typeIndexFor(typeOptions, editAccount.group, editAccount.type) : "0"
  );

  function reset() {
    if (isEdit) return;
    setName("");
    setInstitution("");
    setBalance("");
    setTypeIndex("0");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name) return;
    const option = typeOptions[Number(typeIndex)];
    const payload = {
      name,
      institution: institution.trim(),
      balance: Number(balance) || 0,
      currency: "INR" as const,
      group: option.group,
      type: option.type,
      isLiabilityAccount: option.group === "credit",
    };

    if (isEdit) {
      await updateAccount(editAccount!.id, payload);
      toast.success("Account updated", { description: name });
    } else {
      await addAccount(payload);
      toast.success("Account added", { description: name });
    }
    reset();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      {trigger !== null && (
        <DialogTrigger asChild>
          {trigger ?? (
            <Button size="sm">
              <PlusIcon /> Add account
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-[22px] tracking-[-0.6px]">{isEdit ? "Edit account" : "Add account"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update this account's details." : "Track a new cash, bank, credit, or investment account."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="account-name">Name</Label>
            <Input id="account-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. ICICI Savings" autoFocus />
          </div>
          <div className="space-y-2">
            <Label className="text-[13px] font-medium text-muted-foreground">Type</Label>
            <Select value={typeIndex} onValueChange={setTypeIndex}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {typeOptions.map((o, i) => (
                  <SelectItem key={i} value={String(i)}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="institution">Institution (optional)</Label>
            <div className="flex items-center gap-2">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-soft">
                <AccountIcon
                  name={name}
                  institution={institution}
                  group={typeOptions[Number(typeIndex)]?.group ?? "bank"}
                  className="size-4 text-muted-foreground"
                />
              </div>
              <MerchantAutocomplete
                id="institution"
                value={institution}
                onChange={setInstitution}
                pastMerchantNames={pastInstitutionNames}
                placeholder="e.g. ICICI Bank"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="account-balance">Current balance</Label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-2xl font-semibold text-muted-foreground">
                ₹
              </span>
              <Input
                id="account-balance"
                inputMode="numeric"
                className="h-16 rounded-2xl pl-10 text-3xl font-semibold tracking-[-1px] tabular-nums"
                value={balance}
                onChange={(e) => setBalance(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="0"
              />
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button size="lg" type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" type="submit">{isEdit ? "Save changes" : "Add account"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

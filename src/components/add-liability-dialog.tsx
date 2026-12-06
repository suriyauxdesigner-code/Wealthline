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
import { useAppStore } from "@/lib/store";
import type { Liability, LiabilityType } from "@/lib/types";

const TYPE_OPTIONS: { value: LiabilityType; label: string }[] = [
  { value: "credit_card", label: "Credit card" },
  { value: "personal_loan", label: "Personal loan" },
  { value: "vehicle_loan", label: "Vehicle loan" },
  { value: "home_loan", label: "Home loan" },
  { value: "education_loan", label: "Education loan" },
  { value: "other", label: "Other debt" },
];

interface AddLiabilityDialogProps {
  /** When set, the dialog edits this liability instead of creating one. */
  editLiability?: Liability;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddLiabilityDialog({ editLiability, trigger, open: openProp, onOpenChange }: AddLiabilityDialogProps) {
  const isEdit = !!editLiability;
  const [openState, setOpenState] = React.useState(false);
  const open = openProp ?? openState;
  const setOpen = onOpenChange ?? setOpenState;

  const addLiability = useAppStore((s) => s.addLiability);
  const updateLiability = useAppStore((s) => s.updateLiability);

  const [name, setName] = React.useState(editLiability?.name ?? "");
  const [type, setType] = React.useState<LiabilityType>(editLiability?.type ?? "personal_loan");
  const [principal, setPrincipal] = React.useState(editLiability ? String(editLiability.principal) : "");
  const [outstanding, setOutstanding] = React.useState(editLiability ? String(editLiability.outstanding) : "");
  const [interestRate, setInterestRate] = React.useState(editLiability ? String(editLiability.interestRate) : "");
  const [monthlyPayment, setMonthlyPayment] = React.useState(
    editLiability ? String(editLiability.monthlyPayment) : ""
  );


  function reset() {
    if (isEdit) return;
    setName("");
    setType("personal_loan");
    setPrincipal("");
    setOutstanding("");
    setInterestRate("");
    setMonthlyPayment("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericPrincipal = Number(principal);
    // A blank Outstanding defaults to the full principal (nothing paid down
    // yet) rather than 0 — an *explicit* 0 is a valid, real state (the debt
    // is fully paid off), so it must not be rejected the way a truly empty
    // field should be.
    const numericOutstanding = outstanding === "" ? numericPrincipal : Number(outstanding);
    if (!name || !numericPrincipal || numericPrincipal <= 0 || Number.isNaN(numericOutstanding) || numericOutstanding < 0) return;

    const payload = {
      name,
      type,
      principal: numericPrincipal,
      outstanding: numericOutstanding,
      interestRate: Number(interestRate) || 0,
      monthlyPayment: Number(monthlyPayment) || 0,
    };

    if (isEdit) {
      await updateLiability(editLiability!.id, payload);
      toast.success("Liability updated", { description: name });
    } else {
      await addLiability(payload);
      toast.success("Liability added", { description: name });
    }
    reset();
    setOpen(false);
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
            <Button size="sm" variant="outline">
              <PlusIcon /> Add liability
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-[22px] tracking-[-0.6px]">{isEdit ? "Edit liability" : "Add liability"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update this liability's details." : "Track a loan or debt that counts against your net worth."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="liability-name">Name</Label>
            <Input
              id="liability-name"
              placeholder="e.g. Home Loan — SBI"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label className="text-[13px] font-medium text-muted-foreground">Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as LiabilityType)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="liability-principal">Principal</Label>
              <Input
                id="liability-principal"
                inputMode="numeric"
                placeholder="0"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="liability-outstanding">Outstanding</Label>
              <Input
                id="liability-outstanding"
                inputMode="numeric"
                placeholder={principal || "Same as principal"}
                value={outstanding}
                onChange={(e) => setOutstanding(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="liability-rate">Interest rate %</Label>
              <Input
                id="liability-rate"
                inputMode="decimal"
                placeholder="0"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value.replace(/[^0-9.]/g, ""))}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-muted-foreground" htmlFor="liability-payment">Monthly payment</Label>
              <Input
                id="liability-payment"
                inputMode="numeric"
                placeholder="0"
                value={monthlyPayment}
                onChange={(e) => setMonthlyPayment(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button size="lg" type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="lg" type="submit">{isEdit ? "Save changes" : "Add liability"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

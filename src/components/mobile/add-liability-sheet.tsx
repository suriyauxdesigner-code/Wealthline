"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { Button, ChipGroup, Field, TextInput } from "./ui";
import { LIABILITY_ICON } from "@/components/wealth-investments/shared";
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

interface MobileAddLiabilitySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editLiability?: Liability;
  /** Pre-selected type for a new debt (Debts › "+ Credit card" / "+ Loan"). */
  defaultType?: LiabilityType;
}

export function MobileAddLiabilitySheet({ open, onOpenChange, editLiability, defaultType = "personal_loan" }: MobileAddLiabilitySheetProps) {
  const isEdit = !!editLiability;
  const addLiability = useAppStore((s) => s.addLiability);
  const updateLiability = useAppStore((s) => s.updateLiability);
  const deleteLiability = useAppStore((s) => s.deleteLiability);

  const [name, setName] = React.useState(editLiability?.name ?? "");
  const [type, setType] = React.useState<LiabilityType>(editLiability?.type ?? defaultType);
  const [principal, setPrincipal] = React.useState(editLiability ? String(editLiability.principal) : "");
  const [outstanding, setOutstanding] = React.useState(editLiability ? String(editLiability.outstanding) : "");
  const [interestRate, setInterestRate] = React.useState(editLiability ? String(editLiability.interestRate) : "");
  const [monthlyPayment, setMonthlyPayment] = React.useState(editLiability ? String(editLiability.monthlyPayment) : "");
  const [submitting, setSubmitting] = React.useState(false);

  const isDirty = useIsDirty({ name, type, principal, outstanding, interestRate, monthlyPayment });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));
  const isCard = type === "credit_card";

  async function handleSubmit() {
    const numericPrincipal = Number(principal);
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

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateLiability(editLiability!.id, payload);
        toast.success("Debt updated", { description: name });
      } else {
        await addLiability(payload);
        toast.success("Debt added", { description: name });
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editLiability) return;
    await deleteLiability(editLiability.id);
    toast.success("Debt removed");
    onOpenChange(false);
  }

  const title = isEdit ? "Edit debt" : isCard ? "Add credit card" : "Add loan";

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title={title}
        footer={
          <Button fullWidth disabled={submitting} onClick={handleSubmit}>
            <Morph active={submitting} off={isEdit ? "Save changes" : "Add debt"} on="Saving…" />
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <ChipGroup
            className="-mx-5 px-5"
            options={TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label, icon: LIABILITY_ICON[o.value] }))}
            value={type}
            onChange={setType}
          />
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder={isCard ? "e.g. IDFC Credit card" : "e.g. Personal loan · HDFC"} />
          </Field>
          <div className="flex gap-2.5">
            <Field label={isCard ? "Credit limit" : "Principal"} className="min-w-0 flex-1">
              <TextInput
                value={principal}
                onChange={(e) => setPrincipal(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="₹0"
                inputMode="numeric"
              />
            </Field>
            <Field label="Outstanding" className="min-w-0 flex-1">
              <TextInput
                value={outstanding}
                onChange={(e) => setOutstanding(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder={principal || "Same"}
                inputMode="numeric"
              />
            </Field>
          </div>
          <div className="flex gap-2.5">
            <Field label="Interest rate (% / year)" className="min-w-0 flex-1">
              <TextInput
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="0%"
                inputMode="decimal"
              />
            </Field>
            <Field label={isCard ? "Monthly payment" : "EMI"} className="min-w-0 flex-1">
              <TextInput
                value={monthlyPayment}
                onChange={(e) => setMonthlyPayment(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="₹0"
                inputMode="numeric"
              />
            </Field>
          </div>

          {isEdit && (
            <Button variant="ghost" size="m" fullWidth className="text-wl-fg-danger" onClick={handleDelete}>
              Delete debt
            </Button>
          )}
        </div>
      </MobileBottomSheet>

      <MobileDiscardSheet open={confirmOpen} noun="liability" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

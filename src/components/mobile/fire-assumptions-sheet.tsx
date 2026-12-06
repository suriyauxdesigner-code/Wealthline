"use client";

import * as React from "react";
import { toast } from "sonner";
import { CaretDownIcon } from "@phosphor-icons/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { Button, Field, fieldBoxClass } from "./ui";
import { compactINR, useInvestedTotal } from "@/components/plan/plan-data";
import { projectFire } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { FIREProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

const SWR_OPTIONS = [3, 3.5, 4, 4.5, 5];

/** Figma "Input" with an inline suffix ("% p.a.", "in today's money"). */
function NumberInput({
  label,
  value,
  onChange,
  prefix,
  suffix,
  decimal,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
  decimal?: boolean;
}) {
  return (
    <Field label={label} className="min-w-0 flex-1">
      <label className={fieldBoxClass}>
        <span className="flex min-w-0 flex-1 items-center gap-1">
          {prefix && <span className="text-wl-fg">{prefix}</span>}
          <input
            value={value}
            onChange={(e) => onChange(e.target.value.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, ""))}
            inputMode={decimal ? "decimal" : "numeric"}
            size={Math.max(1, value.length)}
            className="min-w-0 bg-transparent outline-none"
            aria-label={label}
          />
          {suffix && <span className="truncate text-wl-fg">{suffix}</span>}
        </span>
      </label>
    </Field>
  );
}

interface MobileFireAssumptionsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Figma "Sheet · Edit FIRE assumptions": one screen of inputs with a live
// result (target corpus + freedom age) before saving to the same fireProfile
// record desktop's simulator edits.
export function MobileFireAssumptionsSheet({ open, onOpenChange }: MobileFireAssumptionsSheetProps) {
  const fireProfile = useAppStore((s) => s.fireProfile);
  const updateFireProfile = useAppStore((s) => s.updateFireProfile);
  const invested = useInvestedTotal();

  const [currentAge, setCurrentAge] = React.useState(String(fireProfile.currentAge));
  const [targetAge, setTargetAge] = React.useState(String(fireProfile.targetAge));
  const [monthlySpending, setMonthlySpending] = React.useState(String(Math.round(fireProfile.annualExpenses / 12)));
  const [expectedReturn, setExpectedReturn] = React.useState(String(fireProfile.expectedReturn));
  const [inflation, setInflation] = React.useState(String(fireProfile.inflation));
  const [withdrawalRate, setWithdrawalRate] = React.useState(String(fireProfile.withdrawalRate));
  const [monthlyInvestment, setMonthlyInvestment] = React.useState(String(fireProfile.monthlyInvestment));
  const [incomeGrowth, setIncomeGrowth] = React.useState(String(fireProfile.incomeGrowth));

  const isDirty = useIsDirty({ currentAge, targetAge, monthlySpending, expectedReturn, inflation, withdrawalRate, monthlyInvestment, incomeGrowth });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  const draft: FIREProfile = {
    ...fireProfile,
    currentAge: Number(currentAge) || 0,
    targetAge: Number(targetAge) || 0,
    annualExpenses: (Number(monthlySpending) || 0) * 12,
    expectedReturn: Number(expectedReturn) || 0,
    inflation: Number(inflation) || 0,
    withdrawalRate: Number(withdrawalRate) || 0,
    monthlyInvestment: Number(monthlyInvestment) || 0,
    incomeGrowth: Number(incomeGrowth) || 0,
  };
  const valid = draft.currentAge > 0 && draft.targetAge > draft.currentAge && draft.withdrawalRate > 0;
  const result = valid ? projectFire(draft, invested) : null;

  const swrOptions = SWR_OPTIONS.includes(Number(withdrawalRate)) ? SWR_OPTIONS : [...SWR_OPTIONS, Number(withdrawalRate)].sort((a, b) => a - b);

  function handleSave() {
    if (!valid) return;
    const { id: _id, ...patch } = draft;
    void _id;
    updateFireProfile(patch);
    toast.success("FIRE plan updated");
    onOpenChange(false);
  }

  let freedomLine = "—";
  if (result) {
    if (result.fireAge === null) freedomLine = `Out of reach · needs ${compactINR(result.requiredMonthlyInvestment)}/mo`;
    else if (result.fireAge > draft.targetAge)
      freedomLine = `${result.fireAge} → ${draft.targetAge} needs ${compactINR(result.requiredMonthlyInvestment)}/mo`;
    else freedomLine = `${result.fireAge} · on track for ${draft.targetAge}`;
  }

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title="Assumptions"
        footer={
          <Button fullWidth disabled={!valid} onClick={handleSave}>
            Save &amp; recalculate
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <p className="type-body-s text-wl-fg-3">Change these to see your freedom age update</p>
          <div className="flex gap-2.5">
            <NumberInput label="Current age" value={currentAge} onChange={setCurrentAge} />
            <NumberInput label="Target age" value={targetAge} onChange={setTargetAge} />
          </div>
          <NumberInput
            label="Monthly spend in retirement"
            value={monthlySpending ? Number(monthlySpending).toLocaleString("en-IN") : ""}
            onChange={setMonthlySpending}
            prefix="₹"
            suffix="in today’s money"
          />
          <div className="flex gap-2.5">
            <NumberInput label="Expected return" value={expectedReturn} onChange={setExpectedReturn} suffix="% p.a." decimal />
            <NumberInput label="Inflation" value={inflation} onChange={setInflation} suffix="% p.a." decimal />
          </div>
          <div className="flex gap-2.5">
            <NumberInput
              label="Monthly investment"
              value={monthlyInvestment ? Number(monthlyInvestment).toLocaleString("en-IN") : ""}
              onChange={setMonthlyInvestment}
              prefix="₹"
            />
            <NumberInput label="Yearly step-up" value={incomeGrowth} onChange={setIncomeGrowth} suffix="%" decimal />
          </div>
          <Field label="Safe withdrawal rate">
            <label className={cn(fieldBoxClass, "relative")}>
              <span className="min-w-0 flex-1 truncate">{withdrawalRate}%</span>
              <CaretDownIcon className="size-5 shrink-0 text-wl-fg" weight="bold" />
              <select
                value={withdrawalRate}
                onChange={(e) => setWithdrawalRate(e.target.value)}
                aria-label="Safe withdrawal rate"
                className="absolute inset-0 cursor-pointer opacity-0"
              >
                {swrOptions.map((o) => (
                  <option key={o} value={String(o)}>
                    {o}%
                  </option>
                ))}
              </select>
            </label>
          </Field>

          <div className="flex flex-col rounded-wl-xl border border-wl-line-subtle bg-wl-surface px-4 py-1">
            <div className="flex items-center justify-between gap-3 border-b border-wl-line-subtle py-3.25">
              <p className="type-body-m text-wl-fg-2">Target corpus</p>
              <p className="type-label-l text-wl-fg">{result ? compactINR(result.fireNumberToday) : "—"}</p>
            </div>
            <div className="flex items-center justify-between gap-3 py-3.25">
              <p className="shrink-0 type-body-m text-wl-fg-2">Freedom age</p>
              <p className="truncate type-label-l text-wl-fg-brand">{freedomLine}</p>
            </div>
          </div>
        </div>
      </MobileBottomSheet>

      <MobileDiscardSheet open={confirmOpen} noun="assumptions" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "@/components/mobile/bottom-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "@/components/mobile/discard-guard";
import { AmountDisplay, Button, Chip, ProgressBar } from "@/components/mobile/ui";
import { calcGoalProgress, formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { compactINR, goalStats, monthYear } from "./plan-data";

const digits = (v: string) => v.replace(/[^0-9]/g, "");

/**
 * Figma "Sheet · Add money to goal". Adds to the goal's saved amount
 * (goals aren't linked to accounts, so the design's "From" account picker
 * is not shown — nothing would be debited).
 */
export function AddMoneySheet({ goal, open, onOpenChange }: { goal: Goal; open: boolean; onOpenChange: (open: boolean) => void }) {
  const updateGoal = useAppStore((s) => s.updateGoal);
  const { monthly } = goalStats(goal);
  const presets = Array.from(new Set([1000, 5000, Math.round(monthly)])).filter((v) => v > 0);

  const [amount, setAmount] = React.useState(String(presets[1] ?? presets[0] ?? ""));
  const [submitting, setSubmitting] = React.useState(false);
  const isDirty = useIsDirty({ amount });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  const value = Number(amount) || 0;
  const after = goal.currentAmount + value;
  const afterPct = calcGoalProgress(after, goal.targetAmount);
  const afterStats = goalStats({ ...goal, currentAmount: after });

  async function handleSubmit() {
    if (value <= 0) return;
    setSubmitting(true);
    try {
      await updateGoal(goal.id, { currentAmount: after });
      toast.success(`Added ${formatINR(value)}`, { description: goal.name });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title="Add money"
        footer={
          <Button fullWidth disabled={value <= 0 || submitting} onClick={handleSubmit}>
            <Morph active={submitting} off={value > 0 ? `Add ${formatINR(value)}` : "Add money"} on="Saving…" />
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <p className="type-body-s text-wl-fg-3">
            {goal.name} · {compactINR(goal.currentAmount)} of {compactINR(goal.targetAmount)}
          </p>
          <AmountDisplay meta={`To ${goal.name}`}>
            <input
              value={amount ? `₹${Number(amount).toLocaleString("en-IN")}` : ""}
              onChange={(e) => setAmount(digits(e.target.value))}
              placeholder="₹0"
              inputMode="numeric"
              aria-label="Amount"
              autoFocus
              className="w-full bg-transparent text-center outline-none placeholder:text-wl-fg-3"
            />
          </AmountDisplay>
          <div className="flex gap-2">
            {presets.map((p) => (
              <Chip key={p} selected={value === p} onClick={() => setAmount(String(p))}>
                {formatINR(p)}
              </Chip>
            ))}
          </div>
          <ProgressBar value={afterPct} tone="success" />
          <p className="type-caption text-wl-fg-3">
            After this: {compactINR(after)} of {compactINR(goal.targetAmount)} · {Math.round(afterPct)}%
            {afterStats.status.label === "Reached"
              ? " · goal reached"
              : ` · ${afterStats.status.label === "On track" ? "on track" : "behind"} for ${monthYear(goal.targetDate)}`}
          </p>
        </div>
      </MobileBottomSheet>

      <MobileDiscardSheet open={confirmOpen} noun="amount" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

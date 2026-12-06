"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";
import { CalendarBlankIcon, CaretDownIcon, SparkleIcon } from "@phosphor-icons/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { AmountDisplay, Button, CategoryIcon, Field, TextInput, fieldBoxClass, type Tone } from "./ui";
import { resolveIcon } from "@/components/finance/icon-map";
import { compactINR, monthYear } from "@/components/plan/plan-data";
import { calcRequiredMonthlyContribution, formatINR } from "@/lib/calculations";
import { cashFlowForMonth, getCurrentMonthKey } from "@/lib/selectors";
import { useAppStore } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { cn } from "@/lib/utils";

// Figma "Sheet · Add goal" icon picker — stored icon name (resolved through
// icon-map) + the chart token that colours the goal's ring.
const GOAL_ICONS: { icon: string; tone: Exclude<Tone, "neutral">; color: string; label: string }[] = [
  { icon: "Plane", tone: "blue", color: "chart-2", label: "Travel" },
  { icon: "Home", tone: "amber", color: "chart-4", label: "Home" },
  { icon: "Briefcase", tone: "violet", color: "chart-1", label: "Work" },
  { icon: "Gift", tone: "pink", color: "chart-5", label: "Gift" },
  { icon: "Target", tone: "green", color: "chart-6", label: "Goal" },
  { icon: "Car", tone: "teal", color: "chart-3", label: "Vehicle" },
];

interface MobileAddGoalSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editGoal?: Goal;
  /** Called after the goal is deleted (edit mode), e.g. to leave its detail page. */
  onDeleted?: () => void;
}

const digits = (v: string) => v.replace(/[^0-9]/g, "");
const rupees = (v: string) => (v ? `₹${Number(v).toLocaleString("en-IN")}` : "");

export function MobileAddGoalSheet({ open, onOpenChange, editGoal, onDeleted }: MobileAddGoalSheetProps) {
  const isEdit = !!editGoal;
  const addGoal = useAppStore((s) => s.addGoal);
  const updateGoal = useAppStore((s) => s.updateGoal);
  const deleteGoal = useAppStore((s) => s.deleteGoal);
  const transactions = useAppStore((s) => s.transactions);

  const [icon, setIcon] = React.useState(editGoal?.icon ?? GOAL_ICONS[0].icon);
  const [name, setName] = React.useState(editGoal?.name ?? "");
  const [target, setTarget] = React.useState(editGoal ? String(editGoal.targetAmount) : "");
  const [current, setCurrent] = React.useState(editGoal ? String(editGoal.currentAmount) : "");
  const [date, setDate] = React.useState(editGoal?.targetDate ?? "");
  const [submitting, setSubmitting] = React.useState(false);
  const dateRef = React.useRef<HTMLInputElement>(null);

  const isDirty = useIsDirty({ icon, name, target, current, date });
  const planChanged = useIsDirty({ target, current, date });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  const targetN = Number(target) || 0;
  const savedN = Number(current) || 0;
  const required = targetN > 0 && date ? Math.ceil(calcRequiredMonthlyContribution(savedN, targetN, date)) : null;
  const leftThisMonth = React.useMemo(() => {
    const flow = cashFlowForMonth(transactions, getCurrentMonthKey());
    return flow.income > 0 ? flow.remaining : null;
  }, [transactions]);
  const canSubmit = !!name.trim() && targetN > 0 && !!date && !submitting;

  async function handleSubmit() {
    if (!canSubmit) return;
    const picked = GOAL_ICONS.find((g) => g.icon === icon);
    // The design asks for no contribution field — the monthly amount is the
    // one needed to hit the target by the date. Untouched plans on edit keep
    // whatever contribution was set before (e.g. from the desktop dialog).
    const monthlyContribution = isEdit && !planChanged ? editGoal!.monthlyContribution : (required ?? 0);
    const payload = {
      name: name.trim(),
      icon,
      targetAmount: targetN,
      currentAmount: savedN,
      targetDate: date,
      monthlyContribution,
      ...(picked ? { color: picked.color } : {}),
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateGoal(editGoal!.id, payload);
        toast.success("Goal updated", { description: payload.name });
      } else {
        await addGoal({ ...payload, color: picked?.color ?? "chart-6" });
        toast.success("Goal created", { description: payload.name });
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editGoal) return;
    await deleteGoal(editGoal.id);
    toast.success("Goal removed");
    onOpenChange(false);
    onDeleted?.();
  }

  function openDatePicker() {
    const el = dateRef.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
    }
  }

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title={isEdit ? "Edit goal" : "New goal"}
        footer={
          <div className="flex flex-col gap-1">
            <Button fullWidth disabled={!canSubmit} onClick={handleSubmit}>
              <Morph active={submitting} off={isEdit ? "Save changes" : "Create goal"} on="Saving…" />
            </Button>
            {isEdit && (
              <Button variant="ghost" fullWidth className="text-wl-fg-danger" onClick={handleDelete}>
                Delete goal
              </Button>
            )}
          </div>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <div role="radiogroup" aria-label="Goal icon" className="flex gap-2.5">
            {GOAL_ICONS.map((g) => (
              <button
                key={g.icon}
                type="button"
                role="radio"
                aria-checked={icon === g.icon}
                aria-label={g.label}
                onClick={() => setIcon(g.icon)}
                className="rounded-wl-md transition-transform active:scale-95"
              >
                <CategoryIcon
                  icon={resolveIcon(g.icon)}
                  tone={g.tone}
                  className={cn("border-2", icon === g.icon ? "border-wl-line-strong" : "border-transparent")}
                />
              </button>
            ))}
          </div>

          <Field label="Goal name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Goa trip" />
          </Field>

          <AmountDisplay meta="Target amount">
            <input
              value={rupees(target)}
              onChange={(e) => setTarget(digits(e.target.value))}
              placeholder="₹0"
              inputMode="numeric"
              aria-label="Target amount"
              className="w-full bg-transparent text-center outline-none placeholder:text-wl-fg-3"
            />
          </AmountDisplay>

          <div className="flex gap-2.5">
            <Field label="Target date" className="min-w-0 flex-1">
              <button type="button" onClick={openDatePicker} className={cn(fieldBoxClass, "relative text-left")}>
                <CalendarBlankIcon className="size-5 shrink-0 text-wl-fg" weight="fill" />
                <span className={cn("min-w-0 flex-1 truncate", date ? "text-wl-fg" : "text-wl-fg-3")}>
                  {date ? monthYear(date) : "Pick a date"}
                </span>
                <CaretDownIcon className="size-5 shrink-0 text-wl-fg" weight="bold" />
                <input
                  ref={dateRef}
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  tabIndex={-1}
                  aria-label="Target date"
                  className="pointer-events-none absolute inset-0 opacity-0"
                />
              </button>
            </Field>
            <Field label="Already saved" className="min-w-0 flex-1">
              <TextInput
                value={rupees(current)}
                onChange={(e) => setCurrent(digits(e.target.value))}
                placeholder="₹0"
                inputMode="numeric"
              />
            </Field>
          </div>

          {required !== null && required > 0 && (
            <div className="flex items-center gap-2.5 rounded-wl-md bg-wl-brand-subtle px-3.5 py-3">
              <CategoryIcon icon={SparkleIcon} tone="violet" size="s" />
              <p className="min-w-0 flex-1 type-body-s text-wl-fg-brand">
                Save {formatINR(required)}/mo to reach {formatINR(targetN)} by {monthYear(date)}
                {leftThisMonth === null
                  ? "."
                  : leftThisMonth >= required
                    ? ` — fits inside your ${compactINR(leftThisMonth)} left this month.`
                    : ` — more than the ${compactINR(Math.max(0, leftThisMonth))} left this month.`}
              </p>
            </div>
          )}
        </div>
      </MobileBottomSheet>

      <MobileDiscardSheet open={confirmOpen} noun="goal" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

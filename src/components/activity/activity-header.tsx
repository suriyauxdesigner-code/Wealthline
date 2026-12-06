"use client";

import * as React from "react";
import { CalendarBlankIcon } from "@phosphor-icons/react";

import { IconButton, SegmentedControl, TopBarLarge } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { isInMonth } from "@/lib/selectors";
import { MonthPickerSheet } from "./month-picker-sheet";
import { longMonthLabel, useActivityMonth, useActivityPeriodStore } from "./period-store";

export type ActivityTab = "transactions" | "budgets" | "review";

const TABS: { value: ActivityTab; label: string; href: string }[] = [
  { value: "transactions", label: "Transactions", href: "/transactions" },
  { value: "budgets", label: "Budgets", href: "/budget" },
  { value: "review", label: "Review", href: "/reports" },
];

/**
 * Shared top of the three Activity screens (Figma 37:709 / 37:931 / 37:1092):
 * Top bar · Large "Activity" with "<Month Year> · N transactions", the
 * calendar action that opens the Activity period picker, and the
 * Transactions / Budgets / Review segmented control (route links).
 */
export function ActivityHeader({ active, eyebrow }: { active: ActivityTab; eyebrow?: string }) {
  const transactions = useAppStore((s) => s.transactions);
  const monthKey = useActivityMonth();
  const setMonthKey = useActivityPeriodStore((s) => s.setMonthKey);
  const [pickerOpen, setPickerOpen] = React.useState(false);

  const count = transactions.filter((t) => isInMonth(t, monthKey)).length;
  const defaultEyebrow = `${longMonthLabel(monthKey)} · ${count} transaction${count === 1 ? "" : "s"}`;

  return (
    <>
      <TopBarLarge
        title="Activity"
        eyebrow={eyebrow ?? defaultEyebrow}
        actions={<IconButton icon={CalendarBlankIcon} label="Select month" onClick={() => setPickerOpen(true)} />}
      />
      <SegmentedControl options={TABS} value={active} />
      {pickerOpen && (
        <MonthPickerSheet open={pickerOpen} onOpenChange={setPickerOpen} monthKey={monthKey} onSelect={setMonthKey} />
      )}
    </>
  );
}

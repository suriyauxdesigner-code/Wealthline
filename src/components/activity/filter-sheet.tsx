"use client";

import * as React from "react";
import { CalendarBlankIcon } from "@phosphor-icons/react";

import { MobileBottomSheet } from "@/components/mobile/bottom-sheet";
import { Button, Chip, Field, fieldBoxClass } from "@/components/mobile/ui";
import { resolveIcon } from "@/components/finance/icon-map";
import type { Account, Category } from "@/lib/types";
import { DateRangeSheet, shortRangeLabel } from "./date-range-sheet";
import { EMPTY_FILTERS, thisMonthChipLabel, type DateMode, type TransactionFilterValues } from "./transaction-filters";

export interface ActivityFilterState {
  filters: TransactionFilterValues;
  dateMode: DateMode;
  custom: { start: Date; end: Date } | null;
}

const TYPE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfers" },
];

function Overline({ children }: { children: React.ReactNode }) {
  return <p className="type-overline text-wl-fg-3">{children}</p>;
}

function ChipRow({ children }: { children: React.ReactNode }) {
  return <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">{children}</div>;
}

function AmountInput({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={label} className="min-w-0 flex-1">
      <label className={fieldBoxClass}>
        {value && <span className="-mr-2.5 text-wl-fg">₹</span>}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ""))}
          placeholder={placeholder}
          inputMode="numeric"
          aria-label={`${label} amount`}
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-wl-fg-3"
        />
      </label>
    </Field>
  );
}

/**
 * Figma "Sheet · Filter transactions" (64:11320). Edits a draft of the
 * Activity filters; "Show N results" applies it, Reset clears the draft.
 * "Custom" opens the stacked Date range sheet (64:11493).
 */
export function FilterSheet({
  open,
  onOpenChange,
  value,
  monthKey,
  categories,
  accounts,
  countFor,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: ActivityFilterState;
  monthKey: string;
  categories: Category[];
  accounts: Account[];
  countFor: (draft: ActivityFilterState) => number;
  onApply: (draft: ActivityFilterState) => void;
}) {
  const [draft, setDraft] = React.useState<ActivityFilterState>(value);
  const [rangeOpen, setRangeOpen] = React.useState(false);
  const f = draft.filters;

  function setFilter<K extends keyof TransactionFilterValues>(key: K, v: TransactionFilterValues[K]) {
    setDraft((d) => ({ ...d, filters: { ...d.filters, [key]: v } }));
  }

  const count = countFor(draft);
  const dateOptions: { value: Exclude<DateMode, "custom">; label: string }[] = [
    { value: "month", label: thisMonthChipLabel(monthKey) },
    { value: "last-month", label: "Last month" },
    { value: "3-months", label: "3 months" },
  ];

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title="Filters"
        footer={
          <div className="flex gap-2.5">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setDraft({ filters: EMPTY_FILTERS, dateMode: "month", custom: null })}
            >
              Reset
            </Button>
            <Button
              className="flex-[2]"
              onClick={() => {
                onApply(draft);
                onOpenChange(false);
              }}
            >
              Show {count} result{count === 1 ? "" : "s"}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3.5">
          <Overline>Type</Overline>
          <ChipRow>
            {TYPE_OPTIONS.map((o) => (
              <Chip key={o.value} selected={f.type === o.value} onClick={() => setFilter("type", o.value)}>
                {o.label}
              </Chip>
            ))}
          </ChipRow>

          <Overline>Date</Overline>
          <ChipRow>
            {dateOptions.map((o) => (
              <Chip key={o.value} selected={draft.dateMode === o.value} onClick={() => setDraft((d) => ({ ...d, dateMode: o.value }))}>
                {o.label}
              </Chip>
            ))}
            <Chip icon={CalendarBlankIcon} selected={draft.dateMode === "custom"} onClick={() => setRangeOpen(true)}>
              {draft.dateMode === "custom" && draft.custom ? shortRangeLabel(draft.custom.start, draft.custom.end) : "Custom"}
            </Chip>
          </ChipRow>

          <Overline>Category</Overline>
          <ChipRow>
            {categories.map((c) => (
              <Chip
                key={c.id}
                icon={resolveIcon(c.icon)}
                selected={f.categoryId === c.id}
                onClick={() => setFilter("categoryId", f.categoryId === c.id ? "all" : c.id)}
              >
                {c.name}
              </Chip>
            ))}
          </ChipRow>

          <Overline>Account</Overline>
          <ChipRow>
            <Chip selected={f.accountId === "all"} onClick={() => setFilter("accountId", "all")}>
              All
            </Chip>
            {accounts.map((a) => (
              <Chip key={a.id} selected={f.accountId === a.id} onClick={() => setFilter("accountId", a.id)}>
                {a.name}
              </Chip>
            ))}
          </ChipRow>

          <Overline>Amount</Overline>
          <div className="flex gap-2.5">
            <AmountInput label="Min" value={f.minAmount} placeholder="₹0" onChange={(v) => setFilter("minAmount", v)} />
            <AmountInput label="Max" value={f.maxAmount} placeholder="Any" onChange={(v) => setFilter("maxAmount", v)} />
          </div>
        </div>
      </MobileBottomSheet>

      {rangeOpen && (
        <DateRangeSheet
          open={rangeOpen}
          onOpenChange={setRangeOpen}
          initial={draft.custom}
          onApply={(range) => setDraft((d) => ({ ...d, dateMode: "custom", custom: range }))}
          onCloseAll={() => {
            setRangeOpen(false);
            onOpenChange(false);
          }}
        />
      )}
    </>
  );
}

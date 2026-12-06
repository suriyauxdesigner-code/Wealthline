"use client";

import * as React from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";

import { MobileBottomSheet } from "@/components/mobile/bottom-sheet";
import { Button, IconButton } from "@/components/mobile/ui";
import { getCurrentMonthKey } from "@/lib/selectors";
import { cn } from "@/lib/utils";
import { longMonthLabel } from "./period-store";

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleDateString("en-IN", { month: "short" })
);

/** Figma "Month cell" (44:535): Default / Selected / Disabled (future months). */
function MonthCell({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "flex h-11 min-w-0 flex-1 items-center justify-center rounded-wl-md type-label-m transition-[transform,colors] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
        selected ? "bg-wl-inverse text-wl-fg-inverse" : "border border-wl-line-subtle bg-wl-surface-2 text-wl-fg"
      )}
    >
      {label}
    </button>
  );
}

/**
 * Figma "Sheet · Month picker" (45:6564) — the Activity period. Year
 * stepper + 4×3 month grid (Figma "Month picker" 44:536); future months are
 * disabled. The CTA commits the selection.
 */
export function MonthPickerSheet({
  open,
  onOpenChange,
  monthKey,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  monthKey: string;
  onSelect: (monthKey: string) => void;
}) {
  const currentKey = getCurrentMonthKey();
  const [draft, setDraft] = React.useState(monthKey);
  const [year, setYear] = React.useState(() => Number(monthKey.slice(0, 4)));
  const currentYear = Number(currentKey.slice(0, 4));

  return (
    <MobileBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Select month"
      footer={
        <Button
          fullWidth
          onClick={() => {
            onSelect(draft);
            onOpenChange(false);
          }}
        >
          Show {longMonthLabel(draft)}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <IconButton icon={CaretLeftIcon} weight="bold" size="s" label="Previous year" onClick={() => setYear((y) => y - 1)} />
          <p className="min-w-0 flex-1 text-center type-h3 text-wl-fg tabular-nums">{year}</p>
          <IconButton
            icon={CaretRightIcon}
            weight="bold"
            size="s"
            label="Next year"
            onClick={() => setYear((y) => y + 1)}
            disabled={year >= currentYear}
          />
        </div>
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex gap-2">
            {MONTHS.slice(row * 3, row * 3 + 3).map((label, col) => {
              const key = `${year}-${String(row * 3 + col + 1).padStart(2, "0")}`;
              return (
                <MonthCell
                  key={key}
                  label={label}
                  selected={key === draft}
                  disabled={key > currentKey}
                  onClick={() => setDraft(key)}
                />
              );
            })}
          </div>
        ))}
      </div>
    </MobileBottomSheet>
  );
}

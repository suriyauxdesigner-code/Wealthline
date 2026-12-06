"use client";

import * as React from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { Button, Chip, IconButton } from "./ui";
import { cn } from "@/lib/utils";

// ── yyyy-mm-dd helpers (local time, never UTC-shifted) ────────────────────

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function addDays(d: Date, n: number) {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
}

/** "6 Dec 2026" */
export function formatLongDate(value: string): string {
  return parseISODate(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Field value: "Today, 6 Dec 2026" / "Yesterday, 5 Dec 2026" / "Sat, 6 Dec 2026". */
export function formatFieldDate(value: string): string {
  const today = toISODate(new Date());
  const yesterday = toISODate(addDays(new Date(), -1));
  const long = formatLongDate(value);
  if (value.slice(0, 10) === today) return `Today, ${long}`;
  if (value.slice(0, 10) === yesterday) return `Yesterday, ${long}`;
  const weekday = parseISODate(value).toLocaleDateString("en-GB", { weekday: "short" });
  return `${weekday}, ${long}`;
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** Six-week Monday-first grid for the month containing `month`. */
function monthGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = addDays(first, -offset);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const cells = Math.ceil((offset + last.getDate()) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => addDays(start, i));
}

/** Figma "Day cell" (44:426): default / outside month / today ring / selected. */
function DayCell({
  date,
  outside,
  today,
  selected,
  onSelect,
}: {
  date: Date;
  outside: boolean;
  today: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={date.toDateString()}
      className={cn(
        "mx-auto flex size-10 items-center justify-center rounded-full type-label-m transition-[transform,background-color] duration-200 active:scale-90",
        selected
          ? "bg-wl-brand text-wl-on-brand shadow-wl-glow"
          : today
            ? "border-[1.5px] border-wl-focus text-wl-fg-brand"
            : outside
              ? "text-wl-fg-3"
              : "text-wl-fg"
      )}
    >
      {date.getDate()}
    </button>
  );
}

/**
 * Figma "Sheet · Date picker" (45:5517) — stacked over an entry sheet.
 * Today / Yesterday quick chips, a month calendar (component "Date picker"
 * 44:427), and a "Done · <date>" CTA that commits the draft selection.
 */
export function MobileDatePickerSheet({
  open,
  onOpenChange,
  value,
  onChange,
  title = "Select date",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** yyyy-mm-dd */
  value: string;
  onChange: (value: string) => void;
  title?: string;
}) {
  const [draft, setDraft] = React.useState(value.slice(0, 10));
  const [month, setMonth] = React.useState(() => parseISODate(value));

  // Re-seed the draft each time the sheet opens.
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setDraft(value.slice(0, 10));
      setMonth(parseISODate(value));
    }
  }

  const todayISO = toISODate(new Date());
  const yesterdayISO = toISODate(addDays(new Date(), -1));
  const isCustom = draft !== todayISO && draft !== yesterdayISO;

  function pick(iso: string) {
    setDraft(iso);
    setMonth(parseISODate(iso));
  }

  const monthLabel = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <MobileBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      stacked
      footer={
        <Button
          fullWidth
          onClick={() => {
            onChange(draft);
            onOpenChange(false);
          }}
        >
          Done · {formatLongDate(draft)}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Chip selected={draft === todayISO} onClick={() => pick(todayISO)}>
            Today
          </Chip>
          <Chip selected={draft === yesterdayISO} onClick={() => pick(yesterdayISO)}>
            Yesterday
          </Chip>
          {isCustom && (
            <Chip selected>{parseISODate(draft).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</Chip>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <p className="flex-1 type-h3 text-wl-fg">{monthLabel}</p>
            <IconButton
              icon={CaretLeftIcon}
              weight="bold"
              size="s"
              label="Previous month"
              onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
            />
            <IconButton
              icon={CaretRightIcon}
              weight="bold"
              size="s"
              label="Next month"
              onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
            />
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {WEEKDAYS.map((d) => (
              <p key={d} className="pb-2 text-center type-caption text-wl-fg-3">
                {d}
              </p>
            ))}
            {monthGrid(month).map((d) => {
              const iso = toISODate(d);
              return (
                <DayCell
                  key={iso}
                  date={d}
                  outside={d.getMonth() !== month.getMonth()}
                  today={iso === todayISO}
                  selected={iso === draft}
                  onSelect={() => pick(iso)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </MobileBottomSheet>
  );
}

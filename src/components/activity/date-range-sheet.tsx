"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react";

import { Button, Field, IconButton, fieldBoxClass } from "@/components/mobile/ui";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function sameDay(a: Date | null, b: Date | null): boolean {
  return !!a && !!b && a.toDateString() === b.toDateString();
}

function fullDate(d: Date): string {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** "8 – 14 Dec", "28 Nov – 4 Dec", "28 Dec 2025 – 4 Jan 2026". */
export function shortRangeLabel(start: Date, end: Date): string {
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  if (sameMonth) return `${start.getDate()} – ${end.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
  const opts: Intl.DateTimeFormatOptions = sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" };
  return `${start.toLocaleDateString("en-IN", opts)} – ${end.toLocaleDateString("en-IN", opts)}`;
}

/** Monday-first 6-week grid for the month containing `month`. */
function calendarDays(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  const lastOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const totalCells = Math.ceil((offset + lastOfMonth.getDate()) / 7) * 7;
  return Array.from({ length: totalCells }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/**
 * Figma "Sheet · Date range" (64:11493) — "Custom range", stacked over the
 * Filters sheet: back + centred title + close, From/To fields (the focused
 * one receives the next tapped day), a month calendar with the range
 * highlighted, and "Apply · 8 – 14 Dec".
 */
export function DateRangeSheet({
  open,
  onOpenChange,
  initial,
  onApply,
  onCloseAll,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: { start: Date; end: Date } | null;
  onApply: (range: { start: Date; end: Date }) => void;
  /** X closes the whole filter flow (back only returns to Filters). */
  onCloseAll?: () => void;
}) {
  const today = startOfDay(new Date());
  const [start, setStart] = React.useState<Date | null>(initial ? startOfDay(initial.start) : null);
  const [end, setEnd] = React.useState<Date | null>(initial ? startOfDay(initial.end) : null);
  const [editing, setEditing] = React.useState<"from" | "to">(initial ? "to" : "from");
  const [month, setMonth] = React.useState(() => {
    const base = initial?.end ?? today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  function pick(day: Date) {
    if (editing === "from" || !start) {
      setStart(day);
      if (end && end < day) setEnd(null);
      setEditing("to");
      return;
    }
    if (day < start) {
      setStart(day);
      return;
    }
    setEnd(day);
  }

  const days = calendarDays(month);
  const monthTitle = month.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const ready = !!start && !!end;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-wl-scrim data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
          className="wl-mobile fixed inset-x-0 bottom-0 z-[60] mx-auto flex max-h-[92svh] max-w-md flex-col gap-4 rounded-t-wl-xl bg-wl-surface px-5 pt-2.5 pb-[max(34px,env(safe-area-inset-bottom))] shadow-wl-sheet outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom"
        >
          <div className="flex shrink-0 justify-center">
            <div className="h-[5px] w-10 rounded-[3px] bg-wl-surface-3" />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <IconButton icon={CaretLeftIcon} weight="bold" size="s" label="Back to filters" onClick={() => onOpenChange(false)} />
            <Dialog.Title className="min-w-0 flex-1 truncate text-center type-h2 text-wl-fg">Custom range</Dialog.Title>
            <IconButton icon={XIcon} weight="bold" size="s" label="Close" onClick={onCloseAll ?? (() => onOpenChange(false))} />
          </div>

          <div className="-mx-5 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5">
            <div className="flex gap-2.5">
              {(["from", "to"] as const).map((which) => {
                const value = which === "from" ? start : end;
                return (
                  <Field key={which} label={which === "from" ? "From" : "To"} className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setEditing(which)}
                      aria-pressed={editing === which}
                      className={cn(fieldBoxClass, "text-left", editing === which && "border-[1.5px] border-wl-focus")}
                    >
                      <span className={cn("truncate", !value && "text-wl-fg-3")}>{value ? fullDate(value) : "Select"}</span>
                    </button>
                  </Field>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate type-h3 text-wl-fg">{monthTitle}</p>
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

            <div className="grid grid-cols-7 gap-y-1.5">
              {WEEKDAYS.map((d) => (
                <p key={d} className="pb-2 text-center type-caption text-wl-fg-3">
                  {d}
                </p>
              ))}
              {days.map((day) => {
                const outside = day.getMonth() !== month.getMonth();
                const isStart = sameDay(day, start);
                const isEnd = sameDay(day, end);
                const inRange = !!start && !!end && day > start && day < end;
                const isToday = sameDay(day, today);
                return (
                  <div key={day.toISOString()} className={cn("flex h-11 items-center justify-center", inRange && "bg-wl-brand-subtle")}>
                    <button
                      type="button"
                      onClick={() => pick(day)}
                      aria-label={fullDate(day)}
                      aria-pressed={isStart || isEnd}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-full type-label-m tabular-nums transition-[transform,colors] active:scale-95",
                        isStart || isEnd
                          ? "bg-wl-brand text-wl-on-brand"
                          : inRange
                            ? "text-wl-fg-brand"
                            : outside
                              ? "text-wl-fg-3"
                              : "text-wl-fg",
                        isToday && !isStart && !isEnd && "border-[1.5px] border-wl-focus"
                      )}
                    >
                      {day.getDate()}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="shrink-0">
            <Button
              fullWidth
              disabled={!ready}
              onClick={() => {
                if (!start || !end) return;
                onApply({ start, end: new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999) });
                onOpenChange(false);
              }}
            >
              {ready ? `Apply · ${shortRangeLabel(start!, end!)}` : "Pick an end date"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

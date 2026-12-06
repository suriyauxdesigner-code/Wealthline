"use client";

import * as React from "react";
import { TrendDownIcon, TrendUpIcon } from "@phosphor-icons/react";

import { Badge, Card, SegmentedControl } from "@/components/mobile/ui";
import { formatINR } from "@/lib/calculations";
import { getCurrentMonthKey, monthKeyToRange } from "@/lib/selectors";
import type { Transaction } from "@/lib/types";
import { cn } from "@/lib/utils";
import { longMonthLabel, shiftMonthKey, shortMonthName } from "./period-store";

type Granularity = "daily" | "weekly" | "monthly";

interface BarDatum {
  label: string;
  caption: string;
  value: number;
  /** Bars after "today" — shown empty and not counted in the average. */
  future: boolean;
}

const PLOT_HEIGHT = 140;
const DAY_MS = 86_400_000;

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function mondayOf(d: Date): Date {
  const day = startOfDay(d);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - ((day.getDay() + 6) % 7));
}

function localDay(t: Transaction): Date {
  return new Date(t.date.slice(0, 10) + "T00:00:00");
}

function spendBetween(expenses: Transaction[], start: Date, endExclusive: Date): number {
  const a = start.getTime();
  const b = endExclusive.getTime();
  return expenses.reduce((s, t) => {
    const d = localDay(t).getTime();
    return d >= a && d < b ? s + t.amount : s;
  }, 0);
}

function buildBars(granularity: Granularity, expenses: Transaction[], monthKey: string): { bars: BarDatum[]; anchorIndex: number } {
  const today = startOfDay(new Date());
  const isCurrentMonth = monthKey === getCurrentMonthKey();
  const anchor = isCurrentMonth ? today : startOfDay(monthKeyToRange(monthKey).end);

  if (granularity === "daily") {
    const monday = mondayOf(anchor);
    const bars = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const next = new Date(day.getTime() + DAY_MS);
      const isToday = day.getTime() === today.getTime();
      return {
        label: day.toLocaleDateString("en-IN", { weekday: "short" }),
        caption: isToday ? "Spent today" : `Spent on ${day.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}`,
        value: spendBetween(expenses, day, next),
        future: day > today,
      };
    });
    return { bars, anchorIndex: (anchor.getDay() + 6) % 7 };
  }

  if (granularity === "weekly") {
    const lastMonday = mondayOf(anchor);
    const bars = Array.from({ length: 5 }, (_, i) => {
      const start = new Date(lastMonday.getFullYear(), lastMonday.getMonth(), lastMonday.getDate() - (4 - i) * 7);
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
      const isThisWeek = today >= start && today < end;
      const startLabel = start.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      return {
        label: startLabel,
        caption: isThisWeek ? "Spent this week" : `Spent week of ${startLabel}`,
        value: spendBetween(expenses, start, end),
        future: false,
      };
    });
    return { bars, anchorIndex: 4 };
  }

  const bars = Array.from({ length: 6 }, (_, i) => {
    const key = shiftMonthKey(monthKey, i - 5);
    const { start, end } = monthKeyToRange(key);
    return {
      label: shortMonthName(key),
      caption: key === getCurrentMonthKey() ? "Spent this month" : `Spent in ${longMonthLabel(key)}`,
      value: spendBetween(expenses, start, new Date(end.getTime() + 1)),
      future: false,
    };
  });
  return { bars, anchorIndex: 5 };
}

/**
 * Figma "Bar chart card" (18:15) on Activity · Review: caption + amount +
 * "vs avg" badge, Daily / Weekly / Monthly segmented control, and 7 / 5 / 6
 * bars (Plot 140 tall). Tapping a bar makes it the Active one shown in the
 * header; the badge compares it with the average of the other bars.
 */
export function SpendBarChartCard({ transactions, monthKey }: { transactions: Transaction[]; monthKey: string }) {
  const [granularity, setGranularity] = React.useState<Granularity>("daily");
  const [selected, setSelected] = React.useState<number | null>(null);

  const expenses = React.useMemo(() => transactions.filter((t) => t.type === "expense"), [transactions]);
  const { bars, anchorIndex } = React.useMemo(() => buildBars(granularity, expenses, monthKey), [granularity, expenses, monthKey]);

  const active = selected ?? anchorIndex;
  const activeBar = bars[active];
  const others = bars.filter((b, i) => i !== active && !b.future);
  const avg = others.length > 0 ? others.reduce((s, b) => s + b.value, 0) / others.length : 0;
  const deltaPct = avg > 0 ? ((activeBar.value - avg) / avg) * 100 : null;
  const max = Math.max(...bars.map((b) => b.value), 1);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="truncate type-body-s text-wl-fg-2">{activeBar.caption}</p>
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="type-display-m text-wl-fg tabular-nums">{formatINR(activeBar.value)}</p>
          {deltaPct !== null && Math.round(deltaPct) !== 0 && (
            <Badge tone={deltaPct > 0 ? "danger" : "success"} icon={deltaPct > 0 ? TrendUpIcon : TrendDownIcon}>
              {deltaPct > 0 ? "+" : "−"}
              {Math.abs(Math.round(deltaPct))}% vs avg
            </Badge>
          )}
        </div>
      </div>

      <SegmentedControl
        options={[
          { value: "daily", label: "Daily" },
          { value: "weekly", label: "Weekly" },
          { value: "monthly", label: "Monthly" },
        ]}
        value={granularity}
        onChange={(v) => {
          setGranularity(v);
          setSelected(null);
        }}
      />

      <div className="flex items-end justify-between">
        {bars.map((bar, i) => {
          const isActive = i === active;
          const height = bar.value > 0 ? Math.max(8, Math.round((bar.value / max) * PLOT_HEIGHT)) : 4;
          return (
            <button
              key={`${granularity}-${bar.label}`}
              type="button"
              onClick={() => setSelected(i === selected ? null : i)}
              aria-pressed={isActive}
              aria-label={`${bar.caption}: ${formatINR(bar.value)}`}
              className="flex w-9 flex-col items-center gap-2.5 transition-transform active:scale-95"
            >
              <span className="flex h-[140px] w-full flex-col justify-end">
                <span
                  className={cn(
                    "w-full rounded-xl transition-[height,background-color] duration-500",
                    isActive ? "bg-wl-brand shadow-wl-glow" : "bg-wl-surface-3"
                  )}
                  style={{ height }}
                />
              </span>
              <span className={cn("whitespace-nowrap type-label-s", isActive ? "text-wl-fg" : "text-wl-fg-3")}>{bar.label}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

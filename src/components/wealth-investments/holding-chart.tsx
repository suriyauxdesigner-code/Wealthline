"use client";

import * as React from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { SegmentedControl } from "@/components/mobile/ui";
import { formatPercent } from "@/lib/calculations";
import type { InvestmentTransaction } from "@/lib/types";

type Period = "1M" | "6M" | "1Y" | "All";
const PERIOD_DAYS: Record<Period, number | null> = { "1M": 31, "6M": 183, "1Y": 366, All: null };

interface Point {
  t: number;
  value: number;
}

/**
 * Cost basis after each logged buy/sell (average-cost method), ending at
 * today's market value — so the line shows money put in over time and the
 * final step shows where it stands now. No synthetic history: every point
 * is a real ledger entry or the current price.
 */
function buildSeries(transactions: InvestmentTransaction[], currentValue: number): Point[] {
  const sorted = [...transactions].filter((t) => t.type !== "dividend").sort((a, b) => a.date.localeCompare(b.date));
  let units = 0;
  let cost = 0;
  const points: Point[] = [];
  for (const tx of sorted) {
    if (tx.type === "buy") {
      units += tx.quantity;
      cost += tx.quantity * tx.price;
    } else {
      const avg = units > 0 ? cost / units : 0;
      units = Math.max(0, units - tx.quantity);
      cost = Math.max(0, cost - avg * tx.quantity);
    }
    points.push({ t: new Date(tx.date).getTime(), value: cost });
  }
  points.push({ t: Date.now(), value: currentValue });
  return points;
}

/** Figma "Line chart card" for Holding detail — value vs invested. */
export function HoldingChart({
  transactions,
  currentValue,
  returnPct,
}: {
  transactions: InvestmentTransaction[];
  currentValue: number;
  returnPct: number;
}) {
  const [period, setPeriod] = React.useState<Period>("All");
  const all = React.useMemo(() => buildSeries(transactions, currentValue), [transactions, currentValue]);

  const data = React.useMemo(() => {
    const days = PERIOD_DAYS[period];
    if (!days) return all;
    const now = all[all.length - 1].t; // the "today" point buildSeries appended
    const from = now - days * 86_400_000;
    const inRange = all.filter((p) => p.t >= from);
    const before = all.filter((p) => p.t < from).at(-1);
    // Carry the last value from before the window in, so the line starts at the window's left edge.
    return before ? [{ t: from, value: before.value }, ...inRange] : inRange;
  }, [all, period]);

  const lastIndex = data.length - 1;
  const monthFmt = (t: number) => new Date(t).toLocaleDateString("en-IN", { month: "short" });

  return (
    <div className="flex flex-col gap-4 rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5">
      <div className="flex flex-col gap-1">
        <p className="type-body-s text-wl-fg-2">Value vs invested</p>
        <p className="type-display-m text-wl-fg tabular-nums">
          {returnPct >= 0 ? "+" : "−"}
          {formatPercent(Math.abs(returnPct), 1)}
        </p>
      </div>

      <div className="h-[170px] w-full">
        {data.length >= 2 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id="holding-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--wl-color-chart-1)" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="var(--wl-color-chart-1)" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--wl-color-chart-grid)" strokeDasharray="3 4" />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={monthFmt}
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                minTickGap={28}
                tick={{ fill: "var(--wl-color-text-tertiary)", fontSize: 11, fontWeight: 500 }}
              />
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--wl-color-chart-1)"
                strokeWidth={2.5}
                fill="url(#holding-fill)"
                isAnimationActive
                dot={(props: { cx?: number; cy?: number; index?: number }) =>
                  props.index === lastIndex && props.cx != null && props.cy != null ? (
                    <circle
                      key="marker"
                      cx={props.cx}
                      cy={props.cy}
                      r={5}
                      fill="var(--wl-color-bg-surface)"
                      stroke="var(--wl-color-chart-1)"
                      strokeWidth={2.5}
                    />
                  ) : (
                    <g key={`d-${props.index}`} />
                  )
                }
                activeDot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center type-body-s text-wl-fg-3">No activity in this period</div>
        )}
      </div>

      <SegmentedControl
        options={(["1M", "6M", "1Y", "All"] as Period[]).map((p) => ({ value: p, label: p }))}
        value={period}
        onChange={setPeriod}
      />
    </div>
  );
}

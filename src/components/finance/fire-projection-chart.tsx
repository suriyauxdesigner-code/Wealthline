"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatINR } from "@/lib/calculations";
import type { FireProjectionPoint } from "@/lib/calculations";
import { ChartTooltip } from "./chart-tooltip";

// Chart colours follow the Figma "Charts" page: series use chart/1..6, grid
// lines chart/grid — all theme-aware --wl-color-* tokens.
const C_PROJECTED = "var(--wl-color-chart-1)";
const C_TARGET = "var(--wl-color-chart-2)";
const C_GRID = "var(--wl-color-chart-grid)";
const C_SURFACE = "var(--wl-color-bg-surface)";
const C_AXIS = "var(--wl-color-text-tertiary)";

/** Desktop FIRE simulator chart — projected portfolio vs the inflating target. */
export function FireProjectionChart({
  points,
  fireAge,
  height = 320,
}: {
  points: FireProjectionPoint[];
  fireAge: number | null;
  height?: number;
}) {
  const firePoint = fireAge ? points.find((p) => p.age === fireAge) : undefined;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={points} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
        <defs>
          <linearGradient id="fire-projected-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C_PROJECTED} stopOpacity={0.22} />
            <stop offset="100%" stopColor={C_PROJECTED} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={C_GRID} />
        <XAxis
          dataKey="age"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={{ fill: C_AXIS, fontSize: 11 }}
          label={{ value: "Age", position: "insideBottom", offset: -6, fill: C_AXIS, fontSize: 11 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tick={{ fill: C_AXIS, fontSize: 11 }}
          tickFormatter={(v) => formatINR(Number(v), { compact: true })}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: C_GRID, strokeWidth: 1.5 }} />
        <Legend
          verticalAlign="top"
          align="right"
          height={32}
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, color: C_AXIS }}
        />
        <Area
          type="monotone"
          dataKey="projectedValue"
          name="Projected portfolio"
          stroke={C_PROJECTED}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="url(#fire-projected-fill)"
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: C_SURFACE }}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="fireNumber"
          name="FIRE target"
          stroke={C_TARGET}
          strokeWidth={2}
          strokeDasharray="6 5"
          strokeLinecap="round"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: C_SURFACE }}
          isAnimationActive={false}
        />
        {firePoint && (
          <ReferenceDot
            x={firePoint.age}
            y={firePoint.projectedValue}
            r={6}
            fill="var(--wl-color-chart-6)"
            stroke={C_SURFACE}
            strokeWidth={3}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** Points from now up to the freedom age (or the end of the projection). */
function toFreedom(points: FireProjectionPoint[], fireAge: number | null) {
  const end = fireAge ?? points[points.length - 1]?.age;
  const slice = points.filter((p) => p.age <= end);
  return slice.length >= 2 ? slice : points;
}

/**
 * Plan › FIRE card projection: dashed projected path from "Now" (filled dot)
 * to the freedom point (hollow ring), per the Figma FIRE card.
 */
export function FireSparkline({ points, fireAge, height = 90 }: { points: FireProjectionPoint[]; fireAge: number | null; height?: number }) {
  const data = toFreedom(points, fireAge);
  const first = data[0];
  const last = data[data.length - 1];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 6, right: 6, bottom: 6, left: 6 }}>
        <XAxis dataKey="age" type="number" domain={["dataMin", "dataMax"]} hide />
        <YAxis domain={["dataMin", "dataMax"]} hide />
        <Line
          type="monotone"
          dataKey="projectedValue"
          stroke={C_TARGET}
          strokeWidth={2}
          strokeDasharray="5 5"
          strokeLinecap="round"
          dot={false}
          isAnimationActive
          animationDuration={900}
        />
        {first && <ReferenceDot x={first.age} y={first.projectedValue} r={5} fill={C_PROJECTED} stroke="none" />}
        {last && <ReferenceDot x={last.age} y={last.projectedValue} r={4} fill={C_SURFACE} stroke={C_TARGET} strokeWidth={2} />}
      </LineChart>
    </ResponsiveContainer>
  );
}

/**
 * FIRE planner "Your pace vs needed" line-chart card plot: projected
 * portfolio area (chart/1) against the inflating target (chart/2, dashed),
 * marker on the freedom point.
 */
export function FirePaceChart({ points, fireAge, height = 150 }: { points: FireProjectionPoint[]; fireAge: number | null; height?: number }) {
  const data = toFreedom(points, fireAge);
  const last = data[data.length - 1];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 6, bottom: 4, left: 6 }}>
        <defs>
          <linearGradient id="fire-pace-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C_PROJECTED} stopOpacity={0.32} />
            <stop offset="100%" stopColor={C_PROJECTED} stopOpacity={0.04} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={C_GRID} strokeDasharray="4 4" />
        <XAxis dataKey="age" type="number" domain={["dataMin", "dataMax"]} hide />
        <YAxis hide domain={[0, "dataMax"]} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: C_GRID, strokeWidth: 1.5 }} />
        <Area
          type="monotone"
          dataKey="fireNumber"
          name="Needed"
          stroke={C_TARGET}
          strokeWidth={1.5}
          strokeDasharray="5 5"
          fill="none"
          dot={false}
          activeDot={false}
          isAnimationActive
          animationDuration={900}
        />
        <Area
          type="monotone"
          dataKey="projectedValue"
          name="Your pace"
          stroke={C_PROJECTED}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="url(#fire-pace-fill)"
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: C_SURFACE }}
          isAnimationActive
          animationDuration={900}
        />
        {last && <ReferenceDot x={last.age} y={last.projectedValue} r={5} fill={C_SURFACE} stroke={C_PROJECTED} strokeWidth={2.5} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Evenly spaced age labels under a FIRE chart (Figma chart X axis). */
export function fireAxisAges(points: FireProjectionPoint[], fireAge: number | null, count = 6): number[] {
  const data = toFreedom(points, fireAge);
  const start = data[0]?.age ?? 0;
  const end = data[data.length - 1]?.age ?? start;
  if (end <= start) return [start];
  const n = Math.min(count, end - start + 1);
  return Array.from({ length: n }, (_, i) => Math.round(start + ((end - start) * i) / (n - 1)));
}

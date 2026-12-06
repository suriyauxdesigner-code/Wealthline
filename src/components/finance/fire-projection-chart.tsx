"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatINR } from "@/lib/calculations";
import type { FireProjectionPoint } from "@/lib/calculations";
import { ChartTooltip } from "./chart-tooltip";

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
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.7} />
        <XAxis
          dataKey="age"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          label={{ value: "Age", position: "insideBottom", offset: -6, fill: "var(--muted-foreground)", fontSize: 11 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          tickFormatter={(v) => formatINR(Number(v), { compact: true })}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1.5 }} />
        <Legend
          verticalAlign="top"
          align="right"
          height={32}
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }}
        />
        <Area
          type="monotone"
          dataKey="projectedValue"
          name="Projected portfolio"
          stroke="var(--chart-1)"
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="url(#fire-projected-fill)"
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)" }}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="fireNumber"
          name="FIRE target"
          stroke="var(--chart-6)"
          strokeWidth={2}
          strokeDasharray="6 5"
          strokeLinecap="round"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
          isAnimationActive={false}
        />
        {firePoint && (
          <ReferenceDot
            x={firePoint.age}
            y={firePoint.projectedValue}
            r={6}
            fill="var(--positive)"
            stroke="var(--card)"
            strokeWidth={3}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

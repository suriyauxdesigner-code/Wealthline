"use client";

import * as React from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, YAxis } from "recharts";

import type { NetWorthPoint, NetWorthRange } from "@/lib/net-worth-selectors";

/**
 * Plot of the Figma "Line chart card" (18:114): chart-1 line over a soft
 * area fill, dashed chart-grid rules, and a ringed marker on the latest
 * point. X-axis labels are rendered as a caption row under the plot.
 */
export function NetWorthChart({ data, range }: { data: NetWorthPoint[]; range: NetWorthRange }) {
  const gradientId = React.useId().replace(/:/g, "");
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = max === min ? Math.max(1, Math.abs(max) * 0.1) : (max - min) * 0.12;

  const labelCount = 6;
  const labels = Array.from({ length: labelCount }, (_, i) => {
    const point = data[Math.round((i * (data.length - 1)) / (labelCount - 1))];
    if (!point) return "";
    const d = new Date(`${point.date}T00:00:00`);
    return range === "1M"
      ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : range === "All" && data.length > 1 && new Date(`${data[0].date}T00:00:00`).getFullYear() !== d.getFullYear()
        ? d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" })
        : d.toLocaleDateString("en-IN", { month: "short" });
  });

  const last = data.length - 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="h-[150px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 6, bottom: 4, left: 6 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--wl-color-chart-1)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--wl-color-chart-1)" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--wl-color-chart-grid)" strokeDasharray="4 4" />
            <YAxis hide domain={[min - pad, max + pad]} />
            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--wl-color-chart-1)"
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              isAnimationActive
              animationDuration={700}
              dot={(props: { cx?: number; cy?: number; index?: number }) =>
                props.index === last && props.cx !== undefined && props.cy !== undefined ? (
                  <circle
                    key="marker"
                    cx={props.cx}
                    cy={props.cy}
                    r={5}
                    fill="var(--wl-color-bg-surface)"
                    stroke="var(--wl-color-chart-1)"
                    strokeWidth={2}
                  />
                ) : (
                  <g key={`dot-${props.index}`} />
                )
              }
              activeDot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-start justify-between type-caption text-wl-fg-3">
        {labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
    </div>
  );
}

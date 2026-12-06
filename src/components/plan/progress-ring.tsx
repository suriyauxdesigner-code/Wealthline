"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Figma "Goal card" ring / "Progress ring": track + arc starting at 12
 * o'clock (endingAngle = −90° + 360°×pct). The arc animates on change.
 */
export function ProgressRing({
  value,
  size,
  stroke,
  color,
  className,
  children,
}: {
  value: number;
  size: number;
  stroke: number;
  /** CSS colour for the arc, e.g. var(--wl-color-chart-6). */
  color: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-wl-chart-track" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 text-center">{children}</div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react";

import { formatINR } from "@/lib/calculations";
import type { Goal } from "@/lib/types";
import { compactINR, goalColor, goalStats, monthYear } from "./plan-data";
import { ProgressRing } from "./progress-ring";

/** Figma "Goal card" — ring, name, saved of target, monthly · by date. */
export function GoalCard({ goal }: { goal: Goal }) {
  const { progress, monthly } = goalStats(goal);
  return (
    <Link
      href={`/goals/${goal.id}`}
      className="flex items-center gap-4 rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5 text-left transition-transform active:scale-[0.99]"
    >
      <ProgressRing value={progress} size={72} stroke={8} color={goalColor(goal)}>
        <span className="type-label-m text-wl-fg">{Math.round(progress)}%</span>
      </ProgressRing>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate type-label-l text-wl-fg">{goal.name}</p>
        <p className="truncate type-num-s text-wl-fg-2">
          {compactINR(goal.currentAmount)} of {compactINR(goal.targetAmount)}
        </p>
        <p className="truncate type-caption text-wl-fg-3">
          {formatINR(monthly)}/mo · by {monthYear(goal.targetDate)}
        </p>
      </div>
      <CaretRightIcon className="size-5 shrink-0 text-wl-fg-3" weight="bold" />
    </Link>
  );
}

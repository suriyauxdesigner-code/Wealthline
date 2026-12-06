"use client";

import Link from "next/link";
import { FireIcon, LightningIcon } from "@phosphor-icons/react";

import { FireSparkline, fireAxisAges } from "@/components/finance/fire-projection-chart";
import { Badge, ProgressBar } from "@/components/mobile/ui";
import { formatPercent } from "@/lib/calculations";
import { compactINR, useFirePlan } from "./plan-data";

/** Figma "FIRE card" — Plan tab hero, links to the FIRE planner. */
export function FireCard() {
  const { fireProfile, invested, projection, status } = useFirePlan();
  const ages = fireAxisAges(projection.points, projection.fireAge, 3);
  const mid = ages.length === 3 ? ages[1] : undefined;

  return (
    <Link
      href="/fire"
      className="flex flex-col gap-4 overflow-hidden rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5 text-left transition-transform active:scale-[0.99]"
    >
      <div className="flex items-center gap-2">
        <FireIcon className="size-[18px] shrink-0 text-wl-warning" weight="fill" />
        <p className="min-w-0 flex-1 truncate type-body-s text-wl-fg-2">Financial independence</p>
        <Badge tone={status.tone} icon={LightningIcon}>
          {status.label}
        </Badge>
      </div>
      <p className="type-display-m text-wl-fg">
        {projection.fireAge !== null ? `Free at ${projection.fireAge}` : "Raise your monthly investment"}
      </p>
      <p className="type-body-s text-wl-fg-2">
        {projection.yearsRemaining !== null ? `${projection.yearsRemaining} years · ` : ""}target {compactINR(projection.fireNumberToday)} in
        today&apos;s money
      </p>
      <ProgressBar value={projection.currentFirePercent} tone="brand" />
      <div className="flex items-start justify-between gap-2 type-caption">
        <p className="text-wl-fg-2">
          {compactINR(invested)} invested · {formatPercent(projection.currentFirePercent, 1)}
        </p>
        <p className="text-wl-fg-3">{compactINR(projection.fireNumberToday)}</p>
      </div>
      <FireSparkline points={projection.points} fireAge={projection.fireAge} height={90} />
      <div className="flex items-start justify-between type-caption text-wl-fg-3">
        <p>Now · {fireProfile.currentAge}</p>
        {mid !== undefined && <p>{mid}</p>}
        <p>
          {projection.fireAge !== null ? "Free" : "Age"} · {ages[ages.length - 1]}
        </p>
      </div>
    </Link>
  );
}

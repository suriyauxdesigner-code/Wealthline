import { CheckCircleIcon, InfoIcon, WarningCircleIcon, WarningIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";
import type { Insight, InsightSeverity } from "@/lib/types";

const SEVERITY_STYLES: Record<InsightSeverity, { icon: PhosphorIcon; className: string; iconClass: string }> = {
  positive: { icon: CheckCircleIcon, className: "bg-positive/8", iconClass: "text-positive" },
  info: { icon: InfoIcon, className: "bg-brand-soft", iconClass: "text-brand" },
  warning: { icon: WarningIcon, className: "bg-warning/12", iconClass: "text-warning-foreground" },
  action: { icon: WarningCircleIcon, className: "bg-negative/8", iconClass: "text-negative" },
};

export function InsightCard({ insight }: { insight: Insight }) {
  const style = SEVERITY_STYLES[insight.severity];
  const Icon = style.icon;
  return (
    <div className={cn("flex gap-3 rounded-2xl px-4 py-3.5", style.className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-card">
        <Icon className={cn("size-4", style.iconClass)} weight="regular" />
      </span>
      <div className="space-y-0.5">
        <p className="text-sm font-medium leading-snug">{insight.title}</p>
        <p className="text-sm text-muted-foreground leading-snug">{insight.description}</p>
      </div>
    </div>
  );
}

import { AlertTriangle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Insight, InsightSeverity } from "@/lib/types";

const SEVERITY_STYLES: Record<InsightSeverity, { icon: typeof Info; className: string; iconClass: string }> = {
  positive: { icon: CheckCircle2, className: "bg-positive/8", iconClass: "text-positive" },
  info: { icon: Info, className: "bg-brand-soft", iconClass: "text-brand" },
  warning: { icon: TriangleAlert, className: "bg-warning/12", iconClass: "text-warning-foreground" },
  action: { icon: AlertTriangle, className: "bg-negative/8", iconClass: "text-negative" },
};

export function InsightCard({ insight }: { insight: Insight }) {
  const style = SEVERITY_STYLES[insight.severity];
  const Icon = style.icon;
  return (
    <div className={cn("flex gap-3 rounded-2xl px-4 py-3.5", style.className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-card">
        <Icon className={cn("size-4", style.iconClass)} />
      </span>
      <div className="space-y-0.5">
        <p className="text-sm font-medium leading-snug">{insight.title}</p>
        <p className="text-sm text-muted-foreground leading-snug">{insight.description}</p>
      </div>
    </div>
  );
}

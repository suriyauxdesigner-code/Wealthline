import { ArrowDownRightIcon, ArrowUpRightIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/calculations";

export function MetricCard({
  label,
  value,
  hint,
  changePct,
  changeLabel,
  icon: Icon,
  positiveIsGood = true,
  size = "default",
  className,
}: {
  label: string;
  value: string;
  /** Small muted caption under the value — e.g. an INR-converted figure for a foreign-currency amount. */
  hint?: string;
  changePct?: number;
  changeLabel?: string;
  icon?: PhosphorIcon;
  positiveIsGood?: boolean;
  size?: "default" | "lg";
  className?: string;
}) {
  const hasChange = typeof changePct === "number";
  const isGood = hasChange ? (positiveIsGood ? changePct! >= 0 : changePct! < 0) : true;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center gap-2 text-muted-foreground">
        {Icon && (
          <span className="flex size-7 items-center justify-center rounded-full bg-muted">
            <Icon className="size-3.5" />
          </span>
        )}
        <span className="text-[13px] font-medium">{label}</span>
      </div>
      <span
        className={cn(
          "font-semibold tabular-nums tracking-[-0.04em]",
          size === "lg" ? "text-[30px] leading-9" : "text-2xl"
        )}
      >
        {value}
      </span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      {hasChange && (
        <div className={cn("flex items-center gap-1 text-xs font-medium", isGood ? "text-positive" : "text-negative")}>
          {changePct! >= 0 ? <ArrowUpRightIcon className="size-3.5" /> : <ArrowDownRightIcon className="size-3.5" />}
          <span>{formatPercent(changePct!, 1)}</span>
          {changeLabel && <span className="font-normal text-muted-foreground">{changeLabel}</span>}
        </div>
      )}
    </div>
  );
}

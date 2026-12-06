import { formatINR, formatPercent } from "@/lib/calculations";
import { resolveIcon } from "./icon-map";
import type { CategorySpend } from "@/lib/selectors";

export function SpendingBreakdownChart({ data }: { data: CategorySpend[] }) {
  const max = Math.max(...data.map((d) => d.total), 1);

  return (
    <ul className="space-y-4">
      {data.map((d) => {
        const Icon = resolveIcon(d.category.icon);
        return (
          <li key={d.category.id} className="flex items-center gap-3">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted"
              style={{ color: `var(--${d.category.color})` }}
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-baseline gap-2 text-sm">
                <span className="truncate font-medium">{d.category.name}</span>
                <span className="ml-auto font-semibold tabular-nums">{formatINR(d.total, { compact: true })}</span>
                <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                  {formatPercent(d.pctOfTotal, 0)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(d.total / max) * 100}%`,
                    backgroundColor: `var(--${d.category.color})`,
                  }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

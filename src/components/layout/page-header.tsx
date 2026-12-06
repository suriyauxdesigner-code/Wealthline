import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Desktop page header — large title, muted description, actions on the
// right. Pairs with the aurora wash rendered behind the first section.
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div>
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.8px]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A row of headline metrics inside one white card, separated by hairlines. */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "shadow-soft grid grid-cols-2 overflow-hidden rounded-3xl border border-border/60 bg-card sm:grid-cols-4 [&>*]:p-6 [&>*:not(:first-child)]:sm:border-l [&>*]:border-border/60",
        className
      )}
    >
      {children}
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// Shared building blocks for the mobile UI (.wl-mobile). Language, from the
// reference designs: light-gray canvas, white rounded cards that float on
// it, ink-black pill CTAs and active states, a blue gradient hero on Home
// and a soft peach/lavender aurora wash at the top of every other screen.

/** Full-bleed mobile screen with an aurora wash and a title row. */
export function MobilePage({
  title,
  subtitle,
  action,
  backHref,
  children,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  /** Right side of the title row — usually a MobileIconButton. */
  action?: React.ReactNode;
  /** Renders a round back button above the title (detail screens). */
  backHref?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="wl-mobile relative -mx-4 -mt-5 min-h-svh overflow-hidden bg-wl-canvas lg:hidden">
      <div aria-hidden className="wl-aurora pointer-events-none absolute inset-x-0 top-0 h-[300px]" />
      <div className={cn("relative px-5 pt-4 pb-6", className)}>
        {backHref && (
          <MobileIconButton href={backHref} icon={ChevronLeft} label="Back" className="mb-3" />
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[30px] font-semibold leading-9 tracking-[-1.1px] text-wl-ink">{title}</h1>
            {subtitle && <p className="mt-1 text-[14px] font-medium leading-5 text-wl-muted">{subtitle}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
        <div className="mt-5 flex flex-col gap-4">{children}</div>
      </div>
    </div>
  );
}

/** Round 44px icon button — white on canvas, or `dark` for the primary one. */
export function MobileIconButton({
  icon: Icon,
  label,
  onClick,
  href,
  variant = "light",
  className,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "light" | "dark" | "glass";
  className?: string;
}) {
  const cls = cn(
    "flex size-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95",
    variant === "light" && "bg-wl-surface text-wl-ink shadow-soft",
    variant === "dark" && "bg-wl-ink text-white",
    variant === "glass" && "bg-white/15 text-white backdrop-blur",
    className
  );
  const inner = (
    <>
      <Icon className="size-5" strokeWidth={1.9} />
      <span className="sr-only">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function MobileCard({
  className,
  as: Comp = "div",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "button" }) {
  return (
    <Comp
      className={cn("shadow-soft rounded-3xl bg-wl-surface p-5 text-left text-wl-ink", className)}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

export function MobileSectionHeader({
  title,
  actionLabel,
  href,
  onAction,
  className,
}: {
  title: string;
  actionLabel?: string;
  href?: string;
  onAction?: () => void;
  className?: string;
}) {
  const actionCls = "flex items-center gap-1 text-[13px] font-semibold text-wl-muted";
  return (
    <div className={cn("flex items-center justify-between", className)}>
      <h2 className="text-[17px] font-semibold leading-6 tracking-[-0.3px] text-wl-ink">{title}</h2>
      {actionLabel &&
        (href ? (
          <Link href={href} className={actionCls}>
            {actionLabel}
            <ArrowRight className="size-3.5" />
          </Link>
        ) : (
          <button type="button" onClick={onAction} className={actionCls}>
            {actionLabel}
          </button>
        ))}
    </div>
  );
}

/**
 * Pill chips. `chips` = loose row of pills (filters); `segmented` = pills in
 * a gray track (mutually-exclusive view switch).
 */
export function MobileChips<T extends string>({
  options,
  value,
  onChange,
  variant = "chips",
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  variant?: "chips" | "segmented";
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "no-scrollbar flex gap-1.5 overflow-x-auto",
        variant === "segmented" && "rounded-full bg-wl-chip p-1",
        className
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-[13px] font-semibold transition-colors",
              variant === "segmented" && "flex-1",
              active
                ? "bg-wl-ink text-white"
                : variant === "segmented"
                  ? "text-wl-muted"
                  : "bg-wl-surface text-wl-muted shadow-soft"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Ink-black pill CTA, full width. */
export function MobilePrimaryButton({
  children,
  className,
  arrow,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { arrow?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-14 w-full items-center justify-center gap-2 rounded-full bg-wl-ink px-6 text-[15px] font-semibold text-white transition-transform active:scale-[0.98] disabled:bg-wl-disabled disabled:text-wl-muted",
        className
      )}
      {...props}
    >
      {children}
      {arrow && <ArrowRight className="size-4" />}
    </button>
  );
}

export function MobileProgress({ value, tone = "brand", className }: { value: number; tone?: "brand" | "ink" | "error" | "positive"; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-wl-chip", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "brand" && "bg-wl-brand",
          tone === "ink" && "bg-wl-ink",
          tone === "error" && "bg-wl-error",
          tone === "positive" && "bg-wl-positive"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Round tinted icon bubble used at the start of list rows. */
export function MobileIconBubble({ icon: Icon, className, children }: { icon?: LucideIcon; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-full bg-wl-chip text-wl-ink", className)}>
      {Icon ? <Icon className="size-5" strokeWidth={1.8} /> : children}
    </div>
  );
}

/** Big headline number with a label above and optional caption below. */
export function MobileStat({ label, value, caption, className }: { label: string; value: React.ReactNode; caption?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <p className="text-[13px] font-medium text-wl-muted">{label}</p>
      <p className="text-[40px] font-semibold leading-[46px] tracking-[-1.6px] text-wl-ink tabular-nums">{value}</p>
      {caption && <p className="text-[13px] font-medium text-wl-muted">{caption}</p>}
    </div>
  );
}

export function MobileEmpty({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <MobileCard className="flex flex-col items-center gap-3 py-10 text-center">
      <MobileIconBubble icon={Icon} className="size-14 bg-wl-brand-soft text-wl-brand" />
      <div>
        <p className="text-[16px] font-semibold text-wl-ink">{title}</p>
        {description && <p className="mt-1 text-[14px] font-medium leading-5 text-wl-muted">{description}</p>}
      </div>
      {action && <div className="mt-2 w-full">{action}</div>}
    </MobileCard>
  );
}

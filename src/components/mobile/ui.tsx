"use client";

import * as React from "react";
import Link from "next/link";
import {
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  type IconWeight,
} from "@phosphor-icons/react";

import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────
// Wealthline mobile design system — one component per Figma component
// (page "Components"). Colors come from the --wl-color-* tokens in
// globals.css, so every primitive follows the light/dark theme. Icons are
// Phosphor (Fill for glyphs, Bold for carets/plus/x/check).
// ─────────────────────────────────────────────────────────────────────────

/** Any icon component (Phosphor). `weight` defaults per call site. */
export type IconComponent = React.ComponentType<{ className?: string; weight?: IconWeight; style?: React.CSSProperties }>;

export type Tone = "violet" | "blue" | "teal" | "amber" | "pink" | "green" | "neutral";

// ── Screen scaffolding ────────────────────────────────────────────────────

/** Ambient violet wash behind tab-root screens (Figma "Screen backdrop"). */
export function ScreenBackdrop({ className }: { className?: string }) {
  return <div aria-hidden className={cn("wl-backdrop pointer-events-none absolute inset-x-0 top-0 h-[440px]", className)} />;
}

/**
 * Full-bleed mobile screen. Cancels the AppShell's mobile padding, paints
 * bg/canvas, optionally the backdrop, and lays children out in the 16px
 * gutter with 12px vertical rhythm. Leaves room for the floating tab bar.
 */
export function MobileScreen({
  children,
  backdrop = false,
  className,
  contentClassName,
  tabBar = true,
}: {
  children: React.ReactNode;
  /** Tab roots (Home, Activity, Wealth, Plan) only. */
  backdrop?: boolean;
  className?: string;
  contentClassName?: string;
  /** Reserve space for the floating tab bar (true on every in-app screen). */
  tabBar?: boolean;
}) {
  return (
    <div className={cn("wl-mobile relative -mx-4 -mt-5 -mb-28 min-h-svh overflow-x-clip bg-wl-canvas lg:hidden", className)}>
      {backdrop && <ScreenBackdrop />}
      <div
        className={cn(
          "relative flex flex-col gap-3 px-4 pt-[max(8px,env(safe-area-inset-top))]",
          tabBar ? "pb-[calc(120px+env(safe-area-inset-bottom))]" : "pb-[calc(32px+env(safe-area-inset-bottom))]",
          contentClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** Profile avatar — initials on brand-subtle with a violet ring. */
export function Avatar({ initials, size = "m", className }: { initials: string; size?: "s" | "m" | "l"; className?: string }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-wl-focus bg-wl-brand-subtle text-wl-fg-brand",
        size === "s" && "size-8 type-label-s",
        size === "m" && "size-10 type-label-m",
        size === "l" && "size-14 type-h3",
        className
      )}
    >
      {initials}
    </div>
  );
}

/** Top bar · Greeting (Home): avatar, eyebrow + name, trailing actions. */
export function TopBarGreeting({
  initials,
  eyebrow,
  title,
  avatarHref,
  actions,
}: {
  initials: string;
  eyebrow: string;
  title: string;
  avatarHref?: string;
  actions?: React.ReactNode;
}) {
  const avatar = <Avatar initials={initials} />;
  return (
    <div className="flex items-center gap-3 py-2">
      {avatarHref ? (
        <Link href={avatarHref} aria-label="Profile and settings" className="transition-transform active:scale-95">
          {avatar}
        </Link>
      ) : (
        avatar
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate type-body-s text-wl-fg-2">{eyebrow}</p>
        <p className="truncate type-h3 text-wl-fg">{title}</p>
      </div>
      {actions}
    </div>
  );
}

/** Top bar · Large (tab roots): big title, eyebrow under it, actions. */
export function TopBarLarge({ title, eyebrow, actions }: { title: string; eyebrow?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="truncate type-display-m text-wl-fg">{title}</h1>
        {eyebrow && <p className="truncate type-body-s text-wl-fg-2">{eyebrow}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </div>
  );
}

/** Top bar · Title (pushed screens): back, centred title, one action. */
export function TopBarTitle({
  title,
  backHref,
  onBack,
  action,
}: {
  title: string;
  backHref?: string;
  onBack?: () => void;
  /** Right slot — usually an IconButton. Space is reserved when empty. */
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-2">
      <IconButton icon={CaretLeftIcon} weight="bold" label="Back" href={backHref} onClick={onBack} />
      <h1 className="min-w-0 flex-1 truncate text-center type-h3 text-wl-fg">{title}</h1>
      {action ?? <span aria-hidden className="size-11 shrink-0" />}
    </div>
  );
}

// ── Buttons ───────────────────────────────────────────────────────────────

const ICON_BUTTON_SIZE = { s: "size-9", m: "size-11", l: "size-14" } as const;
const ICON_BUTTON_GLYPH = { s: "size-[18px]", m: "size-5", l: "size-6" } as const;

/** Circular icon action (Figma "Icon button"). Surface is the top-bar default. */
export function IconButton({
  icon: Icon,
  label,
  onClick,
  href,
  variant = "surface",
  size = "m",
  weight = "fill",
  className,
  iconClassName,
  disabled,
}: {
  icon: IconComponent;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "surface" | "brand" | "inverse" | "ghost";
  size?: "s" | "m" | "l";
  weight?: IconWeight;
  className?: string;
  iconClassName?: string;
  disabled?: boolean;
}) {
  const cls = cn(
    "flex shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-40",
    ICON_BUTTON_SIZE[size],
    variant === "surface" && "border border-wl-line-subtle bg-wl-surface-2 text-wl-fg",
    variant === "brand" && "bg-wl-brand text-wl-on-brand shadow-wl-glow",
    variant === "inverse" && "bg-wl-inverse text-wl-fg-inverse",
    variant === "ghost" && "text-wl-fg",
    className
  );
  const inner = (
    <>
      <Icon className={cn(ICON_BUTTON_GLYPH[size], iconClassName)} weight={weight} />
      <span className="sr-only">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cls} aria-label={label}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-label={label} disabled={disabled}>
      {inner}
    </button>
  );
}

const BUTTON_SIZE = {
  l: "h-[52px] px-6 type-label-l",
  m: "h-11 px-5 type-label-m",
  s: "h-9 px-4 type-label-s",
} as const;
const BUTTON_ICON = { l: "size-5", m: "size-[18px]", s: "size-4" } as const;

/**
 * Pill button (Figma "Button"). Primary = brand violet + glow (one per
 * screen), Secondary = inverse surface, Tertiary = raised surface, Ghost =
 * text only. `danger` is the destructive confirm (delete dialogs).
 */
export function Button({
  variant = "primary",
  size = "l",
  leadingIcon: Leading,
  trailingIcon: Trailing,
  iconWeight = "bold",
  fullWidth,
  href,
  className,
  children,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "tertiary" | "ghost" | "danger";
  size?: "l" | "m" | "s";
  leadingIcon?: IconComponent;
  trailingIcon?: IconComponent;
  iconWeight?: IconWeight;
  fullWidth?: boolean;
  href?: string;
}) {
  const cls = cn(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full transition-[transform,opacity] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
    BUTTON_SIZE[size],
    variant === "primary" && "bg-wl-brand text-wl-on-brand shadow-wl-glow disabled:shadow-none",
    variant === "secondary" && "bg-wl-inverse text-wl-fg-inverse",
    variant === "tertiary" && "border border-wl-line bg-wl-surface-2 text-wl-fg",
    variant === "ghost" && "text-wl-fg",
    variant === "danger" && "bg-wl-danger text-white",
    fullWidth && "w-full",
    className
  );
  const inner = (
    <>
      {Leading && <Leading className={BUTTON_ICON[size]} weight={iconWeight} />}
      {children}
      {Trailing && <Trailing className={BUTTON_ICON[size]} weight={iconWeight} />}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} {...props}>
      {inner}
    </button>
  );
}

/** Home hero shortcut tile (Figma "Quick action"). */
export function QuickAction({
  icon: Icon,
  label,
  onClick,
  href,
  brand,
  weight = "fill",
}: {
  icon: IconComponent;
  label: string;
  onClick?: () => void;
  href?: string;
  brand?: boolean;
  weight?: IconWeight;
}) {
  const content = (
    <>
      <span
        className={cn(
          "flex size-20 items-center justify-center rounded-wl-lg",
          brand ? "bg-wl-brand text-wl-on-brand shadow-wl-glow" : "border border-wl-line-subtle bg-wl-surface-2 text-wl-fg"
        )}
      >
        <Icon className="size-[22px]" weight={weight} />
      </span>
      <span className="type-body-s text-wl-fg-2">{label}</span>
    </>
  );
  const cls = "flex shrink-0 flex-col items-center gap-2 transition-transform active:scale-95";
  return href ? (
    <Link href={href} className={cls}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  );
}

// ── Surfaces & lists ──────────────────────────────────────────────────────

/** Flat card — bg/surface, border/subtle, radius/xl, 20px padding. */
export function Card({
  className,
  as: Comp = "div",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "button" }) {
  return (
    <Comp
      className={cn("rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5 text-left text-wl-fg", className)}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

/** Card that groups List rows / Transaction rows (4px vertical inset). */
export function ListCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex flex-col overflow-hidden rounded-wl-xl border border-wl-line-subtle bg-wl-surface py-1", className)}>{children}</div>;
}

/** Section title row with an optional brand-coloured action. */
export function SectionHeader({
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
  const actionCls = "shrink-0 type-label-m text-wl-fg-brand";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <h2 className="min-w-0 flex-1 truncate type-h3 text-wl-fg">{title}</h2>
      {actionLabel &&
        (href ? (
          <Link href={href} className={actionCls}>
            {actionLabel}
          </Link>
        ) : (
          <button type="button" onClick={onAction} className={actionCls}>
            {actionLabel}
          </button>
        ))}
    </div>
  );
}

const TONE_TINT: Record<Exclude<Tone, "neutral">, string> = {
  violet: "bg-wl-chart-1",
  blue: "bg-wl-chart-2",
  teal: "bg-wl-chart-3",
  amber: "bg-wl-chart-4",
  pink: "bg-wl-chart-5",
  green: "bg-wl-chart-6",
};
const TONE_TEXT: Record<Tone, string> = {
  violet: "text-wl-chart-1",
  blue: "text-wl-chart-2",
  teal: "text-wl-chart-3",
  amber: "text-wl-chart-4",
  pink: "text-wl-chart-5",
  green: "text-wl-chart-6",
  neutral: "text-wl-fg",
};

/**
 * Tinted icon tile (Figma "Category icon"). Tone maps to chart/* so a
 * category keeps one colour in charts and lists. Pass `children` instead of
 * `icon` to render a merchant brand logo inside the tile.
 */
export function CategoryIcon({
  icon: Icon,
  tone = "neutral",
  size = "m",
  className,
  children,
}: {
  icon?: IconComponent;
  tone?: Tone;
  size?: "m" | "s";
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden",
        size === "m" ? "size-11 rounded-wl-md" : "size-9 rounded-wl-sm",
        tone === "neutral" && "bg-wl-surface-3",
        TONE_TEXT[tone],
        className
      )}
    >
      {tone !== "neutral" && <span aria-hidden className={cn("absolute inset-0 opacity-16", TONE_TINT[tone])} />}
      <span className="relative flex items-center justify-center">
        {children ?? (Icon && <Icon className={size === "m" ? "size-5" : "size-[18px]"} weight="fill" />)}
      </span>
    </div>
  );
}

/**
 * Navigation / settings row (Figma "List row"). Trailing = chevron, none,
 * or any custom node (e.g. a Toggle). `value` renders before the trailing.
 */
export function ListRow({
  leading,
  title,
  subtitle,
  value,
  trailing = "chevron",
  href,
  onClick,
  className,
  destructive,
}: {
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  value?: React.ReactNode;
  trailing?: "chevron" | "none" | React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  destructive?: boolean;
}) {
  const content = (
    <>
      {leading}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <p className={cn("truncate type-label-l", destructive ? "text-wl-fg-danger" : "text-wl-fg")}>{title}</p>
        {subtitle && <p className="truncate type-body-s text-wl-fg-2">{subtitle}</p>}
      </div>
      {value !== undefined && <p className="shrink-0 type-num-s text-wl-fg">{value}</p>}
      {trailing === "chevron" ? (
        <CaretRightIcon className="size-5 shrink-0 text-wl-fg-3" weight="bold" />
      ) : trailing === "none" ? null : (
        trailing
      )}
    </>
  );
  const cls = cn("flex w-full items-center gap-3 px-4 py-3 transition-colors active:bg-wl-surface-2", className);
  if (href) {
    return (
      <Link href={href} className={cls}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {content}
      </button>
    );
  }
  return <div className={cls}>{content}</div>;
}

// ── Status & feedback ─────────────────────────────────────────────────────

/** Trend / status pill (Figma "Badge"). */
export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
  className,
}: {
  tone?: "success" | "danger" | "warning" | "brand" | "neutral";
  icon?: IconComponent;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 type-label-s",
        tone === "success" && "bg-wl-success-subtle text-wl-fg-success",
        tone === "danger" && "bg-wl-danger-subtle text-wl-fg-danger",
        tone === "warning" && "bg-wl-warning-subtle text-wl-fg-warning",
        tone === "brand" && "bg-wl-brand-subtle text-wl-fg-brand",
        tone === "neutral" && "bg-wl-surface-3 text-wl-fg-2",
        className
      )}
    >
      {Icon && <Icon className="size-3.5" weight="fill" />}
      {children}
    </span>
  );
}

/** Budget / goal bar (Figma "Progress bar"). Animates width changes. */
export function ProgressBar({
  value,
  tone = "brand",
  className,
}: {
  value: number;
  tone?: "brand" | "success" | "warning" | "danger";
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-wl-chart-track", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "brand" && "bg-wl-violet",
          tone === "success" && "bg-wl-success",
          tone === "warning" && "bg-wl-warning",
          tone === "danger" && "bg-wl-danger"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Budget tone rule from the design: Brand <75%, Warning 75–100%, Danger over. */
export function budgetTone(pct: number): "brand" | "warning" | "danger" {
  if (pct > 100) return "danger";
  if (pct >= 75) return "warning";
  return "brand";
}

/** Settings switch (Figma "Toggle"). */
export function Toggle({
  checked,
  onCheckedChange,
  label,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-200 disabled:opacity-40",
        checked ? "bg-wl-brand" : "bg-wl-surface-3"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-[26px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.2)] transition-transform duration-200",
          checked && "translate-x-5"
        )}
      />
    </button>
  );
}

/** Empty Budget/Goals/Debts/Accounts card (Figma "Empty state"). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  className,
}: {
  icon: IconComponent;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  className?: string;
}) {
  return (
    <Card className={cn("flex flex-col items-center gap-3 px-6 py-8 text-center", className)}>
      <span className="flex size-14 items-center justify-center rounded-full bg-wl-brand-subtle text-wl-fg-brand">
        <Icon className="size-6" weight="fill" />
      </span>
      <p className="type-h3 text-wl-fg">{title}</p>
      {description && <p className="type-body-m text-wl-fg-2">{description}</p>}
      {actionLabel && (
        <Button variant="secondary" size="m" onClick={onAction} href={actionHref}>
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}

// ── Selection controls ────────────────────────────────────────────────────

/** Filter chip (Figma "Chip"). Selected = inverse surface. */
export function Chip({
  selected,
  icon: Icon,
  children,
  onClick,
  className,
}: {
  selected?: boolean;
  icon?: IconComponent;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 type-label-m transition-colors",
        selected ? "bg-wl-inverse text-wl-fg-inverse" : "border border-wl-line-subtle bg-wl-surface-2 text-wl-fg-2",
        className
      )}
    >
      {Icon && <Icon className="size-4" weight="fill" />}
      {children}
    </button>
  );
}

/** Horizontal-scroll row of Chips bound to one value. */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string; icon?: IconComponent }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4", className)}>
      {options.map((o) => (
        <Chip key={o.value} selected={o.value === value} icon={o.icon} onClick={() => onChange(o.value)}>
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

/**
 * Segmented control (Figma "Segmented control"). Options may carry an
 * `href` to act as route tabs (e.g. Activity · Transactions/Budgets/Review).
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string; href?: string }[];
  value: T;
  onChange?: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("flex h-11 w-full items-center gap-1 rounded-full border border-wl-line-subtle bg-wl-surface-2 p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        const cls = cn(
          "flex h-full min-w-0 flex-1 items-center justify-center truncate rounded-full px-4 type-label-m transition-colors duration-200",
          active ? "bg-wl-inverse text-wl-fg-inverse" : "text-wl-fg-2"
        );
        return o.href ? (
          <Link key={o.value} href={o.href} role="tab" aria-selected={active} className={cls}>
            {o.label}
          </Link>
        ) : (
          <button key={o.value} type="button" role="tab" aria-selected={active} onClick={() => onChange?.(o.value)} className={cls}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ── Inputs ────────────────────────────────────────────────────────────────

/** Label + control + helper wrapper (Figma "Input"). */
export function Field({
  label,
  helper,
  error,
  children,
  className,
}: {
  label?: string;
  helper?: React.ReactNode;
  error?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label && <p className="type-label-s text-wl-fg-2">{label}</p>}
      {children}
      {error ? (
        <p className="type-caption text-wl-fg-danger">{error}</p>
      ) : (
        helper && <p className="type-caption text-wl-fg-3">{helper}</p>
      )}
    </div>
  );
}

export const fieldBoxClass =
  "flex h-[52px] w-full items-center gap-2.5 overflow-hidden rounded-wl-md border border-wl-line-subtle bg-wl-surface-2 px-4 type-body-l text-wl-fg transition-colors focus-within:border-[1.5px] focus-within:border-wl-focus";

/** Text input styled as the Figma field. */
export const TextInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; leadingIcon?: IconComponent; trailing?: React.ReactNode }
>(function TextInput({ className, invalid, leadingIcon: Leading, trailing, ...props }, ref) {
  return (
    <div className={cn(fieldBoxClass, invalid && "border-[1.5px] border-wl-danger focus-within:border-wl-danger", className)}>
      {Leading && <Leading className="size-5 shrink-0 text-wl-fg-2" weight="fill" />}
      <input
        ref={ref}
        className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-wl-fg-3"
        aria-invalid={invalid || undefined}
        {...props}
      />
      {trailing}
    </div>
  );
});

/** Select-style field — the Input with its trailing chevron on. */
export function SelectField({
  value,
  placeholder,
  onClick,
  leadingIcon: Leading,
  leading,
  invalid,
  className,
}: {
  value?: React.ReactNode;
  placeholder?: string;
  onClick?: () => void;
  leadingIcon?: IconComponent;
  leading?: React.ReactNode;
  invalid?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(fieldBoxClass, "text-left", invalid && "border-[1.5px] border-wl-danger", className)}
    >
      {leading ?? (Leading && <Leading className="size-5 shrink-0 text-wl-fg" weight="fill" />)}
      <span className={cn("min-w-0 flex-1 truncate", value ? "text-wl-fg" : "text-wl-fg-3")}>{value || placeholder}</span>
      <CaretDownIcon className="size-5 shrink-0 text-wl-fg" weight="bold" />
    </button>
  );
}

/** Rounded search box (Figma "Search field"). */
export const SearchField = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function SearchField(
  { className, ...props },
  ref
) {
  return (
    <div className={cn("flex h-12 w-full items-center gap-2.5 rounded-full border border-wl-line-subtle bg-wl-surface-2 px-4 focus-within:border-wl-focus", className)}>
      <MagnifyingGlassIcon className="size-5 shrink-0 text-wl-fg-3" weight="fill" />
      <input
        ref={ref}
        type="search"
        className="h-full min-w-0 flex-1 bg-transparent type-body-m text-wl-fg outline-none placeholder:text-wl-fg-3"
        {...props}
      />
    </div>
  );
});

/** Large centred amount entry (Figma "Amount input"). */
export function AmountDisplay({ label = "Amount", children, meta, className }: { label?: string; children: React.ReactNode; meta?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-1.5 py-4 text-center", className)}>
      <p className="type-label-s text-wl-fg-2">{label}</p>
      <div className="type-display-xl text-wl-fg tabular-nums">{children}</div>
      {meta && <p className="type-body-s text-wl-fg-3">{meta}</p>}
    </div>
  );
}

// ── Legacy API (pre-redesign names) ───────────────────────────────────────
// Kept so existing call sites keep compiling while screens move to the
// primitives above. They render in the new visual language.

/** @deprecated Use MobileScreen + TopBarLarge / TopBarTitle. */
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
  action?: React.ReactNode;
  backHref?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <MobileScreen backdrop={!backHref} contentClassName={className}>
      {backHref ? (
        <TopBarTitle title={title} backHref={backHref} action={action} />
      ) : (
        <TopBarLarge title={title} eyebrow={subtitle} actions={action} />
      )}
      {backHref && subtitle && <p className="-mt-2 text-center type-body-s text-wl-fg-2">{subtitle}</p>}
      {children}
    </MobileScreen>
  );
}

/** @deprecated Use IconButton. */
export function MobileIconButton({
  icon,
  label,
  onClick,
  href,
  variant = "light",
  className,
}: {
  icon: IconComponent;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "light" | "dark" | "glass";
  className?: string;
}) {
  return (
    <IconButton
      icon={icon}
      label={label}
      onClick={onClick}
      href={href}
      variant={variant === "dark" ? "brand" : "surface"}
      className={className}
    />
  );
}

/** @deprecated Use Card. */
export const MobileCard = Card;

/** @deprecated Use SectionHeader. */
export const MobileSectionHeader = SectionHeader;

/** @deprecated Use ChipGroup / SegmentedControl. */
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
  return variant === "segmented" ? (
    <SegmentedControl options={options} value={value} onChange={onChange} className={className} />
  ) : (
    <ChipGroup options={options} value={value} onChange={onChange} className={className} />
  );
}

/** @deprecated Use Button. */
export function MobilePrimaryButton({
  children,
  className,
  arrow,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { arrow?: boolean }) {
  void arrow;
  return (
    <Button fullWidth className={className} {...props}>
      {children}
    </Button>
  );
}

/** @deprecated Use ProgressBar. */
export function MobileProgress({ value, tone = "brand", className }: { value: number; tone?: "brand" | "ink" | "error" | "positive"; className?: string }) {
  return (
    <ProgressBar
      value={value}
      tone={tone === "error" ? "danger" : tone === "positive" ? "success" : "brand"}
      className={className}
    />
  );
}

/** @deprecated Use CategoryIcon. */
export function MobileIconBubble({ icon, className, children }: { icon?: IconComponent; className?: string; children?: React.ReactNode }) {
  return (
    <CategoryIcon icon={icon} className={className}>
      {children}
    </CategoryIcon>
  );
}

/** Big headline number with a label above and optional caption below. */
export function MobileStat({ label, value, caption, className }: { label: string; value: React.ReactNode; caption?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <p className="type-body-m text-wl-fg-2">{label}</p>
      <p className="type-display-l text-wl-fg tabular-nums">{value}</p>
      {caption && <p className="type-body-s text-wl-fg-2">{caption}</p>}
    </div>
  );
}

/** @deprecated Use EmptyState. */
export function MobileEmpty({ icon, title, description, action }: { icon: IconComponent; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-wl-brand-subtle text-wl-fg-brand">
        {React.createElement(icon, { className: "size-6", weight: "fill" })}
      </span>
      <p className="type-h3 text-wl-fg">{title}</p>
      {description && <p className="type-body-m text-wl-fg-2">{description}</p>}
      {action && <div className="mt-1 w-full">{action}</div>}
    </Card>
  );
}

"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CaretLeftIcon, XIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";

/**
 * Bottom sheet for the Wealth flows. Same shell as MobileBottomSheet
 * (radius-xl top, handle, scrim, tw-animate slide/fade, X-only dismissal)
 * plus the header variant the multi-step Figma sheets use: a back button
 * with a centred title (Add account steps 2–3), and an optional step /
 * context line under the header.
 */
export function WealthSheet({
  open,
  onOpenChange,
  onRequestClose,
  title,
  onBack,
  step,
  stepAlign = "center",
  children,
  footer,
  stacked,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** X button handler — pass a discard-guard check here. */
  onRequestClose?: () => void;
  title: string;
  /** Shows the back caret and centres the title. */
  onBack?: () => void;
  /** e.g. "Step 2 of 3" or "HDFC Savings · Savings". */
  step?: React.ReactNode;
  stepAlign?: "center" | "start";
  children: React.ReactNode;
  footer?: React.ReactNode;
  stacked?: boolean;
  className?: string;
}) {
  const close = onRequestClose ?? (() => onOpenChange(false));
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            "fixed inset-0 bg-wl-scrim data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
            stacked ? "z-[60]" : "z-50"
          )}
        />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
          className={cn(
            "wl-mobile fixed inset-x-0 bottom-0 mx-auto flex max-h-[92svh] max-w-md flex-col gap-3.5 rounded-t-wl-xl bg-wl-surface px-5 pt-2.5 pb-[max(34px,env(safe-area-inset-bottom))] shadow-wl-sheet outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom",
            stacked ? "z-[60]" : "z-50",
            className
          )}
        >
          <div className="flex shrink-0 justify-center">
            <div className="h-[5px] w-10 rounded-[3px] bg-wl-surface-3" />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {onBack && <SheetRoundButton icon={CaretLeftIcon} label="Back" onClick={onBack} />}
            <Dialog.Title className={cn("min-w-0 flex-1 truncate type-h2 text-wl-fg", onBack && "text-center")}>{title}</Dialog.Title>
            <SheetRoundButton icon={XIcon} label="Close" onClick={close} />
          </div>
          {step && (
            <p className={cn("shrink-0 type-caption text-wl-fg-3", stepAlign === "center" ? "text-center" : "text-left")}>{step}</p>
          )}
          <div className="-mx-5 min-h-0 flex-1 overflow-y-auto px-5">{children}</div>
          {footer && <div className="flex shrink-0 flex-col gap-3">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SheetRoundButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof XIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-wl-line-subtle bg-wl-surface-2 text-wl-fg transition-transform active:scale-95"
    >
      <Icon className="size-[18px]" weight="bold" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

/** Label/value line inside a details card (Account detail, Update balance). */
export function DetailLine({ label, value, valueClassName, last }: { label: string; value: React.ReactNode; valueClassName?: string; last?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 py-3", !last && "border-b border-wl-line-subtle")}>
      <p className="shrink-0 type-body-m text-wl-fg-2">{label}</p>
      <p className={cn("min-w-0 truncate text-right type-label-m text-wl-fg", valueClassName)}>{value}</p>
    </div>
  );
}

/** Parse a user-typed rupee amount ("₹1,24,500" / "1245.5") to a number, or NaN. */
export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
}

/** Keep only digits and one decimal point while typing an amount. */
export function sanitizeAmount(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const [whole, ...rest] = cleaned.split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
}

/** Indian-grouped display for an in-progress amount string ("124500" → "1,24,500"). */
export function groupAmount(raw: string): string {
  if (!raw) return "";
  const [whole, frac] = raw.split(".");
  const grouped = whole ? Number(whole).toLocaleString("en-IN") : "0";
  return frac !== undefined ? `${grouped}.${frac}` : grouped;
}

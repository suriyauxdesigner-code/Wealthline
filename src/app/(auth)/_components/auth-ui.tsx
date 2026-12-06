"use client";

import * as React from "react";
import Image from "next/image";
import { EyeIcon, EyeSlashIcon, WarningCircleIcon } from "@phosphor-icons/react";

import { fieldBoxClass } from "@/components/mobile/ui";
import { cn } from "@/lib/utils";

// Shared pieces for the Onboarding flow (Figma "1 · Onboarding": Splash
// 64:10954, Sign in 64:10976, Sign up 64:11046). Everything is built from
// the wl-* tokens so light/dark follow the app theme.

/**
 * The Wealthline brand mark. The Figma frame shows a placeholder glyph in
 * the logo tile; the app keeps its real app icon (public/icons, same art as
 * src/app/icon.png) so the brand stays consistent with the installed PWA.
 */
export function BrandMark({ size = "m", className }: { size?: "m" | "l"; className?: string }) {
  const px = size === "l" ? 80 : 56;
  return (
    <Image
      src="/icons/icon-192.png"
      alt="Wealthline"
      width={px}
      height={px}
      preload
      className={cn("shrink-0", size === "l" ? "size-20 rounded-3xl" : "size-14 rounded-2xl", className)}
    />
  );
}

/** Logo + Display/M title + Body/M subtitle — the top of every auth screen. */
export function AuthHeader({ title, description }: { title: string; description: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3.5">
      <BrandMark />
      <h1 className="type-display-m text-wl-fg">{title}</h1>
      <p className="type-body-m text-wl-fg-2">{description}</p>
    </div>
  );
}

/** Inline error banner in the danger-subtle token. */
export function AuthError({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex w-full items-start gap-2.5 rounded-wl-md bg-wl-danger-subtle px-3.5 py-3 text-wl-fg-danger">
      <WarningCircleIcon className="mt-px size-[18px] shrink-0" weight="fill" />
      <p className="type-body-s">{children}</p>
    </div>
  );
}

/** Labelled field wrapper (Figma "Input": Label/S over the field, Caption helper). */
export function AuthField({
  id,
  label,
  helper,
  error,
  trailingLabel,
  children,
}: {
  id: string;
  label: string;
  helper?: React.ReactNode;
  error?: React.ReactNode;
  trailingLabel?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="type-label-s text-wl-fg-2">
          {label}
        </label>
        {trailingLabel}
      </div>
      {children}
      {error ? (
        <p className="type-caption text-wl-fg-danger">{error}</p>
      ) : (
        helper && <p className="type-caption text-wl-fg-3">{helper}</p>
      )}
    </div>
  );
}

/** Plain text field in the Figma field box. */
export function AuthInput({ invalid, className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <div className={cn(fieldBoxClass, invalid && "border-[1.5px] border-wl-danger focus-within:border-wl-danger", className)}>
      <input
        className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-wl-fg-3"
        aria-invalid={invalid || undefined}
        {...props}
      />
    </div>
  );
}

/** Password field — the leading eye (Figma "Leading icon") toggles visibility. */
export function PasswordInput({
  invalid,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { invalid?: boolean }) {
  const [visible, setVisible] = React.useState(false);
  const Icon = visible ? EyeSlashIcon : EyeIcon;
  return (
    <div className={cn(fieldBoxClass, invalid && "border-[1.5px] border-wl-danger focus-within:border-wl-danger", className)}>
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="-m-1 flex shrink-0 items-center justify-center p-1 text-wl-fg transition-transform active:scale-90"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        <Icon className="size-5" weight="fill" />
      </button>
      <input
        {...props}
        type={visible ? "text" : "password"}
        className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-wl-fg-3"
        aria-invalid={invalid || undefined}
      />
    </div>
  );
}

/** "New to Wealthline? Create an account" footer row. */
export function AuthSwitch({ prompt, children }: { prompt: string; children: React.ReactNode }) {
  return (
    <p className="flex w-full flex-wrap items-baseline justify-center gap-1">
      <span className="type-body-s text-wl-fg-3">{prompt}</span>
      {children}
    </p>
  );
}

export const authLinkClass = "type-label-m text-wl-fg-brand hover:underline";

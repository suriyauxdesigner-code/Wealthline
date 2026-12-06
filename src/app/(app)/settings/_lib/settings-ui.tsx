"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { MobileScreen, TopBarTitle } from "@/components/mobile/ui";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

// Shared scaffolding for the Settings flow (Figma "10 · Settings").

/** Initials from a display name / email ("Suriya P" → "SP"). */
export function initialsOf(name: string) {
  return (
    name
      .split(/[\s@.]+/)
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}

/** Signs out of Supabase and returns to /login (same as the desktop user menu). */
export function useSignOut() {
  const router = useRouter();
  return React.useCallback(
    async (scope: "local" | "global" = "local") => {
      const supabase = createClient();
      await supabase.auth.signOut({ scope });
      router.push("/login");
      router.refresh();
    },
    [router]
  );
}

/** Figma "Overline" section label (THEME, APP LOCK, …). */
export function Overline({ children }: { children: React.ReactNode }) {
  return <p className="w-full type-overline text-wl-fg-3">{children}</p>;
}

/**
 * A pushed settings screen: mobile = MobileScreen + TopBarTitle (back →
 * /settings); desktop = the same token-based content in a narrow column
 * under the regular PageHeader, so the route is never blank on desktop.
 */
export function SettingsSubpage({
  title,
  description,
  backHref = "/settings",
  children,
}: {
  title: string;
  description: string;
  backHref?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <MobileScreen>
        <TopBarTitle title={title} backHref={backHref} />
        {children}
      </MobileScreen>
      <div className="hidden max-w-xl space-y-6 lg:block">
        <PageHeader title={title} description={description} />
        <div className={cn("wl-mobile flex flex-col gap-3")}>{children}</div>
      </div>
    </>
  );
}

// ── Device-local preferences ──────────────────────────────────────────────
// Reminder / quiet-hours choices have no server table yet, so they live in
// localStorage (clearly labelled "saved on this device" in the UI).

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("wl-pref:")) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(`wl-pref:${key}`);
  } catch {
    return null;
  }
}

export function useLocalPref<T extends string | boolean>(key: string, fallback: T): [T, (v: T) => void] {
  const raw = React.useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null
  );
  const value = (raw === null ? fallback : typeof fallback === "boolean" ? raw === "1" : raw) as T;
  const set = React.useCallback(
    (v: T) => {
      try {
        window.localStorage.setItem(`wl-pref:${key}`, typeof v === "boolean" ? (v ? "1" : "0") : v);
      } catch {
        /* storage unavailable — ignore */
      }
      listeners.forEach((l) => l());
    },
    [key]
  );
  return [value, set];
}

/** Labelled field (Figma "Input") with a per-instance id, safe to render twice (mobile + desktop). */
export function SettingsField({
  label,
  helper,
  className,
  children,
}: {
  label: string;
  helper?: React.ReactNode;
  className?: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = React.useId();
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="type-label-s text-wl-fg-2">
        {label}
      </label>
      {children(id)}
      {helper && <p className="type-caption text-wl-fg-3">{helper}</p>}
    </div>
  );
}

/** Single-select row with a radio (Figma "Selection row" 44:650). */
export function SelectionRow({
  title,
  subtitle,
  selected,
  onSelect,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-wl-surface-2"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate type-label-l text-wl-fg">{title}</span>
        {subtitle && <span className="truncate type-body-s text-wl-fg-2">{subtitle}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          selected ? "border-wl-brand" : "border-wl-line-strong"
        )}
      >
        <span className={cn("size-2.5 rounded-full bg-wl-brand transition-transform duration-200", selected ? "scale-100" : "scale-0")} />
      </span>
    </button>
  );
}

"use client";

import * as React from "react";
import { CaretDownIcon, ClockIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";
import { Field, fieldBoxClass } from "./ui";

/** "HH:MM" (24h) for a Date, in local time. */
export function toTimeValue(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatTime(value: string): string {
  const [h, m] = value.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

// Figma "Input" in its select form with a clock icon. Tapping opens the
// phone's native time wheel (a transparent <input type="time"> covers the
// field). Value/onChange are "HH:MM" strings.
export function MobileTimeField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <Field label={label} className={className}>
      <div className={cn(fieldBoxClass, "relative active:scale-[0.99]")}>
        <ClockIcon className="size-5 shrink-0 text-wl-fg" weight="fill" />
        <span className="min-w-0 flex-1 truncate text-wl-fg">{value ? formatTime(value) : "Pick a time"}</span>
        <CaretDownIcon className="size-5 shrink-0 text-wl-fg" weight="bold" />
        <input
          type="time"
          aria-label={label}
          value={value}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker?.();
            } catch {
              // Some browsers only allow showPicker from certain gestures; the native tap still works.
            }
          }}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
    </Field>
  );
}

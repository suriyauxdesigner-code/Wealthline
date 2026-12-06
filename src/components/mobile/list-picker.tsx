"use client";

import * as React from "react";
import { CheckIcon } from "@phosphor-icons/react";

import { ListCard } from "./ui";
import { cn } from "@/lib/utils";

export interface ListPickerOption {
  id: string;
  label: string;
  /** Shown muted under the label — e.g. an account's balance. */
  subtitle?: string;
  icon?: React.ReactNode;
  /** Right-aligned figure (e.g. a balance). */
  value?: string;
}

// Figma "Selection row" (44:650) list for short in-sheet pickers (holding,
// debt, account type, …) — rows grouped in a card, the selected one
// carrying a brand check.
export function MobileListPicker({
  options,
  selectedId,
  onSelect,
}: {
  options: ListPickerOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <ListCard>
      {options.map((o) => {
        const selected = o.id === selectedId;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onSelect(o.id)}
            aria-pressed={selected}
            className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-wl-surface-2", selected && "bg-wl-surface-2")}
          >
            {o.icon}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate type-label-l text-wl-fg">{o.label}</span>
              {o.subtitle && <span className="truncate type-body-s text-wl-fg-2">{o.subtitle}</span>}
            </span>
            {o.value && <span className="shrink-0 type-num-s text-wl-fg-2">{o.value}</span>}
            <CheckIcon className={cn("size-5 shrink-0 text-wl-fg-brand transition-opacity", selected ? "opacity-100" : "opacity-0")} weight="bold" />
          </button>
        );
      })}
    </ListCard>
  );
}

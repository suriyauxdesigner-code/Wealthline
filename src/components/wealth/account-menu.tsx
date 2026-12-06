"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { DotsThreeIcon, ExportIcon, PencilSimpleIcon, TrashIcon, WalletIcon } from "@phosphor-icons/react";

import { IconButton, type IconComponent } from "@/components/mobile/ui";
import { cn } from "@/lib/utils";

export interface AccountMenuItem {
  label: string;
  icon: IconComponent;
  onSelect: () => void;
  destructive?: boolean;
}

/**
 * Figma "Menu" (44:598) as used by "Account detail · Menu" (45:6782): a
 * popover 8px below the ⋯ button, aligned to its right edge, Elevation/
 * Float, no scrim, tap outside to dismiss. Destructive items sit below a
 * divider.
 */
export function OverflowMenu({ items, label = "More actions" }: { items: AccountMenuItem[]; label?: string }) {
  const [open, setOpen] = React.useState(false);
  const regular = items.filter((i) => !i.destructive);
  const destructive = items.filter((i) => i.destructive);

  const row = (item: AccountMenuItem) => (
    <button
      key={item.label}
      type="button"
      role="menuitem"
      onClick={() => {
        setOpen(false);
        item.onSelect();
      }}
      className="flex h-11 w-full items-center gap-2.5 rounded-wl-sm px-3 text-left transition-colors active:bg-wl-surface-2"
    >
      <item.icon className={cn("size-5 shrink-0", item.destructive ? "text-wl-fg-danger" : "text-wl-fg")} weight="fill" />
      <span className={cn("min-w-0 flex-1 truncate type-body-m", item.destructive ? "text-wl-fg-danger" : "text-wl-fg")}>{item.label}</span>
    </button>
  );

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <span className="shrink-0">
          <IconButton icon={DotsThreeIcon} weight="bold" label={label} />
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          role="menu"
          className="wl-mobile z-50 flex w-58 flex-col gap-0.5 overflow-hidden rounded-wl-lg border border-wl-line bg-wl-surface p-1.5 shadow-wl-float outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          {regular.map(row)}
          {destructive.length > 0 && regular.length > 0 && <div className="h-px w-full shrink-0 bg-wl-line-subtle" />}
          {destructive.map(row)}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export const ACCOUNT_MENU_ICONS = {
  edit: PencilSimpleIcon,
  balance: WalletIcon,
  export: ExportIcon,
  delete: TrashIcon,
} as const;

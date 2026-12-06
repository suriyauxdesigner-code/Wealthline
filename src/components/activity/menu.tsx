"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { CheckIcon } from "@phosphor-icons/react";

import type { IconComponent } from "@/components/mobile/ui";
import { cn } from "@/lib/utils";

/**
 * Figma "Menu" (44:598) — the dropdown a select-style Input opens for short
 * lists. Rendered above bottom sheets (z-70). `trigger` must accept a ref.
 */
export function Menu({
  trigger,
  children,
  open,
  onOpenChange,
  side = "top",
}: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "bottom";
}) {
  return (
    <DropdownMenuPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenuPrimitive.Trigger asChild>{trigger}</DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          side={side}
          sideOffset={8}
          align="start"
          className="wl-mobile z-[70] flex w-[var(--radix-dropdown-menu-trigger-width)] flex-col gap-0.5 overflow-hidden rounded-wl-lg border border-wl-line bg-wl-surface p-1.5 shadow-wl-float outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          {children}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}

/** Figma "Menu item" (44:597): Default / Selected (brand + check) / Destructive. */
export function MenuItem({
  children,
  selected,
  destructive,
  icon: Icon,
  disabled,
  onSelect,
}: {
  children: React.ReactNode;
  selected?: boolean;
  destructive?: boolean;
  icon?: IconComponent;
  disabled?: boolean;
  onSelect?: () => void;
}) {
  return (
    <DropdownMenuPrimitive.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn(
        "flex h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-wl-sm px-3 type-body-m outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-wl-surface-2",
        selected && "bg-wl-surface-2 text-wl-fg-brand",
        destructive ? "text-wl-fg-danger" : !selected && "text-wl-fg"
      )}
    >
      {Icon && <Icon className="size-5 shrink-0 text-wl-fg-2" weight="fill" />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {selected && <CheckIcon className="size-[18px] shrink-0" weight="bold" />}
    </DropdownMenuPrimitive.Item>
  );
}

export function MenuDivider() {
  return <DropdownMenuPrimitive.Separator className="my-0.5 h-px shrink-0 bg-wl-line-subtle" />;
}

"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";

interface MobileBottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called when the visible X button is tapped. Defaults to onOpenChange(false) —
   *  pass this to run a discard-guard check first (see useDiscardGuard). */
  onRequestClose?: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
  /** A picker/confirmation sheet meant to sit on top of an already-open
   *  MobileBottomSheet (two independent, simultaneously-mounted Dialogs). */
  stacked?: boolean;
  /** Sticky footer (the sheet's CTA), rendered below the scroll area. */
  footer?: React.ReactNode;
}

// Shared shell for every mobile entry sheet (Figma "Bottom sheet"): top
// radius 28, drag handle, H2 title + round close, content slot, sticky CTA,
// over a bg/scrim overlay. Slides up / fades in via tw-animate.
//
// Outside taps and Escape never dismiss the sheet — only the X button does
// (callers can intercept that via onRequestClose to show a "Discard
// changes?" prompt first), so input is never lost to a stray tap.
export function MobileBottomSheet({ open, onOpenChange, onRequestClose, title, children, className, stacked, footer }: MobileBottomSheetProps) {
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
            "wl-mobile fixed inset-x-0 bottom-0 mx-auto flex max-h-[92svh] max-w-md flex-col gap-4 rounded-t-wl-xl bg-wl-surface px-5 pt-2.5 pb-[max(34px,env(safe-area-inset-bottom))] shadow-wl-sheet outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom",
            stacked ? "z-[60]" : "z-50",
            className
          )}
        >
          <div className="flex shrink-0 justify-center">
            <div className="h-[5px] w-10 rounded-[3px] bg-wl-surface-3" />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Dialog.Title className="min-w-0 flex-1 truncate type-h2 text-wl-fg">{title}</Dialog.Title>
            <button
              type="button"
              onClick={onRequestClose ?? (() => onOpenChange(false))}
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-wl-line-subtle bg-wl-surface-2 text-wl-fg transition-transform active:scale-95"
            >
              <XIcon className="size-[18px]" weight="bold" />
              <span className="sr-only">Close</span>
            </button>
          </div>
          <div className="-mx-5 min-h-0 flex-1 overflow-y-auto px-5">{children}</div>
          {footer && <div className="shrink-0">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

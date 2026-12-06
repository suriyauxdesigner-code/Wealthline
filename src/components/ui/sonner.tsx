"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { CheckIcon, InfoIcon, WarningCircleIcon, XCircleIcon } from "@phosphor-icons/react";
import { Toaster as Sonner, ToasterProps } from "sonner";

// Below lg the floating tab bar (mobile-nav: 64px tall, 12px / safe-area
// above the bottom edge) owns the bottom of the screen, so toasts dock at
// the bottom, 12px above it, in the 16px gutter (Figma "Home · Saved toast").
const MOBILE_QUERY = "(max-width: 1023.98px)";
const ABOVE_TAB_BAR = "calc(max(12px, env(safe-area-inset-bottom)) + 64px + 12px)";
const MOBILE_OFFSET = { bottom: ABOVE_TAB_BAR, left: "16px", right: "16px" };

function subscribeMobile(callback: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function useIsMobileLayout() {
  return React.useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false
  );
}

// Figma "Toast": inverse pill (white on dark, black on light) for contrast
// in both modes, check glyph, Label/M message, brand-coloured action.
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();
  const isMobileLayout = useIsMobileLayout();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CheckIcon className="size-5 text-wl-success" weight="bold" />,
        info: <InfoIcon className="size-5 text-wl-fg-brand" weight="fill" />,
        warning: <WarningCircleIcon className="size-5 text-wl-warning" weight="fill" />,
        error: <XCircleIcon className="size-5 text-wl-danger" weight="fill" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-full !border-0 !bg-wl-inverse !px-4 !py-4 !text-wl-fg-inverse !shadow-wl-float !gap-2.5 font-[family-name:var(--font-figtree)]",
          title: "!type-label-m",
          description: "!type-body-s !text-wl-fg-3",
          actionButton: "!bg-transparent !type-label-m !text-wl-fg-brand !px-0",
          cancelButton: "!bg-transparent !type-label-m !text-wl-fg-3",
        },
      }}
      style={
        {
          "--normal-bg": "var(--wl-color-bg-inverse)",
          "--normal-text": "var(--wl-color-text-inverse)",
          "--normal-border": "transparent",
        } as React.CSSProperties
      }
      {...props}
      {...(isMobileLayout ? { position: "bottom-center" as const, offset: MOBILE_OFFSET, mobileOffset: MOBILE_OFFSET } : {})}
    />
  );
};

export { Toaster };

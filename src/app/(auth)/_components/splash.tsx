"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Rise } from "cube-motion/react";

import { ScreenBackdrop } from "@/components/mobile/ui";
import { BrandMark } from "./auth-ui";

/**
 * Figma "Splash" (64:10954 dark / 67:14627 light): brand mark, wordmark and
 * tagline on bg/canvas over the Screen backdrop. Shown at the app entry
 * ("/") while the dashboard route loads, then replaced by /overview
 * (proxy.ts has already sent signed-out visitors to /login).
 */
export function Splash({ next = "/overview" }: { next?: string }) {
  const router = useRouter();

  React.useEffect(() => {
    router.prefetch(next);
    const id = window.setTimeout(() => router.replace(next), 600);
    return () => window.clearTimeout(id);
  }, [router, next]);

  return (
    <div className="wl-mobile relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-wl-canvas px-6 pb-20">
      <ScreenBackdrop />
      <Rise as="div" targets="children" className="relative flex w-full max-w-[342px] flex-col items-center gap-3.5 text-center">
        <BrandMark size="l" />
        <h1 className="type-display-m text-wl-fg">Wealthline</h1>
        <p className="type-body-m text-wl-fg-2">Your money, years from now</p>
      </Rise>
      <span className="sr-only" role="status">
        Loading Wealthline…
      </span>
    </div>
  );
}

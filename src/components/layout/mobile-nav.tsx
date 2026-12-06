"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";
import { MobileAddTransactionSheet } from "@/components/mobile/add-transaction-sheet";
import { mobileTabs } from "./nav-items";

// Figma "Tab bar": a floating glass pill (Home · Activity · Wealth · Plan)
// with a detached brand FAB that opens the Add sheet. The active tab
// expands into a labelled brand chip; inactive tabs are icon-only.
export function MobileNav() {
  const pathname = usePathname();
  const [addOpen, setAddOpen] = React.useState(false);

  return (
    <>
      <nav className="wl-mobile pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
        <div className="pointer-events-auto mx-auto flex h-16 max-w-md items-center gap-3">
          <div className="flex h-full min-w-0 flex-1 items-center justify-between rounded-full border border-wl-line bg-wl-surface/88 p-2 backdrop-blur-[24px]">
            {mobileTabs.map((tab) => {
              const active = tab.match.some((p) => pathname === p || pathname.startsWith(`${p}/`));
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-label={tab.title}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-12 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full transition-all duration-300 ease-out active:scale-95",
                    active ? "bg-wl-brand-subtle px-4 text-wl-fg-brand" : "w-12 text-wl-fg-2"
                  )}
                >
                  <Icon className="size-[22px] shrink-0" weight="fill" />
                  {active && <span className="type-label-s animate-in fade-in-0 slide-in-from-left-1 duration-300">{tab.title}</span>}
                </Link>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-wl-brand text-wl-on-brand shadow-wl-glow transition-transform active:scale-95"
          >
            <PlusIcon className="size-6" weight="bold" />
            <span className="sr-only">Add</span>
          </button>
        </div>
      </nav>
      <MobileAddTransactionSheet open={addOpen} onOpenChange={setAddOpen} />
    </>
  );
}

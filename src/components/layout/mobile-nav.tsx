"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { mobileMoreTab, mobilePrimaryNav } from "./nav-items";

// Floating pill tab bar — the active tab expands into a filled chip with
// its label, inactive tabs are icon + small label.
export function MobileNav() {
  const pathname = usePathname();
  const moreActive = !mobilePrimaryNav.some((i) => pathname.startsWith(i.href));
  const tabs = [...mobilePrimaryNav, mobileMoreTab];

  return (
    <nav className="wl-mobile fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
      <div className="shadow-soft mx-auto flex h-[68px] max-w-md items-center gap-1 rounded-full border border-wl-border bg-wl-surface/95 p-2 backdrop-blur">
        {tabs.map((item) => {
          const active = item === mobileMoreTab ? moreActive : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium transition-colors",
                active ? "bg-wl-chip text-wl-ink" : "text-wl-muted"
              )}
            >
              <item.icon className="size-[20px]" strokeWidth={active ? 2.25 : 1.75} />
              {item.title}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

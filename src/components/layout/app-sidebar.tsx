"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FireIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";
import type { NavItem } from "./nav-items";
import { primaryNav, bottomNav } from "./nav-items";
import { UserMenu } from "./user-menu";

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
          : "text-sidebar-foreground/75 hover:bg-muted hover:text-foreground"
      )}
    >
      <item.icon className="size-[18px] shrink-0" weight={active ? "fill" : "regular"} />
      {item.title}
    </Link>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className="sticky top-0 hidden h-svh lg:flex lg:w-64 lg:shrink-0 lg:flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-2.5 px-6">
        <div className="bg-hero flex size-8 items-center justify-center rounded-xl text-white">
          <FireIcon weight="fill" className="size-4" />
        </div>
        <span className="text-base font-semibold tracking-tight text-foreground">Wealthline</span>
      </div>

      <p className="px-6 pt-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Menu</p>
      <nav className="flex-1 space-y-1 px-3">
        {primaryNav.map((item) => (
          <SidebarLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>

      <div className="space-y-1 border-t border-sidebar-border px-3 py-3">
        {bottomNav.map((item) => (
          <SidebarLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
        <UserMenu />
      </div>
    </aside>
  );
}

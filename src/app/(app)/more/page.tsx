"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, LayoutDashboard } from "lucide-react";
import { Reveal } from "cube-motion/react";

import { moreNav, type NavItem } from "@/components/layout/nav-items";
import { MobileCard, MobileIconBubble, MobilePage } from "@/components/mobile/ui";
import { Card } from "@/components/ui/card";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";

// Sections for the grouped list. Anything in moreNav not listed here falls
// into a trailing "Other" group so new nav items never silently disappear.
const SECTIONS: { title: string; hrefs: string[] }[] = [
  { title: "Money", hrefs: ["/accounts", "/investments", "/net-worth", "/debts"] },
  { title: "Planning", hrefs: ["/goals", "/fire", "/reports"] },
  { title: "App", hrefs: ["/settings"] },
];

function groupedNav(): { title: string; items: NavItem[] }[] {
  const used = new Set<string>();
  const groups = SECTIONS.map((section) => {
    const items = section.hrefs
      .map((href) => moreNav.find((item) => item.href === href))
      .filter((item): item is NavItem => !!item);
    items.forEach((item) => used.add(item.href));
    return { title: section.title, items };
  });
  const rest = moreNav.filter((item) => !used.has(item.href));
  if (rest.length > 0) groups.push({ title: "Other", items: rest });
  return groups.filter((g) => g.items.length > 0);
}

// This route only exists for the mobile bottom nav's "More" tab — on
// desktop everything here is already in the sidebar, so a stray direct
// visit gets a short fallback instead of blank space.
export default function MorePage() {
  const authUser = useAuthUser();
  const name = displayName(authUser);
  const email = authUser?.email;
  const groups = groupedNav();

  return (
    <>
      <MobilePage title="More" subtitle="Everything else in Wealthline">
        <Link href="/settings" className="block">
          <MobileCard className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-wl-brand text-[18px] font-semibold text-white">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-semibold leading-6 text-wl-ink">{name}</p>
              <p className="truncate text-[13px] font-medium text-wl-muted">
                {email && email !== name ? email : "Profile & settings"}
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-wl-muted" />
          </MobileCard>
        </Link>

        <Reveal as="div" targets="children" className="flex flex-col gap-4">
          {groups.map((group) => (
            <section key={group.title} className="flex flex-col gap-2">
              <h2 className="px-1 text-[13px] font-semibold text-wl-muted">{group.title}</h2>
              <MobileCard className="px-4 py-1">
                <div className="divide-y divide-wl-border">
                  {group.items.map((item) => (
                    <Link key={item.href} href={item.href} className="flex h-[64px] items-center gap-3">
                      <MobileIconBubble icon={item.icon} />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-wl-ink">{item.title}</span>
                      <ChevronRight className="size-[18px] shrink-0 text-wl-muted" />
                    </Link>
                  ))}
                </div>
              </MobileCard>
            </section>
          ))}
        </Reveal>

        <p className="pt-2 text-center text-[12px] font-medium text-wl-muted">Wealthline · Your money, in perspective.</p>
      </MobilePage>

      <div className="hidden lg:block">
        <Card className="mx-auto mt-10 max-w-md items-center gap-4 px-8 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <LayoutDashboard className="size-5" />
          </div>
          <div>
            <p className="text-base font-semibold">Everything&apos;s in the sidebar</p>
            <p className="mt-1 text-sm text-muted-foreground">On desktop, every section lives in the navigation on the left.</p>
          </div>
          <Link href="/overview" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            Back to Overview <ArrowRight className="size-4" />
          </Link>
        </Card>
      </div>
    </>
  );
}

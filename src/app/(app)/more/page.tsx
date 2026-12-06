"use client";

import Link from "next/link";
import { ArrowRightIcon, SquaresFourIcon } from "@phosphor-icons/react";
import { Reveal } from "cube-motion/react";

import { moreNav, type NavItem } from "@/components/layout/nav-items";
import { Avatar, CategoryIcon, ListCard, ListRow, MobileScreen, SectionHeader, TopBarTitle } from "@/components/mobile/ui";
import { Card } from "@/components/ui/card";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";
import { initialsOf } from "../settings/_lib/settings-ui";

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

// No longer in the tab bar (the new IA is Home · Activity · Wealth · Plan),
// but still reachable by URL — an index of every section, in the Settings
// list language. On desktop everything is already in the sidebar.
export default function MorePage() {
  const authUser = useAuthUser();
  const name = displayName(authUser);
  const email = authUser?.email;
  const groups = groupedNav();

  return (
    <>
      <MobileScreen>
        <TopBarTitle title="More" backHref="/overview" />

        <Link href="/settings" className="block transition-transform active:scale-[0.99]">
          <span className="flex items-center gap-3.5 rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5">
            <Avatar initials={initialsOf(name)} size="l" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate type-h3 text-wl-fg">{name}</span>
              <span className="truncate type-body-s text-wl-fg-2">{email && email !== name ? email : "Profile & settings"}</span>
            </span>
          </span>
        </Link>

        <Reveal as="div" targets="children" className="flex flex-col gap-3">
          {groups.map((group) => (
            <section key={group.title} className="flex flex-col gap-3">
              <SectionHeader title={group.title} />
              <ListCard>
                {group.items.map((item) => (
                  <ListRow key={item.href} leading={<CategoryIcon icon={item.icon} />} title={item.title} href={item.href} />
                ))}
              </ListCard>
            </section>
          ))}
        </Reveal>

        <p className="pt-2 text-center type-caption text-wl-fg-3">Wealthline · Your money, years from now</p>
      </MobileScreen>

      <div className="hidden lg:block">
        <Card className="mx-auto mt-10 max-w-md items-center gap-4 px-8 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <SquaresFourIcon className="size-5" />
          </div>
          <div>
            <p className="text-base font-semibold">Everything&apos;s in the sidebar</p>
            <p className="mt-1 text-sm text-muted-foreground">On desktop, every section lives in the navigation on the left.</p>
          </div>
          <Link href="/overview" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            Back to Overview <ArrowRightIcon className="size-4" />
          </Link>
        </Card>
      </div>
    </>
  );
}

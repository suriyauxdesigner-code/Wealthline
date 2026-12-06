"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon, CaretRightIcon, CheckIcon } from "@phosphor-icons/react";
import { Rise } from "cube-motion/react";

import { EmptyState as DesktopEmptyState } from "@/components/finance/empty-state";
import { useLocalList } from "@/components/home/hooks";
import { deriveNotifications, type AppNotification } from "@/components/home/notifications";
import { PageHeader } from "@/components/layout/page-header";
import {
  CategoryIcon,
  EmptyState,
  IconButton,
  ListCard,
  ListRow,
  MobileScreen,
  SectionHeader,
  TopBarTitle,
} from "@/components/mobile/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calcNetWorthBreakdown } from "@/lib/net-worth-selectors";
import { useAppStore } from "@/lib/store";

const READ_KEY = "wl:notifications-read";
const MAX_READ = 300;

export default function NotificationsPage() {
  const router = useRouter();
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const accounts = useAppStore((s) => s.accounts);
  const budgets = useAppStore((s) => s.budgets);
  const liabilities = useAppStore((s) => s.liabilities);
  const otherAssets = useAppStore((s) => s.otherAssets);
  const fireProfile = useAppStore((s) => s.fireProfile);
  const [read, setRead] = useLocalList(READ_KEY);

  const all = React.useMemo(
    () =>
      deriveNotifications({
        transactions,
        categories,
        accounts,
        budgets,
        liabilities,
        fireProfile,
        portfolioValue: calcNetWorthBreakdown(accounts, liabilities, otherAssets).investments,
      }),
    [transactions, categories, accounts, budgets, liabilities, otherAssets, fireProfile]
  );
  const readSet = React.useMemo(() => new Set(read), [read]);
  const unread = all.filter((n) => !readSet.has(n.id));
  const today = unread.filter((n) => n.group === "today");
  const earlier = unread.filter((n) => n.group === "earlier");

  function markAllRead() {
    setRead([...unread.map((n) => n.id), ...read].slice(0, MAX_READ));
  }

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/overview");
  }

  return (
    <>
      {/* Mobile — Figma "Notifications" (36:597) */}
      <MobileScreen>
        <TopBarTitle
          title="Notifications"
          onBack={goBack}
          action={
            <IconButton icon={CheckIcon} weight="bold" label="Mark all as read" onClick={markAllRead} disabled={unread.length === 0} />
          }
        />
        <Rise as="div" targets="children" className="flex flex-col gap-3">
          {today.length > 0 && <NotificationGroup title="Today" items={today} />}
          {earlier.length > 0 && <NotificationGroup title="Earlier" items={earlier} />}
          {unread.length === 0 && (
            <EmptyState
              icon={BellIcon}
              title="You’re all caught up"
              description="Bills due soon, budgets near their limit and new insights will show up here."
            />
          )}
        </Rise>
      </MobileScreen>

      {/* Desktop */}
      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Notifications"
          description="Bills, budgets and insights from your own data."
          actions={
            <Button variant="outline" onClick={markAllRead} disabled={unread.length === 0}>
              <CheckIcon /> Mark all as read
            </Button>
          }
        />
        {unread.length === 0 ? (
          <Card>
            <CardContent>
              <DesktopEmptyState icon={BellIcon} title="You’re all caught up" description="New alerts will appear here." />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 xl:grid-cols-2">
            {[
              { title: "Today", items: today },
              { title: "Earlier", items: earlier },
            ]
              .filter((g) => g.items.length > 0)
              .map((g) => (
                <Card key={g.title}>
                  <CardHeader>
                    <CardTitle>{g.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    {g.items.map((n) => (
                      <Link key={n.id} href={n.href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-muted">
                        <CategoryIcon icon={n.icon} tone={n.tone} size="s" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{n.title}</p>
                          <p className="truncate text-sm text-muted-foreground">{n.subtitle}</p>
                        </div>
                        <CaretRightIcon className="size-4 shrink-0 text-muted-foreground" />
                      </Link>
                    ))}
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>
    </>
  );
}

function NotificationGroup({ title, items }: { title: string; items: AppNotification[] }) {
  return (
    <>
      <SectionHeader title={title} />
      <ListCard>
        {items.map((n) => (
          <ListRow
            key={n.id}
            href={n.href}
            leading={<CategoryIcon icon={n.icon} tone={n.tone} />}
            title={n.title}
            subtitle={n.subtitle}
          />
        ))}
      </ListCard>
    </>
  );
}

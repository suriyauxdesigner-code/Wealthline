"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BellIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Rise } from "cube-motion/react";
import { toast } from "sonner";

import { MobileAddTransactionSheet } from "@/components/mobile/add-transaction-sheet";
import { MobileTransactionDetailSheet } from "@/components/mobile/transaction-detail-sheet";
import { MobileTransactionRow } from "@/components/finance/mobile-transaction-row";
import { IconButton, ListCard, MobileScreen, SectionHeader, TopBarGreeting } from "@/components/mobile/ui";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";
import { generateInsights } from "@/lib/insights";
import { calcNetWorthBreakdown } from "@/lib/net-worth-selectors";
import { cashFlowForRange, getCurrentMonthKey, resolvePeriod } from "@/lib/selectors";
import { useAppStore } from "@/lib/store";
import type { Transaction } from "@/lib/types";
import {
  BalanceHero,
  EmptyBalance,
  GetStartedCard,
  HomeInsightCard,
  HomeSkeleton,
  LeftThisMonthCard,
  OfflineBanner,
  QuickActions,
  UpcomingSection,
  type QuickActionType,
} from "./home-sections";
import { useHiddenAmounts, useLocalString, useOnlineStatus, writeLocal } from "./hooks";
import { upcomingDues } from "./upcoming";

const LAST_SYNCED_KEY = "wl:last-synced";

export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function nameParts(raw: string): { first: string; initials: string } {
  const name = raw.includes("@") ? raw.split("@")[0] : raw;
  const words = name.split(/[\s._-]+/).filter(Boolean);
  const first = words[0] ? words[0].charAt(0).toUpperCase() + words[0].slice(1) : "there";
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase() || "?";
  return { first, initials };
}

/** Figma "Home" (36:262) and its Empty / Loading / Offline states. */
export function HomeMobile() {
  const router = useRouter();
  const accounts = useAppStore((s) => s.accounts);
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const budgets = useAppStore((s) => s.budgets);
  const liabilities = useAppStore((s) => s.liabilities);
  const otherAssets = useAppStore((s) => s.otherAssets);
  const fireProfile = useAppStore((s) => s.fireProfile);
  const dataLoaded = useAppStore((s) => s.dataLoaded);
  const authUser = useAuthUser();

  const online = useOnlineStatus();
  const [hidden, toggleHidden] = useHiddenAmounts();
  const lastSyncedRaw = useLocalString(LAST_SYNCED_KEY);
  const [retrying, setRetrying] = React.useState(false);
  const [sheetType, setSheetType] = React.useState<QuickActionType | null>(null);
  const [selected, setSelected] = React.useState<Transaction | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  // Remember when data was last fetched while online, for the offline banner.
  React.useEffect(() => {
    if (online && dataLoaded) writeLocal(LAST_SYNCED_KEY, new Date().toISOString());
  }, [online, dataLoaded, accounts, transactions]);

  // Coming back online: pull fresh data.
  const wasOnline = React.useRef(online);
  React.useEffect(() => {
    if (online && !wasOnline.current) void useAppStore.getState().refresh();
    wasOnline.current = online;
  }, [online]);

  async function retry() {
    if (!navigator.onLine) {
      toast.error("Still offline — check your connection");
      return;
    }
    setRetrying(true);
    try {
      await useAppStore.getState().refresh();
    } finally {
      setRetrying(false);
    }
  }

  function openSheet(type: QuickActionType) {
    if (accounts.length === 0) {
      toast.info("Add an account first");
      router.push("/accounts");
      return;
    }
    setSheetType(type);
  }

  const { first, initials } = nameParts(displayName(authUser));
  const today = new Date();
  const month = resolvePeriod("this-month", today);
  const flow = cashFlowForRange(transactions, month.start, month.end);
  const breakdown = calcNetWorthBreakdown(accounts, liabilities, otherAssets);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysLeft = lastDay - today.getDate();

  // Net worth delta: this month's income − expenses against the start-of-month
  // base. (Investments/transfers move money between assets, so they don't
  // change net worth.) Hidden when there's no positive base to compare to.
  const netFlow = flow.income - flow.expenses;
  const base = breakdown.netWorth - netFlow;
  const deltaPct = base > 0 && netFlow !== 0 ? (netFlow / base) * 100 : null;

  const topInsight = generateInsights({
    transactions,
    categories,
    budgets,
    netWorthHistory: [],
    fireProfile,
    currentPortfolioValue: breakdown.investments,
    currentMonthKey: getCurrentMonthKey(today),
  })[0];
  const dues = upcomingDues(liabilities, transactions, accounts, today).slice(0, 3);
  const recent = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  const isEmpty = accounts.length === 0 || transactions.length === 0;

  return (
    <>
      <MobileScreen backdrop>
        <TopBarGreeting
          initials={initials}
          eyebrow={greeting(today)}
          title={first}
          avatarHref="/settings"
          actions={
            <>
              <IconButton icon={MagnifyingGlassIcon} label="Search" href="/search" />
              <IconButton icon={BellIcon} label="Notifications" href="/notifications" />
            </>
          }
        />

        {!online && <OfflineBanner lastSynced={lastSyncedRaw ? new Date(lastSyncedRaw) : null} onRetry={retry} retrying={retrying} />}

        {!dataLoaded ? (
          <HomeSkeleton />
        ) : isEmpty ? (
          <Rise as="div" targets="children" className="flex flex-col gap-3">
            <EmptyBalance
              netWorth={breakdown.netWorth}
              hidden={hidden}
              caption={accounts.length === 0 ? "Add an account to start tracking" : "Log a transaction to see your month"}
            />
            <QuickActions onAction={openSheet} />
            <GetStartedCard
              hasAccount={accounts.length > 0}
              hasTransaction={transactions.length > 0}
              hasBudget={budgets.length > 0}
              onLogExpense={() => openSheet("expense")}
            />
          </Rise>
        ) : (
          <Rise as="div" targets="children" className="flex flex-col gap-3">
            <BalanceHero
              netWorth={breakdown.netWorth}
              deltaPct={deltaPct}
              moneyIn={flow.income}
              moneyOut={flow.expenses}
              hidden={hidden}
              onToggleHidden={toggleHidden}
            />
            <QuickActions onAction={openSheet} />
            <LeftThisMonthCard
              income={flow.income}
              expenses={flow.expenses}
              investments={flow.investments}
              remaining={flow.remaining}
              daysLeft={daysLeft}
              hidden={hidden}
            />
            {topInsight && <HomeInsightCard insight={topInsight} />}
            <UpcomingSection dues={dues} hidden={hidden} />
            <SectionHeader title="Recent activity" actionLabel="See all" href="/transactions" />
            <ListCard>
              {recent.map((t) => (
                <MobileTransactionRow
                  key={t.id}
                  transaction={t}
                  onClick={() => {
                    setSelected(t);
                    setDetailOpen(true);
                  }}
                />
              ))}
            </ListCard>
          </Rise>
        )}
      </MobileScreen>

      {sheetType && (
        <MobileAddTransactionSheet open={!!sheetType} onOpenChange={(v) => !v && setSheetType(null)} defaultType={sheetType} />
      )}
      <MobileTransactionDetailSheet transaction={selected} open={detailOpen} onOpenChange={setDetailOpen} />
    </>
  );
}

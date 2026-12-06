"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ChevronRight,
  Landmark,
  LineChart,
  PiggyBank,
  Plus,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Rise } from "cube-motion/react";

import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { MobileAddTransactionSheet } from "@/components/mobile/add-transaction-sheet";
import { MobileAddInvestmentSheet } from "@/components/mobile/add-investment-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CashFlowFunnel } from "@/components/finance/cash-flow-funnel";
import { SpendingBreakdownChart } from "@/components/finance/spending-breakdown-chart";
import { TransactionRow } from "@/components/finance/transaction-row";
import { MobileTransactionRow } from "@/components/finance/mobile-transaction-row";
import { InsightCard } from "@/components/finance/insight-card";
import { EmptyState } from "@/components/finance/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import {
  MobileCard,
  MobileChips,
  MobileIconBubble,
  MobileIconButton,
  MobileProgress,
  MobileSectionHeader,
} from "@/components/mobile/ui";
import { DateRangeSelect, type RangeOption } from "@/components/finance/date-range-select";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";
import { useAppStore } from "@/lib/store";
import { calcSavingsRate, formatINR } from "@/lib/calculations";
import { calcNetWorthBreakdown } from "@/lib/net-worth-selectors";
import { cashFlowForRange, getCurrentMonthKey, resolvePeriod, spendByCategoryForRange } from "@/lib/selectors";
import { generateInsights } from "@/lib/insights";
import { cn } from "@/lib/utils";

type MobileQuickActionType = "expense" | "income" | "transfer";
type ActivityFilter = "all" | "expense" | "income";

function HeroAction({ icon: Icon, label, onClick, primary }: { icon: LucideIcon; label: string; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-1 flex-col items-center gap-2 transition-transform active:scale-95">
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-2xl",
          primary ? "bg-wl-ink text-white" : "bg-white text-wl-ink"
        )}
      >
        <Icon className="size-[22px]" strokeWidth={1.9} />
      </span>
      <span className="text-[12px] font-semibold text-white">{label}</span>
    </button>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function OverviewPage() {
  const { transactions, accounts, categories, budgets, liabilities, otherAssets, fireProfile, goals } = useAppStore();
  const authUser = useAuthUser();
  const [mobileSheetType, setMobileSheetType] = React.useState<MobileQuickActionType | null>(null);
  const [mobileInvestOpen, setMobileInvestOpen] = React.useState(false);
  const [activityFilter, setActivityFilter] = React.useState<ActivityFilter>("all");
  const [range, setRange] = React.useState<RangeOption>("this-month");
  const [customRange, setCustomRange] = React.useState(() => {
    const today = new Date();
    return { start: new Date(today.getFullYear(), today.getMonth(), 1), end: today };
  });

  const today = new Date();
  const period = resolvePeriod(range, today, customRange);

  const cashFlow = cashFlowForRange(transactions, period.start, period.end);
  const savingsRate = calcSavingsRate(cashFlow.income, cashFlow.expenses);

  const breakdown = calcNetWorthBreakdown(accounts, liabilities, otherAssets);
  const cashTotal = breakdown.cash + breakdown.bank;
  const investmentsTotal = breakdown.investments;

  const spend = spendByCategoryForRange(transactions, categories, period.start, period.end);
  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  // Home (mobile) always shows "this month", independent of the desktop
  // period selector above.
  const thisMonth = resolvePeriod("this-month", today);
  const thisMonthCashFlow = cashFlowForRange(transactions, thisMonth.start, thisMonth.end);
  const primaryGoal = goals[0];
  const goalPct = primaryGoal && primaryGoal.targetAmount > 0 ? Math.min(100, (primaryGoal.currentAmount / primaryGoal.targetAmount) * 100) : 0;
  const firstName = displayName(authUser).split(" ")[0];

  const insights = generateInsights({
    transactions,
    categories,
    budgets,
    netWorthHistory: [],
    fireProfile,
    currentPortfolioValue: investmentsTotal,
    currentMonthKey: getCurrentMonthKey(today),
  }).slice(0, 3);
  const topInsight = insights[0];
  const filteredRecent = [...transactions]
    .filter((t) => activityFilter === "all" || t.type === activityFilter)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <>
      <div className="wl-mobile -mx-4 -mt-5 min-h-svh bg-wl-canvas lg:hidden">
        <section className="wl-hero px-5 pt-5 pb-14 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/20 text-[15px] font-semibold ring-2 ring-white/30">
                {firstName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-white/75">{greeting()} 👋</p>
                <p className="truncate text-[17px] font-semibold leading-6">{firstName}</p>
              </div>
            </div>
            <MobileIconButton href="/settings" icon={Settings} label="Settings" variant="glass" />
          </div>

          <div className="mt-7">
            <p className="text-[13px] font-medium text-white/75">Remaining this month</p>
            <p className="mt-1 text-[44px] font-semibold leading-[50px] tracking-[-1.8px] tabular-nums">
              {formatINR(thisMonthCashFlow.remaining)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] font-semibold">
              <span className="rounded-full bg-white/15 px-2.5 py-1">↓ {formatINR(thisMonthCashFlow.income)} in</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1">↑ {formatINR(thisMonthCashFlow.expenses)} out</span>
            </div>
          </div>

          {accounts.length > 0 && (
            <div className="mt-6 flex gap-2">
              <HeroAction icon={Plus} label="Expense" primary onClick={() => setMobileSheetType("expense")} />
              <HeroAction icon={ArrowDown} label="Income" onClick={() => setMobileSheetType("income")} />
              <HeroAction icon={ArrowLeftRight} label="Transfer" onClick={() => setMobileSheetType("transfer")} />
              <HeroAction icon={TrendingUp} label="Invest" onClick={() => setMobileInvestOpen(true)} />
            </div>
          )}
        </section>

        <Rise as="div" targets="children" className="relative -mt-8 flex flex-col gap-4 rounded-t-[28px] bg-wl-canvas px-5 pt-5 pb-6">
          {accounts.length === 0 ? (
            <MobileCard>
              <p className="text-[17px] font-semibold">Your story starts here</p>
              <p className="mt-1 text-[14px] font-medium leading-5 text-wl-muted">
                Add an account, then record your first income or expense.
              </p>
              <Link
                href="/accounts"
                className="mt-4 flex h-14 items-center justify-center gap-2 rounded-full bg-wl-ink px-6 text-[15px] font-semibold text-white"
              >
                Add your first account <ArrowRight className="size-4" />
              </Link>
            </MobileCard>
          ) : (
            <>
              {topInsight && (
                <MobileCard>
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-[18px] text-wl-brand" strokeWidth={2} />
                    <p className="text-[15px] font-semibold">Insight for you</p>
                  </div>
                  <div className="mt-3 rounded-2xl bg-wl-chip p-4">
                    <p className="text-[14px] font-semibold leading-5">{topInsight.title}</p>
                    <p className="mt-1 text-[13px] font-medium leading-5 text-wl-muted">{topInsight.description}</p>
                  </div>
                  <Link href="/reports" className="mt-3 flex h-11 items-center justify-center gap-1.5 rounded-full border border-wl-border text-[14px] font-semibold">
                    View reports <ArrowRight className="size-4" />
                  </Link>
                </MobileCard>
              )}

              <Link href="/net-worth" className="block">
                <MobileCard className="flex items-center gap-4">
                  <MobileIconBubble icon={Landmark} className="bg-wl-brand-soft text-wl-brand" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-wl-muted">Net worth</p>
                    <p className="text-[20px] font-semibold tracking-[-0.5px] tabular-nums">{formatINR(breakdown.netWorth)}</p>
                  </div>
                  <ChevronRight className="size-5 text-wl-muted" />
                </MobileCard>
              </Link>

              {primaryGoal && (
                <Link href="/goals" className="block">
                  <MobileCard>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Target className="size-[18px] shrink-0 text-wl-brand" strokeWidth={2} />
                        <p className="truncate text-[15px] font-semibold">{primaryGoal.name}</p>
                      </div>
                      <p className="shrink-0 text-[13px] font-semibold text-wl-muted">{Math.round(goalPct)}%</p>
                    </div>
                    <MobileProgress value={goalPct} className="mt-3" />
                    <p className="mt-2 text-[12px] font-medium text-wl-muted">
                      {formatINR(primaryGoal.currentAmount)} of {formatINR(primaryGoal.targetAmount)}
                    </p>
                  </MobileCard>
                </Link>
              )}

              <div className="flex flex-col gap-3">
                <MobileSectionHeader title="Recent activity" actionLabel="See all" href="/transactions" />
                <MobileChips
                  options={[
                    { value: "all", label: "All" },
                    { value: "expense", label: "Expenses" },
                    { value: "income", label: "Income" },
                  ]}
                  value={activityFilter}
                  onChange={setActivityFilter}
                />
                <MobileCard className="py-1">
                  {filteredRecent.length === 0 ? (
                    <p className="py-6 text-center text-[14px] font-medium text-wl-muted">No activity yet.</p>
                  ) : (
                    <div className="divide-y divide-wl-border">
                      {filteredRecent.map((t) => (
                        <MobileTransactionRow key={t.id} transaction={t} />
                      ))}
                    </div>
                  )}
                </MobileCard>
              </div>
            </>
          )}
        </Rise>
      </div>

      {mobileSheetType && (
        <MobileAddTransactionSheet
          open={!!mobileSheetType}
          onOpenChange={(v) => !v && setMobileSheetType(null)}
          defaultType={mobileSheetType}
        />
      )}

      {mobileInvestOpen && <MobileAddInvestmentSheet open={mobileInvestOpen} onOpenChange={setMobileInvestOpen} />}

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title={
            <>
              {greeting()}, {firstName}
            </>
          }
          description={today.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          actions={<DateRangeSelect value={range} onChange={setRange} customRange={customRange} onCustomRangeChange={setCustomRange} />}
        />

        <section className="bg-hero relative overflow-hidden rounded-3xl p-8 text-white">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid gap-8 xl:grid-cols-[1.2fr_1fr] xl:items-end">
            <div>
              <p className="text-sm font-medium text-white/75">Total net worth</p>
              <p className="mt-1 text-[52px] font-semibold leading-[60px] tracking-[-2px] tabular-nums">{formatINR(breakdown.netWorth)}</p>
              <p className="mt-2 text-sm text-white/75">
                {formatINR(cashFlow.remaining)} left over · {period.label}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <AddTransactionDialog
                  trigger={
                    <Button className="bg-white text-foreground hover:bg-white/90">
                      <Plus /> Expense
                    </Button>
                  }
                />
                <AddTransactionDialog
                  defaultType="income"
                  trigger={
                    <Button className="bg-white text-foreground hover:bg-white/90">
                      <ArrowDown /> Income
                    </Button>
                  }
                />
                <AddTransactionDialog
                  defaultType="transfer"
                  trigger={
                    <Button className="bg-[#111214] text-white hover:bg-[#111214]/85">
                      <ArrowLeftRight /> Transfer
                    </Button>
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Cash", value: formatINR(cashTotal, { compact: true }), icon: Wallet },
                { label: "Investments", value: formatINR(investmentsTotal, { compact: true }), icon: TrendingUp },
                { label: "Savings rate", value: `${savingsRate.toFixed(1)}%`, icon: PiggyBank },
              ].map((m) => (
                <div key={m.label} className="rounded-2xl bg-white/12 p-4 backdrop-blur">
                  <m.icon className="size-4 text-white/80" />
                  <p className="mt-3 text-xs font-medium text-white/75">{m.label}</p>
                  <p className="mt-0.5 text-xl font-semibold tabular-nums">{m.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Cash flow</CardTitle>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{period.label}</span>
            </CardHeader>
            <CardContent>
              <CashFlowFunnel income={cashFlow.income} expenses={cashFlow.expenses} investments={cashFlow.investments} remaining={cashFlow.remaining} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-4 text-brand" /> Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {insights.length > 0 ? (
                insights.map((insight) => <InsightCard key={insight.id} insight={insight} />)
              ) : (
                <EmptyState icon={LineChart} title="Nothing to flag" description="Insights appear as your history builds up." className="py-8" />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Spending breakdown</CardTitle>
              <Link href="/reports" className="text-xs font-semibold text-brand hover:underline">
                View report
              </Link>
            </CardHeader>
            <CardContent>
              {spend.length > 0 ? (
                <SpendingBreakdownChart data={spend} />
              ) : (
                <EmptyState icon={PiggyBank} title="No spending yet" description="Transactions you add this month will show up here." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent transactions</CardTitle>
              <Link href="/transactions" className="text-xs font-semibold text-brand hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-0.5">
              {recentTransactions.length > 0 ? (
                recentTransactions.map((t) => <TransactionRow key={t.id} transaction={t} />)
              ) : (
                <EmptyState icon={ArrowLeftRight} title="No transactions yet" description="Add your first expense or income to get started." />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

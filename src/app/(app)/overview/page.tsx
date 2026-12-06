"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownIcon,
  ArrowsLeftRightIcon,
  ChartLineIcon,
  PiggyBankIcon,
  PlusIcon,
  SparkleIcon,
  TrendUpIcon,
  WalletIcon,
} from "@phosphor-icons/react";

import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CashFlowFunnel } from "@/components/finance/cash-flow-funnel";
import { SpendingBreakdownChart } from "@/components/finance/spending-breakdown-chart";
import { TransactionRow } from "@/components/finance/transaction-row";
import { InsightCard } from "@/components/finance/insight-card";
import { EmptyState } from "@/components/finance/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { HomeMobile, greeting } from "@/components/home/home-mobile";
import { DateRangeSelect, type RangeOption } from "@/components/finance/date-range-select";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";
import { useAppStore } from "@/lib/store";
import { calcSavingsRate, formatINR } from "@/lib/calculations";
import { calcNetWorthBreakdown } from "@/lib/net-worth-selectors";
import { cashFlowForRange, getCurrentMonthKey, resolvePeriod, spendByCategoryForRange } from "@/lib/selectors";
import { generateInsights } from "@/lib/insights";

export default function OverviewPage() {
  const { transactions, accounts, categories, budgets, liabilities, otherAssets, fireProfile } = useAppStore();
  const authUser = useAuthUser();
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
  return (
    <>
      <HomeMobile />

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
                      <PlusIcon /> Expense
                    </Button>
                  }
                />
                <AddTransactionDialog
                  defaultType="income"
                  trigger={
                    <Button className="bg-white text-foreground hover:bg-white/90">
                      <ArrowDownIcon /> Income
                    </Button>
                  }
                />
                <AddTransactionDialog
                  defaultType="transfer"
                  trigger={
                    <Button className="bg-[#111214] text-white hover:bg-[#111214]/85">
                      <ArrowsLeftRightIcon /> Transfer
                    </Button>
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Cash", value: formatINR(cashTotal, { compact: true }), icon: WalletIcon },
                { label: "Investments", value: formatINR(investmentsTotal, { compact: true }), icon: TrendUpIcon },
                { label: "Savings rate", value: `${savingsRate.toFixed(1)}%`, icon: PiggyBankIcon },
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
                <SparkleIcon className="size-4 text-brand" /> Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {insights.length > 0 ? (
                insights.map((insight) => <InsightCard key={insight.id} insight={insight} />)
              ) : (
                <EmptyState icon={ChartLineIcon} title="Nothing to flag" description="Insights appear as your history builds up." className="py-8" />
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
                <EmptyState icon={PiggyBankIcon} title="No spending yet" description="Transactions you add this month will show up here." />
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
                <EmptyState icon={ArrowsLeftRightIcon} title="No transactions yet" description="Add your first expense or income to get started." />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

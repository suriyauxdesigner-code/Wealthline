"use client";

import * as React from "react";
import { ChartLineIcon, DownloadSimpleIcon, SparkleIcon } from "@phosphor-icons/react";
import { Rise } from "cube-motion/react";

import { ActivityHeader } from "@/components/activity/activity-header";
import { useActivityMonth } from "@/components/activity/period-store";
import { SpendBarChartCard } from "@/components/activity/spend-bar-chart-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/finance/empty-state";
import { TrendChart } from "@/components/finance/trend-chart";
import { InsightCard } from "@/components/finance/insight-card";
import { MetricCard } from "@/components/finance/metric-card";
import { categoryTone } from "@/components/finance/icon-map";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import { Button as MobileButton, Card as MobileCardPrimitive, MobileScreen, type Tone } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { calcSavingsRate, formatINR, formatPercent } from "@/lib/calculations";
import { cashFlowForMonth, getCurrentMonthKey, monthLabel, spendByCategory } from "@/lib/selectors";
import { generateInsights } from "@/lib/insights";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Category tone → chart token (Figma "Breakdown row": Dot + Fill use chart/*).
const TONE_FILL: Record<Tone, string> = {
  violet: "bg-wl-chart-1",
  blue: "bg-wl-chart-2",
  teal: "bg-wl-chart-3",
  amber: "bg-wl-chart-4",
  pink: "bg-wl-chart-5",
  green: "bg-wl-chart-6",
  neutral: "bg-wl-fg-3",
};

/** Figma "Stat tile" (20:75) — 2-up KPI grid on Review. */
function StatTile({ label, value, valueClassName }: { label: string; value: string; valueClassName?: string }) {
  return (
    <MobileCardPrimitive className="flex min-w-0 flex-col gap-2.5 rounded-wl-lg p-4">
      <p className="truncate type-body-s text-wl-fg-2">{label}</p>
      <p className={cn("truncate type-num-l tabular-nums", valueClassName ?? "text-wl-fg")}>{value}</p>
    </MobileCardPrimitive>
  );
}

function lastMonthKeys(currentMonthKey: string, count: number): string[] {
  const [y, m] = currentMonthKey.split("-").map(Number);
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

export default function ReportsPage() {
  const { transactions, budgets, categories, fireProfile, accounts } = useAppStore();
  const currentMonth = getCurrentMonthKey();
  const months = lastMonthKeys(currentMonth, 12);
  // Mobile Review follows the Activity period (month picker in the top bar).
  const activityMonth = useActivityMonth();
  const mobileCashFlow = cashFlowForMonth(transactions, activityMonth);
  const mobileSavingsRate = calcSavingsRate(mobileCashFlow.income, mobileCashFlow.expenses);
  const mobileBreakdown = spendByCategory(transactions, categories, activityMonth);
  const mobileBreakdownTotal = mobileBreakdown.reduce((s, c) => s + c.total, 0);
  const mobileBreakdownMax = Math.max(...mobileBreakdown.map((c) => c.total), 1);

  const monthlyRows = months.map((m) => {
    const cf = cashFlowForMonth(transactions, m);
    const savingsRate = calcSavingsRate(cf.income, cf.expenses);
    return { month: m, ...cf, savingsRate };
  });

  const trendData = monthlyRows.map((r) => ({
    month: monthLabel(r.month).split(" ")[0],
    Income: r.income,
    Expenses: r.expenses,
  }));

  const savingsRateData = monthlyRows.map((r) => ({
    month: monthLabel(r.month).split(" ")[0],
    "Savings rate": Number(r.savingsRate.toFixed(1)),
  }));

  const yearIncome = monthlyRows.reduce((s, r) => s + r.income, 0);
  const yearExpenses = monthlyRows.reduce((s, r) => s + r.expenses, 0);
  const yearInvestments = monthlyRows.reduce((s, r) => s + r.investments, 0);
  const yearSavingsRate = calcSavingsRate(yearIncome, yearExpenses);

  const investmentsTotal = accounts
    .filter((a) => a.group === "investment" || a.group === "other")
    .reduce((s, a) => s + a.balance, 0);

  const insights = generateInsights({
    transactions,
    categories,
    budgets,
    netWorthHistory: [],
    fireProfile,
    currentPortfolioValue: investmentsTotal,
    currentMonthKey: currentMonth,
  });

  function exportSummary() {
    const header = ["Month", "Income", "Expenses", "Investments", "Remaining", "Savings Rate %"];
    const lines = monthlyRows.map((r) =>
      [r.month, r.income, r.expenses, r.investments, r.remaining, r.savingsRate.toFixed(1)].join(",")
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "yearly-financial-summary.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported");
  }

  return (
    <>
      <MobileScreen backdrop>
        <ActivityHeader active="review" />

        <Rise as="div" targets="children" className="flex flex-col gap-3">
          <SpendBarChartCard transactions={transactions} monthKey={activityMonth} />

          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Income" value={formatINR(mobileCashFlow.income, { compact: true })} valueClassName="text-wl-fg-success" />
            <StatTile label="Spent" value={formatINR(mobileCashFlow.expenses, { compact: true })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Invested" value={formatINR(mobileCashFlow.investments, { compact: true })} />
            <StatTile label="Savings rate" value={mobileCashFlow.income > 0 ? formatPercent(mobileSavingsRate, 0) : "—"} />
          </div>

          <MobileCardPrimitive className="flex flex-col gap-4 overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <h2 className="type-h3 text-wl-fg">By category</h2>
              <p className="type-body-m text-wl-fg-2 tabular-nums">{formatINR(mobileBreakdownTotal)}</p>
            </div>
            {mobileBreakdown.length === 0 ? (
              <p className="type-body-m text-wl-fg-2">No spending recorded in {monthLabel(activityMonth)}.</p>
            ) : (
              mobileBreakdown.map((row) => {
                const fill = TONE_FILL[categoryTone(row.category)];
                return (
                  <div key={row.category.id} className="flex flex-col gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={cn("size-2.5 shrink-0 rounded-full", fill)} />
                      <p className="min-w-0 flex-1 truncate type-label-m text-wl-fg">{row.category.name}</p>
                      <p className="shrink-0 type-caption text-wl-fg-3 tabular-nums">{formatPercent(row.pctOfTotal, 0)}</p>
                      <p className="shrink-0 type-num-s text-wl-fg tabular-nums">{formatINR(row.total)}</p>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-wl-chart-track">
                      <div
                        className={cn("h-full rounded-full transition-[width] duration-500", fill)}
                        style={{ width: `${(row.total / mobileBreakdownMax) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </MobileCardPrimitive>

          <MobileButton variant="tertiary" fullWidth leadingIcon={DownloadSimpleIcon} onClick={exportSummary}>
            Export yearly summary
          </MobileButton>
        </Rise>
      </MobileScreen>

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Reports"
          description={`Trailing 12 months · ${monthLabel(months[0])} – ${monthLabel(months[months.length - 1])}`}
          actions={
            <Button variant="outline" onClick={exportSummary}>
              <DownloadSimpleIcon /> Export summary
            </Button>
          }
        />

        <StatStrip>
          <MetricCard label="Income · 12 mo" value={formatINR(yearIncome, { compact: true })} size="lg" />
          <MetricCard label="Expenses · 12 mo" value={formatINR(yearExpenses, { compact: true })} size="lg" />
          <MetricCard label="Invested · 12 mo" value={formatINR(yearInvestments, { compact: true })} size="lg" />
          <MetricCard label="Savings rate" value={formatPercent(yearSavingsRate, 1)} size="lg" />
        </StatStrip>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">Income vs. expenses</CardTitle>
              <div className="flex items-center gap-3">
                <LegendDot color="var(--wl-color-chart-6)" label="Income" />
                <LegendDot color="var(--wl-color-chart-5)" label="Expenses" />
              </div>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={trendData}
                xKey="month"
                series={[
                  { key: "Income", label: "Income", color: "var(--wl-color-chart-6)" },
                  { key: "Expenses", label: "Expenses", color: "var(--wl-color-chart-5)" },
                ]}
                height={240}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">Savings rate trend</CardTitle>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">%</span>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={savingsRateData}
                xKey="month"
                series={[{ key: "Savings rate", label: "Savings rate", color: "var(--wl-color-chart-1)", area: true }]}
                height={240}
                compactCurrency={false}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Net worth growth</CardTitle>
            </CardHeader>
            <CardContent>
              <EmptyState
                icon={ChartLineIcon}
                title="History will build up over time"
                description="Check back after using Wealthline for a while to see this trend."
                className="py-14"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Investment performance</CardTitle>
            </CardHeader>
            <CardContent>
              <EmptyState
                icon={ChartLineIcon}
                title="History will build up over time"
                description="Check back after using Wealthline for a while to see this trend."
                className="py-14"
              />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <SparkleIcon className="size-4 text-brand" /> Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            {insights.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {insights.map((i) => (
                  <InsightCard key={i.id} insight={i} />
                ))}
              </div>
            ) : (
              <EmptyState icon={SparkleIcon} title="Nothing to flag" description="Insights appear as your history builds up." className="py-10" />
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <CardHeader className="flex-row items-center justify-between py-5">
            <CardTitle className="text-base font-semibold">Yearly financial summary</CardTitle>
            <Button variant="ghost" size="sm" onClick={exportSummary}>
              <DownloadSimpleIcon /> CSV
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Month</TableHead>
                  <TableHead className="text-right">Income</TableHead>
                  <TableHead className="text-right">Expenses</TableHead>
                  <TableHead className="text-right">Investments</TableHead>
                  <TableHead className="text-right">Remaining</TableHead>
                  <TableHead className="pr-6 text-right">Savings rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthlyRows.map((r) => (
                  <TableRow key={r.month}>
                    <TableCell className="py-3 pl-6 font-medium">{monthLabel(r.month)}</TableCell>
                    <TableCell className="text-right tabular-nums text-positive">{formatINR(r.income, { compact: true })}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(r.expenses, { compact: true })}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(r.investments, { compact: true })}</TableCell>
                    <TableCell className={cn("text-right tabular-nums", r.remaining >= 0 ? "text-positive" : "text-negative")}>
                      {formatINR(r.remaining, { compact: true })}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                        {formatPercent(r.savingsRate, 0)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

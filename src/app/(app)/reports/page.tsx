"use client";

import * as React from "react";
import { Download, LineChart, Sparkles } from "lucide-react";
import { Rise } from "cube-motion/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/finance/empty-state";
import { TrendChart } from "@/components/finance/trend-chart";
import { InsightCard } from "@/components/finance/insight-card";
import { MetricCard } from "@/components/finance/metric-card";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import { MobileCard, MobileChips, MobileIconButton, MobilePage, MobileProgress, MobileStat } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { calcSavingsRate, formatINR, formatPercent } from "@/lib/calculations";
import { cashFlowForMonth, getCurrentMonthKey, monthLabel, previousMonthKeys } from "@/lib/selectors";
import { generateInsights } from "@/lib/insights";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
  const [mobileMonthsAgo, setMobileMonthsAgo] = React.useState(0);
  // previousMonthKeys(m, n) lists the n months before m, nearest first — so
  // "n months ago" is the last entry.
  const mobileMonth = mobileMonthsAgo === 0 ? currentMonth : previousMonthKeys(currentMonth, mobileMonthsAgo)[mobileMonthsAgo - 1];
  const mobileCashFlow = cashFlowForMonth(transactions, mobileMonth);
  const mobileIncomePct = mobileCashFlow.income > 0 ? (mobileCashFlow.remaining / mobileCashFlow.income) * 100 : 0;

  const mobileMonthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: String(i),
    label: i === 0 ? "This month" : i === 1 ? "Last month" : monthLabel(months[11 - i]),
  }));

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

  const mobileBars = [
    { label: "Income", value: mobileCashFlow.income, pct: mobileCashFlow.income > 0 ? 100 : 0, tone: "brand" as const },
    {
      label: "Expenses",
      value: mobileCashFlow.expenses,
      pct: mobileCashFlow.income > 0 ? Math.min(100, (mobileCashFlow.expenses / mobileCashFlow.income) * 100) : 0,
      tone: "error" as const,
    },
    {
      label: "Invested this month",
      value: mobileCashFlow.investments,
      pct: mobileCashFlow.income > 0 ? Math.min(100, (mobileCashFlow.investments / mobileCashFlow.income) * 100) : 0,
      tone: "ink" as const,
    },
  ];

  return (
    <>
      <MobilePage
        title="Reports"
        subtitle="Where your money went, month by month"
        action={<MobileIconButton icon={Download} label="Export yearly summary" onClick={exportSummary} />}
      >
        <MobileChips
          options={mobileMonthOptions}
          value={String(mobileMonthsAgo)}
          onChange={(v) => setMobileMonthsAgo(Number(v))}
          className="-mx-5 px-5"
        />

        <Rise as="div" targets="children" className="flex flex-col gap-4">
          <MobileCard>
            <MobileStat
              label="Income left after expenses"
              value={formatINR(mobileCashFlow.remaining)}
              caption={`${formatPercent(mobileIncomePct, 1)} of ${monthLabel(mobileMonth)} income`}
            />
            <div className="mt-5 flex flex-col gap-4 border-t border-wl-border pt-5">
              {mobileBars.map((b) => (
                <div key={b.label} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="font-medium text-wl-muted">{b.label}</span>
                    <span className="font-semibold tabular-nums text-wl-ink">{formatINR(b.value)}</span>
                  </div>
                  <MobileProgress value={b.pct} tone={b.tone} />
                </div>
              ))}
            </div>
          </MobileCard>

          <MobileCard className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold">Remaining this month</p>
              <p className="mt-0.5 text-[12px] font-medium text-wl-muted">Income − expenses − investment contributions</p>
            </div>
            <p
              className={cn(
                "shrink-0 text-[17px] font-semibold tabular-nums",
                mobileCashFlow.remaining >= 0 ? "text-wl-positive" : "text-wl-error"
              )}
            >
              {formatINR(mobileCashFlow.remaining)}
            </p>
          </MobileCard>

          <p className="px-1 text-center text-[12px] font-medium text-wl-muted">
            Pick a month above to compare recorded months. Full 12-month charts are on desktop.
          </p>
        </Rise>
      </MobilePage>

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Reports"
          description={`Trailing 12 months · ${monthLabel(months[0])} – ${monthLabel(months[months.length - 1])}`}
          actions={
            <Button variant="outline" onClick={exportSummary}>
              <Download /> Export summary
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
                <LegendDot color="var(--chart-1)" label="Income" />
                <LegendDot color="var(--negative)" label="Expenses" />
              </div>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={trendData}
                xKey="month"
                series={[
                  { key: "Income", label: "Income", color: "var(--chart-1)" },
                  { key: "Expenses", label: "Expenses", color: "var(--negative)" },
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
                series={[{ key: "Savings rate", label: "Savings rate", color: "var(--chart-1)", area: true }]}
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
                icon={LineChart}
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
                icon={LineChart}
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
              <Sparkles className="size-4 text-brand" /> Insights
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
              <EmptyState icon={Sparkles} title="Nothing to flag" description="Insights appear as your history builds up." className="py-10" />
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <CardHeader className="flex-row items-center justify-between py-5">
            <CardTitle className="text-base font-semibold">Yearly financial summary</CardTitle>
            <Button variant="ghost" size="sm" onClick={exportSummary}>
              <Download /> CSV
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

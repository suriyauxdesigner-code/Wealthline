"use client";

import * as React from "react";
import { ArrowDownRight, ArrowUpRight, MoreHorizontal, Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddBudgetDialog } from "@/components/add-budget-dialog";
import { MobileAddBudgetSheet } from "@/components/mobile/add-budget-sheet";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MetricCard } from "@/components/finance/metric-card";
import { EmptyState } from "@/components/finance/empty-state";
import { ProgressIndicator, statusFromPct } from "@/components/finance/progress-indicator";
import { EditBudgetPopover } from "@/components/finance/edit-budget-popover";
import { resolveIcon } from "@/components/finance/icon-map";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import {
  MobileCard,
  MobileEmpty,
  MobileIconBubble,
  MobileIconButton,
  MobilePage,
  MobilePrimaryButton,
  MobileProgress,
  MobileSectionHeader,
  MobileStat,
} from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { formatINR, formatPercent } from "@/lib/calculations";
import { budgetLinesForMonth, getCurrentMonthKey, monthLabel, previousMonthKeys, totalSpendForMonth } from "@/lib/selectors";
import type { Budget } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function BudgetPage() {
  const { budgets, transactions, categories, deleteBudget } = useAppStore();
  const currentMonth = getCurrentMonthKey();
  const lines = budgetLinesForMonth(budgets, transactions, categories, currentMonth);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const [mobileEditingBudget, setMobileEditingBudget] = React.useState<Budget | null>(null);

  const totalBudget = lines.reduce((s, l) => s + l.budget.limit, 0);
  const totalSpent = lines.reduce((s, l) => s + l.spent, 0);
  const remaining = totalBudget - totalSpent;
  const adherence = lines.length > 0 ? (lines.filter((l) => l.status !== "over").length / lines.length) * 100 : 100;
  const totalPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const prevMonth = previousMonthKeys(currentMonth, 1)[0];
  const prevSpend = totalSpendForMonth(transactions, prevMonth);
  const spendChangePct = prevSpend > 0 ? ((totalSpent - prevSpend) / prevSpend) * 100 : 0;

  return (
    <>
      <MobilePage
        title="Budget"
        subtitle={monthLabel(currentMonth)}
        action={<MobileIconButton icon={Plus} variant="dark" label="Add budget" onClick={() => setMobileCreateOpen(true)} />}
      >
        {lines.length === 0 ? (
          <MobileEmpty
            icon={Wallet}
            title="No budgets yet"
            description="Set a monthly limit for a category and we'll track your spending against it."
            action={
              <MobilePrimaryButton onClick={() => setMobileCreateOpen(true)}>
                <Plus className="size-4" /> Create a budget
              </MobilePrimaryButton>
            }
          />
        ) : (
          <>
            <MobileCard>
              <MobileStat
                label={remaining >= 0 ? "Left to spend" : "Over budget"}
                value={<span className={cn(remaining < 0 && "text-wl-error")}>{formatINR(Math.abs(remaining))}</span>}
                caption={`${formatINR(totalSpent)} spent of ${formatINR(totalBudget)}`}
              />
              <MobileProgress value={totalPct} tone={remaining < 0 ? "error" : "brand"} className="mt-4" />
              <div className="mt-3 flex items-center justify-between text-[12px] font-semibold text-wl-muted">
                <span>{formatPercent(totalPct, 0)} used</span>
                <span>{formatPercent(adherence, 0)} on track</span>
              </div>
            </MobileCard>

            <div className="flex flex-col gap-3">
              <MobileSectionHeader title="Your categories" />
              <Reveal as="div" targets="children" className="flex flex-col gap-3">
                {lines.map((line) => {
                  const Icon = resolveIcon(line.category.icon);
                  const over = line.remaining < 0;
                  return (
                    <MobileCard
                      as="button"
                      key={line.budget.id}
                      onClick={() => setMobileEditingBudget(line.budget)}
                      aria-label={`Edit ${line.category.name} budget`}
                      className="w-full p-4 transition-transform active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3">
                        <MobileIconBubble icon={Icon} className={cn(over && "bg-wl-error/10 text-wl-error")} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold">{line.category.name}</p>
                          <p className="text-[13px] font-medium text-wl-muted tabular-nums">
                            {formatINR(line.spent)} of {formatINR(line.budget.limit)}
                          </p>
                        </div>
                        <p className={cn("shrink-0 text-[13px] font-semibold tabular-nums", over ? "text-wl-error" : "text-wl-ink")}>
                          {over ? `${formatINR(Math.abs(line.remaining))} over` : `${formatINR(line.remaining)} left`}
                        </p>
                      </div>
                      <MobileProgress value={line.pct} tone={over ? "error" : "brand"} className="mt-3" />
                    </MobileCard>
                  );
                })}
              </Reveal>
            </div>
          </>
        )}
      </MobilePage>

      {mobileCreateOpen && <MobileAddBudgetSheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} />}
      {mobileEditingBudget && (
        <MobileAddBudgetSheet
          open={!!mobileEditingBudget}
          onOpenChange={(v) => !v && setMobileEditingBudget(null)}
          editBudget={mobileEditingBudget}
        />
      )}

      <div className="hidden space-y-6 lg:block">
        <PageHeader title="Budget" description={`${monthLabel(currentMonth)} · monthly category budgets`} actions={<AddBudgetDialog />} />

        <StatStrip>
          <MetricCard label="Total budget" value={formatINR(totalBudget, { compact: true })} size="lg" />
          <MetricCard
            label="Total spent"
            value={formatINR(totalSpent, { compact: true })}
            changePct={spendChangePct}
            changeLabel="vs last month"
            positiveIsGood={false}
            size="lg"
          />
          <MetricCard
            label={remaining >= 0 ? "Remaining" : "Over budget"}
            value={formatINR(Math.abs(remaining), { compact: true })}
            size="lg"
          />
          <MetricCard label="Budget adherence" value={formatPercent(adherence, 0)} size="lg" />
        </StatStrip>

        {lines.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                icon={Wallet}
                title="No budgets yet"
                description="Set a monthly limit for a category to start tracking it here."
                action={<AddBudgetDialog />}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lines.map((line) => {
              const Icon = resolveIcon(line.category.icon);
              const status = statusFromPct(line.pct);
              return (
                <Card key={line.budget.id} className="gap-4 py-5">
                  <CardContent className="space-y-4 px-6">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                          <Icon className="size-[18px]" />
                        </div>
                        <span className="truncate text-[15px] font-semibold">{line.category.name}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <EditBudgetPopover budgetId={line.budget.id} currentLimit={line.budget.limit} />
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground"
                              aria-label={`More actions for ${line.category.name}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => {
                                deleteBudget(line.budget.id);
                                toast.success("Budget removed");
                              }}
                            >
                              <Trash2 /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-semibold tracking-[-0.04em] tabular-nums">
                        {formatINR(line.spent, { compact: true })}
                      </span>
                      <span className="text-sm text-muted-foreground">of {formatINR(line.budget.limit, { compact: true })}</span>
                    </div>

                    <ProgressIndicator value={line.pct} status={status} />

                    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                      <span className="flex items-center gap-1">
                        {line.remaining >= 0 ? (
                          <>
                            <ArrowDownRight className="size-3.5 text-positive" /> {formatINR(line.remaining, { compact: true })}{" "}
                            remaining
                          </>
                        ) : (
                          <>
                            <ArrowUpRight className="size-3.5 text-negative" /> {formatINR(Math.abs(line.remaining), { compact: true })}{" "}
                            over
                          </>
                        )}
                      </span>
                      <span className="tabular-nums">{formatPercent(line.pct, 0)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

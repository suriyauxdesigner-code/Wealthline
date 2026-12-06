"use client";

import * as React from "react";
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  CalendarBlankIcon,
  DotsThreeIcon,
  PlusIcon,
  TrashIcon,
  WalletIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddBudgetDialog } from "@/components/add-budget-dialog";
import { ActivityHeader } from "@/components/activity/activity-header";
import { shortMonthName, useActivityMonth } from "@/components/activity/period-store";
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
import { categoryTone, resolveIcon } from "@/components/finance/icon-map";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import {
  Badge as MobileBadge,
  Button as MobileButton,
  Card as MobileCardPrimitive,
  CategoryIcon,
  EmptyState as MobileEmptyState,
  MobileScreen,
  ProgressBar,
  budgetTone,
} from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { formatINR, formatPercent } from "@/lib/calculations";
import {
  budgetLinesForMonth,
  daysElapsedInMonth,
  getCurrentMonthKey,
  monthLabel,
  previousMonthKeys,
  totalSpendForMonth,
} from "@/lib/selectors";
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

  const prevMonth = previousMonthKeys(currentMonth, 1)[0];
  const prevSpend = totalSpendForMonth(transactions, prevMonth);
  const spendChangePct = prevSpend > 0 ? ((totalSpent - prevSpend) / prevSpend) * 100 : 0;

  // Mobile follows the Activity period (month picker in the top bar).
  const activityMonth = useActivityMonth();
  const mobileLines = budgetLinesForMonth(budgets, transactions, categories, activityMonth);
  const mobileTotalBudget = mobileLines.reduce((s, l) => s + l.budget.limit, 0);
  const mobileTotalSpent = mobileLines.reduce((s, l) => s + l.spent, 0);
  const mobileRemaining = mobileTotalBudget - mobileTotalSpent;
  const mobileTotalPct = mobileTotalBudget > 0 ? (mobileTotalSpent / mobileTotalBudget) * 100 : 0;
  const [ay, am] = activityMonth.split("-").map(Number);
  const daysInActivityMonth = new Date(ay, am, 0).getDate();
  const daysLeft = daysInActivityMonth - daysElapsedInMonth(activityMonth, new Date());
  const daysLeftLabel =
    activityMonth !== currentMonth ? "Month closed" : daysLeft === 0 ? "Last day" : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`;

  return (
    <>
      <MobileScreen backdrop>
        <ActivityHeader active="budgets" />

        {mobileLines.length === 0 ? (
          <MobileEmptyState
            icon={WalletIcon}
            title="No budgets yet"
            description="Set a monthly limit for a category and we'll track your spending against it."
            actionLabel="Add budget"
            onAction={() => setMobileCreateOpen(true)}
          />
        ) : (
          <Reveal as="div" targets="children" className="flex flex-col gap-3">
            <MobileCardPrimitive className="flex flex-col gap-3 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate type-body-m text-wl-fg-2">Budgeted spending · {shortMonthName(activityMonth)}</p>
                <MobileBadge icon={CalendarBlankIcon}>{daysLeftLabel}</MobileBadge>
              </div>
              <p className="type-num-l text-wl-fg tabular-nums">{formatINR(mobileTotalSpent)}</p>
              <ProgressBar value={mobileTotalPct} tone={budgetTone(mobileTotalPct)} />
              <p className="type-caption text-wl-fg-3 tabular-nums">
                of {formatINR(mobileTotalBudget)} ·{" "}
                {mobileRemaining >= 0
                  ? `${formatINR(mobileRemaining)} left to spend`
                  : `${formatINR(Math.abs(mobileRemaining))} over budget`}
              </p>
            </MobileCardPrimitive>

            {mobileLines.map((line) => {
              const Icon = resolveIcon(line.category.icon);
              const over = line.remaining < 0;
              return (
                <MobileCardPrimitive
                  as="button"
                  key={line.budget.id}
                  onClick={() => setMobileEditingBudget(line.budget)}
                  aria-label={`Edit ${line.category.name} budget`}
                  className="flex w-full flex-col gap-3 rounded-wl-lg p-4 transition-transform active:scale-[0.99]"
                >
                  <div className="flex w-full items-center gap-3">
                    <CategoryIcon icon={Icon} tone={categoryTone(line.category)} />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="truncate type-label-l text-wl-fg">{line.category.name}</p>
                      <p className="truncate type-body-s text-wl-fg-2 tabular-nums">
                        {formatINR(line.spent)} of {formatINR(line.budget.limit)}
                      </p>
                    </div>
                    <p className={cn("shrink-0 type-label-m tabular-nums", over ? "text-wl-fg-danger" : "text-wl-fg")}>
                      {over ? `${formatINR(Math.abs(line.remaining))} over` : `${formatINR(line.remaining)} left`}
                    </p>
                  </div>
                  <ProgressBar value={line.pct} tone={budgetTone(line.pct)} />
                </MobileCardPrimitive>
              );
            })}

            <MobileButton variant="tertiary" fullWidth leadingIcon={PlusIcon} onClick={() => setMobileCreateOpen(true)}>
              Add budget
            </MobileButton>
          </Reveal>
        )}
      </MobileScreen>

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
                icon={WalletIcon}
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
                              <DotsThreeIcon className="size-4" />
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
                              <TrashIcon /> Delete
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
                            <ArrowDownRightIcon className="size-3.5 text-positive" /> {formatINR(line.remaining, { compact: true })}{" "}
                            remaining
                          </>
                        ) : (
                          <>
                            <ArrowUpRightIcon className="size-3.5 text-negative" /> {formatINR(Math.abs(line.remaining), { compact: true })}{" "}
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

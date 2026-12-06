"use client";

import * as React from "react";
import { DotsThreeIcon, LightningIcon, PencilSimpleIcon, PlusIcon, TargetIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddGoalDialog } from "@/components/add-goal-dialog";
import { MobileAddGoalSheet } from "@/components/mobile/add-goal-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { EmptyState as DesktopEmptyState } from "@/components/finance/empty-state";
import { MetricCard } from "@/components/finance/metric-card";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import {
  CategoryIcon,
  EmptyState,
  IconButton,
  ListCard,
  ListRow,
  MobileScreen,
  SectionHeader,
  TopBarLarge,
} from "@/components/mobile/ui";
import { FireCard } from "@/components/plan/fire-card";
import { GoalCard } from "@/components/plan/goal-card";
import { useCommitments } from "@/components/plan/plan-data";
import { resolveIcon } from "@/components/finance/icon-map";
import { useAppStore } from "@/lib/store";
import { calcGoalProgress, calcRequiredMonthlyContribution, formatINR } from "@/lib/calculations";
import type { Goal } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function GoalsPage() {
  const { goals, deleteGoal } = useAppStore();
  const [editing, setEditing] = React.useState<Goal | null>(null);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const commitments = useCommitments();

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalMonthly = goals.reduce((s, g) => s + g.monthlyContribution, 0);

  const recurringSubtitle =
    commitments.items.length === 0
      ? "EMIs and repeat payments show up here"
      : [
          `${commitments.items.length} ${commitments.items.length === 1 ? "payment" : "payments"}`,
          commitments.investTotal > 0 ? `${formatINR(commitments.investTotal)} to SIPs` : null,
          commitments.investTotal === 0 && commitments.emiTotal > 0 ? `${formatINR(commitments.emiTotal)} to EMIs` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <>
      <MobileScreen backdrop>
        <TopBarLarge
          title="Plan"
          eyebrow="Your money, years from now"
          actions={<IconButton icon={PlusIcon} weight="bold" label="New goal" onClick={() => setMobileCreateOpen(true)} />}
        />

        <Reveal as="div" targets="children" className="flex flex-col gap-3">
          <FireCard />

          <SectionHeader title="Goals" actionLabel="+ New" onAction={() => setMobileCreateOpen(true)} />
          {goals.length === 0 ? (
            <EmptyState
              icon={TargetIcon}
              title="No goals yet"
              description="Save toward a trip, a laptop or an emergency fund — we'll work out the monthly amount."
              actionLabel="Create a goal"
              onAction={() => setMobileCreateOpen(true)}
            />
          ) : (
            goals.map((goal) => <GoalCard key={goal.id} goal={goal} />)
          )}

          <SectionHeader title="Recurring & EMIs" actionLabel="See all" href="/recurring" />
          <ListCard>
            <ListRow
              href="/recurring"
              leading={<CategoryIcon icon={LightningIcon} tone="teal" />}
              title="Committed every month"
              subtitle={recurringSubtitle}
              value={formatINR(commitments.total)}
            />
          </ListCard>
        </Reveal>
      </MobileScreen>

      {mobileCreateOpen && <MobileAddGoalSheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} />}

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Goals"
          description={`${goals.length} active ${goals.length === 1 ? "goal" : "goals"}`}
          actions={<AddGoalDialog />}
        />

        {goals.length > 0 && (
          <StatStrip className="sm:grid-cols-3">
            <MetricCard label="Saved so far" value={formatINR(totalSaved, { compact: true })} size="lg" />
            <MetricCard label="Total target" value={formatINR(totalTarget, { compact: true })} size="lg" />
            <MetricCard label="Monthly contributions" value={formatINR(totalMonthly, { compact: true })} size="lg" />
          </StatStrip>
        )}

      {goals.length === 0 ? (
        <Card>
          <CardContent>
            <DesktopEmptyState icon={TargetIcon} title="No goals yet" description="Create a goal to start tracking progress toward it." action={<AddGoalDialog />} />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => {
            const Icon = resolveIcon(goal.icon);
            const progress = calcGoalProgress(goal.currentAmount, goal.targetAmount);
            const required = calcRequiredMonthlyContribution(goal.currentAmount, goal.targetAmount, goal.targetDate);
            const targetDateLabel = new Date(goal.targetDate).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
            const onPace = goal.monthlyContribution >= required * 0.95;

            return (
              <Card key={goal.id} className="gap-4 py-5">
                <CardContent className="space-y-4 px-6">
                  <div className="flex items-start justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex size-10 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: `color-mix(in oklch, var(--${goal.color}) 15%, transparent)` }}
                      >
                        <Icon className="size-[18px]" weight="regular" style={{ color: `var(--${goal.color})` }} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold leading-tight">{goal.name}</p>
                        <p className="text-xs text-muted-foreground">Target: {targetDateLabel}</p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={`More actions for ${goal.name}`}>
                          <DotsThreeIcon className="size-4" weight="regular" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditing(goal)}>
                          <PencilSimpleIcon weight="regular" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => {
                            deleteGoal(goal.id);
                            toast.success("Goal removed");
                          }}
                        >
                          <TrashIcon weight="regular" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-semibold tracking-[-0.04em] tabular-nums">{formatINR(goal.currentAmount, { compact: true })}</span>
                    <span className="text-sm text-muted-foreground">of {formatINR(goal.targetAmount, { compact: true })}</span>
                  </div>
                  <Progress value={progress} className="h-2" indicatorClassName="bg-brand" />
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>{progress.toFixed(0)}% funded</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-semibold",
                        onPace ? "bg-positive/10 text-positive" : "bg-warning/15 text-warning-foreground"
                      )}
                    >
                      {onPace ? "On pace" : "Behind pace"}
                    </span>
                  </div>
                  <div className="border-t border-border/60 pt-3 text-xs text-muted-foreground">
                    Required monthly contribution:{" "}
                    <span className="font-medium text-foreground">{formatINR(required, { compact: true })}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {editing && (
        <AddGoalDialog
          trigger={null}
          editGoal={editing}
          open={!!editing}
          onOpenChange={(v) => !v && setEditing(null)}
        />
      )}
      </div>
    </>
  );
}

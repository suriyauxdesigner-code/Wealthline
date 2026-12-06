"use client";

import * as React from "react";
import { MoreHorizontal, Pencil, Plus, Target, Trash2 } from "lucide-react";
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
import { EmptyState } from "@/components/finance/empty-state";
import { MetricCard } from "@/components/finance/metric-card";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import {
  MobileCard,
  MobileEmpty,
  MobileIconButton,
  MobilePage,
  MobilePrimaryButton,
  MobileProgress,
  MobileSectionHeader,
  MobileStat,
} from "@/components/mobile/ui";
import { resolveIcon } from "@/components/finance/icon-map";
import { useAppStore } from "@/lib/store";
import { calcGoalProgress, calcRequiredMonthlyContribution, formatINR } from "@/lib/calculations";
import type { Goal } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function GoalsPage() {
  const { goals, deleteGoal } = useAppStore();
  const [editing, setEditing] = React.useState<Goal | null>(null);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const [mobileEditing, setMobileEditing] = React.useState<Goal | null>(null);

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalMonthly = goals.reduce((s, g) => s + g.monthlyContribution, 0);

  return (
    <>
      <MobilePage
        title="Goals"
        subtitle="Make room for what matters."
        action={<MobileIconButton icon={Plus} variant="dark" label="Add goal" onClick={() => setMobileCreateOpen(true)} />}
      >
        {goals.length === 0 ? (
          <MobileEmpty
            icon={Target}
            title="No goals yet"
            description="Save toward a trip, a home or a safety net — we'll show you what to put aside each month."
            action={
              <MobilePrimaryButton onClick={() => setMobileCreateOpen(true)}>
                <Plus className="size-4" /> Create a goal
              </MobilePrimaryButton>
            }
          />
        ) : (
          <>
            <MobileCard>
              <MobileStat
                label="Saved across goals"
                value={formatINR(totalSaved)}
                caption={`of ${formatINR(totalTarget)} · ${goals.length} ${goals.length === 1 ? "goal" : "goals"}`}
              />
              <MobileProgress value={totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0} className="mt-4" />
            </MobileCard>

            <div className="flex flex-col gap-3">
              <MobileSectionHeader title="Your goals" />
              <Reveal as="div" targets="children" className="flex flex-col gap-3">
                {goals.map((goal) => {
                  const Icon = resolveIcon(goal.icon);
                  const progress = calcGoalProgress(goal.currentAmount, goal.targetAmount);
                  const required = calcRequiredMonthlyContribution(goal.currentAmount, goal.targetAmount, goal.targetDate);
                  const targetDateLabel = new Date(goal.targetDate).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
                  return (
                    <MobileCard
                      as="button"
                      key={goal.id}
                      onClick={() => setMobileEditing(goal)}
                      aria-label={`Edit ${goal.name}`}
                      className="w-full p-4 transition-transform active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex size-11 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: `color-mix(in oklch, var(--${goal.color}) 15%, transparent)` }}
                        >
                          <Icon className="size-5" strokeWidth={1.8} style={{ color: `var(--${goal.color})` }} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold">{goal.name}</p>
                          <p className="text-[13px] font-medium text-wl-muted">By {targetDateLabel}</p>
                        </div>
                        <p className="shrink-0 text-[13px] font-semibold text-wl-muted tabular-nums">{progress.toFixed(0)}%</p>
                      </div>
                      <p className="mt-4 text-[26px] font-semibold leading-8 tracking-[-0.9px] tabular-nums">
                        {formatINR(goal.currentAmount)}
                        <span className="ml-1.5 text-[13px] font-medium tracking-normal text-wl-muted">of {formatINR(goal.targetAmount)}</span>
                      </p>
                      <MobileProgress value={progress} className="mt-3" />
                      <p className="mt-3 text-[12px] font-medium text-wl-muted">
                        {goal.monthlyContribution > 0 ? `${formatINR(required)} / month to reach your goal` : "Set a monthly contribution"}
                      </p>
                    </MobileCard>
                  );
                })}
              </Reveal>
            </div>
          </>
        )}
      </MobilePage>

      {mobileCreateOpen && <MobileAddGoalSheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} />}
      {mobileEditing && (
        <MobileAddGoalSheet open={!!mobileEditing} onOpenChange={(v) => !v && setMobileEditing(null)} editGoal={mobileEditing} />
      )}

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
            <EmptyState icon={Target} title="No goals yet" description="Create a goal to start tracking progress toward it." action={<AddGoalDialog />} />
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
                        <Icon className="size-[18px]" style={{ color: `var(--${goal.color})` }} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold leading-tight">{goal.name}</p>
                        <p className="text-xs text-muted-foreground">Target: {targetDateLabel}</p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={`More actions for ${goal.name}`}>
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditing(goal)}>
                          <Pencil /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => {
                            deleteGoal(goal.id);
                            toast.success("Goal removed");
                          }}
                        >
                          <Trash2 /> Delete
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

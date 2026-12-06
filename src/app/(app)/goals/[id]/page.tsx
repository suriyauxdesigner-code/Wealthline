"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, DotsThreeIcon, PencilSimpleIcon, PlusIcon, TargetIcon } from "@phosphor-icons/react";
import { Reveal, Rise } from "cube-motion/react";

import { AddGoalDialog } from "@/components/add-goal-dialog";
import { MobileAddGoalSheet } from "@/components/mobile/add-goal-sheet";
import { Button as DesktopButton } from "@/components/ui/button";
import { Card as DesktopCard, CardContent } from "@/components/ui/card";
import { EmptyState as DesktopEmptyState } from "@/components/finance/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button, Card, EmptyState, IconButton, MobileScreen, TopBarTitle } from "@/components/mobile/ui";
import { AddMoneySheet } from "@/components/plan/add-money-sheet";
import { compactINR, goalColor, goalStats, monthYear } from "@/components/plan/plan-data";
import { ProgressRing } from "@/components/plan/progress-ring";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function GoalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const goal = useAppStore((s) => s.goals.find((g) => g.id === id));
  const dataLoaded = useAppStore((s) => s.dataLoaded);
  const [editOpen, setEditOpen] = React.useState(false);
  const [addOpen, setAddOpen] = React.useState(false);

  if (!goal) {
    return (
      <>
        <MobileScreen>
          <TopBarTitle title="Goal" backHref="/goals" />
          {dataLoaded && (
            <EmptyState
              icon={TargetIcon}
              title="Goal not found"
              description="It may have been deleted."
              actionLabel="Back to Plan"
              actionHref="/goals"
            />
          )}
        </MobileScreen>
        <div className="hidden lg:block">
          {dataLoaded && (
            <DesktopCard>
              <CardContent>
                <DesktopEmptyState
                  icon={TargetIcon}
                  title="Goal not found"
                  description="It may have been deleted."
                  action={
                    <DesktopButton asChild variant="outline">
                      <Link href="/goals">Back to goals</Link>
                    </DesktopButton>
                  }
                />
              </CardContent>
            </DesktopCard>
          )}
        </div>
      </>
    );
  }

  const { progress, monthly, required, status } = goalStats(goal);
  const rows: [string, React.ReactNode, string?][] = [
    ["Saved", formatINR(goal.currentAmount)],
    ["Target", formatINR(goal.targetAmount)],
    ["Monthly", formatINR(monthly)],
    ["Target date", monthYear(goal.targetDate)],
    ["Status", status.label, status.tone === "success" ? "text-wl-fg-success" : "text-wl-fg-warning"],
  ];

  return (
    <>
      <MobileScreen>
        <TopBarTitle
          title={goal.name}
          backHref="/goals"
          action={<IconButton icon={DotsThreeIcon} weight="bold" label="Edit goal" onClick={() => setEditOpen(true)} />}
        />
        <Rise as="div" className="flex flex-col items-center pt-2 pb-3">
          <ProgressRing value={progress} size={200} stroke={20} color={goalColor(goal)}>
            <span className="type-display-m text-wl-fg">{Math.round(progress)}%</span>
            <span className="type-body-s text-wl-fg-2">
              {compactINR(goal.currentAmount)} of {compactINR(goal.targetAmount)}
            </span>
          </ProgressRing>
        </Rise>
        <Card className="flex flex-col">
          <Reveal as="div" targets="children" className="flex flex-col">
            {rows.map(([label, value, tone], i) => (
              <div
                key={label}
                className={cn(
                  "flex items-start justify-between gap-3",
                  i === 0 ? "pb-3" : i === rows.length - 1 ? "pt-3" : "py-3",
                  i < rows.length - 1 && "border-b border-wl-line-subtle"
                )}
              >
                <p className="type-body-m text-wl-fg-2">{label}</p>
                <p className={cn("type-label-m", tone ?? "text-wl-fg")}>{value}</p>
              </div>
            ))}
          </Reveal>
        </Card>
        <Button fullWidth leadingIcon={PlusIcon} onClick={() => setAddOpen(true)}>
          Add money
        </Button>
      </MobileScreen>

      {editOpen && (
        <MobileAddGoalSheet open={editOpen} onOpenChange={setEditOpen} editGoal={goal} onDeleted={() => router.push("/goals")} />
      )}
      {addOpen && <AddMoneySheet goal={goal} open={addOpen} onOpenChange={setAddOpen} />}

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title={goal.name}
          description={`Target ${formatINR(goal.targetAmount)} by ${monthYear(goal.targetDate)}`}
          actions={
            <>
              <DesktopButton asChild variant="outline" size="sm">
                <Link href="/goals">
                  <ArrowLeftIcon weight="regular" /> All goals
                </Link>
              </DesktopButton>
              <AddGoalDialog
                editGoal={goal}
                trigger={
                  <DesktopButton variant="outline" size="sm">
                    <PencilSimpleIcon weight="regular" /> Edit
                  </DesktopButton>
                }
              />
              <DesktopButton size="sm" onClick={() => setAddOpen(true)}>
                <PlusIcon weight="regular" /> Add money
              </DesktopButton>
            </>
          }
        />
        <DesktopCard>
          <CardContent className="flex flex-col items-center gap-8 py-4 sm:flex-row">
            <ProgressRing value={progress} size={180} stroke={18} color={goalColor(goal)}>
              <span className="text-3xl font-semibold tabular-nums">{Math.round(progress)}%</span>
              <span className="text-sm text-muted-foreground">funded</span>
            </ProgressRing>
            <dl className="grid flex-1 grid-cols-2 gap-x-8 gap-y-4 text-sm">
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 text-base font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
              <div>
                <dt className="text-muted-foreground">Required monthly</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums">{formatINR(required)}</dd>
              </div>
            </dl>
          </CardContent>
        </DesktopCard>
      </div>
    </>
  );
}

"use client";

import * as React from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ArrowsLeftRightIcon,
  BankIcon,
  CalendarBlankIcon,
  ChartPieIcon,
  CheckIcon,
  CreditCardIcon,
  EyeIcon,
  EyeSlashIcon,
  LightningIcon,
  PlusIcon,
  ReceiptIcon,
  SparkleIcon,
  TrendDownIcon,
  TrendUpIcon,
} from "@phosphor-icons/react";

import {
  Badge,
  Button,
  Card,
  CategoryIcon,
  ListCard,
  ListRow,
  ProgressBar,
  QuickAction,
  SectionHeader,
  budgetTone,
} from "@/components/mobile/ui";
import { formatINR } from "@/lib/calculations";
import type { Insight } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HIDDEN_MASK } from "./hooks";
import { dueInLabel, shortDate, type UpcomingDue } from "./upcoming";

export type QuickActionType = "expense" | "income" | "transfer" | "investment";

const money = (value: number, hidden: boolean) => (hidden ? HIDDEN_MASK : formatINR(value));

// ── Balance hero (Figma 14:434) — sits on the backdrop, no card ──────────

export function BalanceHero({
  netWorth,
  deltaPct,
  moneyIn,
  moneyOut,
  hidden,
  onToggleHidden,
}: {
  netWorth: number;
  /** Net-worth change this month, in %. null = not enough data to say. */
  deltaPct: number | null;
  moneyIn: number;
  moneyOut: number;
  hidden: boolean;
  onToggleHidden: () => void;
}) {
  const EyeGlyph = hidden ? EyeSlashIcon : EyeIcon;
  return (
    <section className="flex flex-col gap-4 py-2">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 type-body-m text-wl-fg-2">Net worth</p>
        <button
          type="button"
          onClick={onToggleHidden}
          aria-label={hidden ? "Show balances" : "Hide balances"}
          aria-pressed={hidden}
          className="-m-2 flex size-9 items-center justify-center rounded-full text-wl-fg-2 transition-transform active:scale-90"
        >
          <EyeGlyph className="size-5" weight="fill" />
        </button>
      </div>
      <p className="truncate type-display-xl text-wl-fg tabular-nums">{money(netWorth, hidden)}</p>
      {deltaPct !== null && (
        <Badge tone={deltaPct >= 0 ? "success" : "danger"} icon={deltaPct >= 0 ? TrendUpIcon : TrendDownIcon} className="self-start">
          {deltaPct >= 0 ? "+" : "−"}
          {Math.abs(deltaPct).toFixed(1)}% this month
        </Badge>
      )}
      <div className="flex gap-3">
        <FlowTile label="Money in" value={money(moneyIn, hidden)} icon={ArrowDownLeftIcon} iconClassName="text-wl-fg-success" />
        <FlowTile label="Money out" value={money(moneyOut, hidden)} icon={ArrowUpRightIcon} iconClassName="text-wl-fg-danger" />
      </div>
    </section>
  );
}

function FlowTile({
  label,
  value,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  value: string;
  icon: typeof ArrowDownLeftIcon;
  iconClassName: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-wl-md border border-wl-line-subtle bg-wl-surface p-3">
      <Icon className={cn("size-[18px] shrink-0", iconClassName)} weight="fill" />
      <div className="flex min-w-0 flex-col">
        <p className="truncate type-caption text-wl-fg-2">{label}</p>
        <p className="truncate type-num-s text-wl-fg tabular-nums">{value}</p>
      </div>
    </div>
  );
}

/** Empty-state hero (Figma 64:11184): plain amount, no delta / flows. */
export function EmptyBalance({ netWorth, caption, hidden }: { netWorth: number; caption: string; hidden: boolean }) {
  return (
    <section className="flex flex-col gap-1 py-3">
      <p className="type-body-s text-wl-fg-2">Net worth</p>
      <p className="truncate type-display-xl text-wl-fg tabular-nums">{money(netWorth, hidden)}</p>
      <p className="type-caption text-wl-fg-3">{caption}</p>
    </section>
  );
}

// ── Quick actions (Figma 8:268 ×4) ────────────────────────────────────────

export function QuickActions({ onAction }: { onAction: (type: QuickActionType) => void }) {
  return (
    <div className="flex items-start justify-between">
      <QuickAction icon={PlusIcon} weight="bold" label="Expense" onClick={() => onAction("expense")} />
      <QuickAction icon={ArrowDownLeftIcon} label="Income" onClick={() => onAction("income")} />
      <QuickAction icon={ArrowsLeftRightIcon} label="Transfer" onClick={() => onAction("transfer")} />
      <QuickAction icon={TrendUpIcon} label="Invest" onClick={() => onAction("investment")} />
    </div>
  );
}

// ── Left this month ───────────────────────────────────────────────────────

export function LeftThisMonthCard({
  income,
  expenses,
  investments,
  remaining,
  daysLeft,
  hidden,
}: {
  income: number;
  expenses: number;
  investments: number;
  remaining: number;
  daysLeft: number;
  hidden: boolean;
}) {
  const usedPct = income > 0 ? ((expenses + investments) / income) * 100 : 0;
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="type-body-m text-wl-fg-2">Left this month</p>
        {investments > 0 && (
          <p className="truncate type-caption text-wl-fg-3">after {money(investments, hidden)} invested</p>
        )}
      </div>
      <p className={cn("type-num-l tabular-nums", remaining < 0 && !hidden ? "text-wl-fg-danger" : "text-wl-fg")}>
        {money(remaining, hidden)}
      </p>
      <ProgressBar value={usedPct} tone={budgetTone(usedPct)} />
      <div className="flex items-start justify-between gap-2 type-caption text-wl-fg-3">
        <p>{income > 0 ? `${Math.round(usedPct)}% of income used` : "No income logged yet"}</p>
        <p>
          {daysLeft} day{daysLeft === 1 ? "" : "s"} to go
        </p>
      </div>
    </Card>
  );
}

// ── Insight card (Figma 20:146) ───────────────────────────────────────────

export function HomeInsightCard({ insight }: { insight: Insight }) {
  return (
    <Card className="flex flex-col items-start gap-4">
      <div className="flex items-center gap-2 text-wl-fg-brand">
        <SparkleIcon className="size-[18px]" weight="fill" />
        <p className="type-overline uppercase">Insight</p>
      </div>
      <p className="type-h3 text-wl-fg">{insight.title}</p>
      <p className="type-body-m text-wl-fg-2">{insight.description}</p>
      <Button variant="tertiary" size="s" href="/reports">
        See month review
      </Button>
    </Card>
  );
}

// ── Upcoming (bills / EMIs) ───────────────────────────────────────────────

function dueLeading(due: UpcomingDue) {
  if (due.liability.type === "credit_card") return <CategoryIcon icon={CreditCardIcon} tone="pink" />;
  if (due.daysUntil !== null && due.daysUntil <= 7) return <CategoryIcon icon={CalendarBlankIcon} tone="amber" />;
  return <CategoryIcon icon={ReceiptIcon} tone="neutral" />;
}

export function dueSubtitle(due: UpcomingDue): string {
  const detail = due.minimumDue ? `min ${formatINR(due.minimumDue)}` : due.accountName;
  if (due.dueDate && due.daysUntil !== null) {
    if (due.daysUntil <= 7) return dueInLabel(due.daysUntil);
    return [shortDate(due.dueDate), detail].filter(Boolean).join(" · ");
  }
  return [due.liability.type === "credit_card" ? "Outstanding" : "Monthly EMI", detail].filter(Boolean).join(" · ");
}

export function UpcomingSection({ dues, hidden }: { dues: UpcomingDue[]; hidden: boolean }) {
  if (dues.length === 0) return null;
  return (
    <>
      <SectionHeader title="Upcoming" actionLabel="All bills" href="/debts" />
      <ListCard>
        {dues.map((due) => (
          <ListRow
            key={due.id}
            href="/debts"
            leading={dueLeading(due)}
            title={due.title}
            subtitle={dueSubtitle(due)}
            value={money(due.amount, hidden)}
          />
        ))}
      </ListCard>
    </>
  );
}

// ── Get started (Figma 64:11188) ──────────────────────────────────────────

export function GetStartedCard({
  hasAccount,
  hasTransaction,
  hasBudget,
  onLogExpense,
}: {
  hasAccount: boolean;
  hasTransaction: boolean;
  hasBudget: boolean;
  onLogExpense: () => void;
}) {
  const done = [hasAccount, hasTransaction, hasBudget].filter(Boolean).length;
  const trailing = (complete: boolean) =>
    complete ? <CheckIcon className="size-5 shrink-0 text-wl-fg-success" weight="bold" /> : "chevron";
  return (
    <ListCard>
      <div className="flex flex-col gap-2 px-4 pt-3.5 pb-1.5">
        <p className="type-h3 text-wl-fg">Get started · {done} of 3</p>
        {/* A sliver of fill at 0 so the track reads as progress (as in the frame). */}
        <ProgressBar value={Math.max(3, (done / 3) * 100)} />
      </div>
      <ListRow
        href="/accounts"
        leading={<CategoryIcon icon={BankIcon} tone="blue" />}
        title="Add your first account"
        subtitle="Bank, card, cash or loan"
        trailing={trailing(hasAccount)}
      />
      <ListRow
        onClick={onLogExpense}
        leading={<CategoryIcon icon={ReceiptIcon} tone="amber" />}
        title="Log an expense"
        subtitle="Or scan a UPI screenshot"
        trailing={trailing(hasTransaction)}
      />
      <ListRow
        href="/budget"
        leading={<CategoryIcon icon={ChartPieIcon} tone="violet" />}
        title="Set a monthly budget"
        subtitle="We’ll alert you at 80%"
        trailing={trailing(hasBudget)}
      />
    </ListCard>
  );
}

// ── Offline banner (Figma 66:12602) ───────────────────────────────────────

export function OfflineBanner({ lastSynced, onRetry, retrying }: { lastSynced: Date | null; onRetry: () => void; retrying?: boolean }) {
  return (
    <div role="status" className="flex items-center gap-2.5 rounded-wl-md bg-wl-warning-subtle px-3.5 py-2.5">
      <CategoryIcon icon={LightningIcon} tone="amber" size="s" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate type-label-m text-wl-fg-warning">You’re offline</p>
        <p className="truncate type-caption text-wl-fg-2">
          {lastSynced
            ? `Showing balances from ${lastSynced.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`
            : "Showing your last saved balances"}
        </p>
      </div>
      <Button variant="secondary" size="s" onClick={onRetry} disabled={retrying}>
        Retry
      </Button>
    </div>
  );
}

// ── Loading skeleton (Figma 66:12448) ─────────────────────────────────────

function Bone({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse bg-wl-surface-2", className)} />;
}

export function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading your finances">
      <div className="flex flex-col gap-3 py-3">
        <Bone className="h-3 w-[86px] rounded-full" />
        <Bone className="h-10 w-[220px] rounded-wl-sm" />
        <Bone className="h-2.5 w-[160px] rounded-full" />
      </div>
      <div className="flex justify-between">
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} className="size-20 rounded-wl-lg" />
        ))}
      </div>
      <Bone className="h-[104px] rounded-wl-xl" />
      <div className="flex flex-col rounded-wl-xl border border-wl-line-subtle bg-wl-surface py-1">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Bone className="size-11 shrink-0 rounded-wl-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-2.5 w-3/5 rounded-full" />
              <Bone className="h-2.5 w-2/5 rounded-full" />
            </div>
            <Bone className="h-2.5 w-14 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

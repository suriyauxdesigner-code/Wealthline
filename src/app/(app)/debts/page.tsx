"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarDotsIcon,
  CarIcon,
  CreditCardIcon,
  DotsThreeIcon,
  GraduationCapIcon,
  HouseIcon,
  PencilSimpleIcon,
  PercentIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
  UserIcon,
  WalletIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddLiabilityDialog } from "@/components/add-liability-dialog";
import { MobileAddLiabilitySheet } from "@/components/mobile/add-liability-sheet";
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
import { PageHeader } from "@/components/layout/page-header";
import {
  Badge,
  Button as WlButton,
  CategoryIcon,
  EmptyState as WlEmptyState,
  IconButton,
  MobileScreen,
  ProgressBar,
  TopBarTitle,
} from "@/components/mobile/ui";
import {
  addMonths,
  AmountHeader,
  LIABILITY_ICON,
  LIABILITY_LABEL,
  LIABILITY_TONE,
  monthsToPayoff,
  paidOffPct,
  utilisationPct,
} from "@/components/wealth-investments/shared";
import { useAppStore } from "@/lib/store";
import { formatINR, formatPercent } from "@/lib/calculations";
import type { Liability, LiabilityType } from "@/lib/types";

const TYPE_LABEL: Record<string, string> = LIABILITY_LABEL;

const TYPE_ICON: Record<string, PhosphorIcon> = {
  credit_card: CreditCardIcon,
  personal_loan: UserIcon,
  vehicle_loan: CarIcon,
  home_loan: HouseIcon,
  education_loan: GraduationCapIcon,
  other: WalletIcon,
};

function debtSubtitle(l: Liability) {
  if (l.type === "credit_card") return `Credit card · ${formatPercent(l.interestRate, 1)} interest`;
  const months = monthsToPayoff(l);
  return [
    LIABILITY_LABEL[l.type],
    l.interestRate > 0 ? formatPercent(l.interestRate, 1) : "No-cost",
    l.monthlyPayment > 0 ? `EMI ${formatINR(l.monthlyPayment)}` : null,
    months ? `${months} left` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function DebtsPage() {
  const { liabilities, deleteLiability } = useAppStore();
  const [editing, setEditing] = React.useState<Liability | null>(null);
  const [mobileCreateType, setMobileCreateType] = React.useState<LiabilityType | null>(null);

  const totalOutstanding = liabilities.reduce((s, l) => s + l.outstanding, 0);
  const totalMonthlyPayment = liabilities.reduce((s, l) => s + l.monthlyPayment, 0);
  const totalPrincipal = liabilities.reduce((s, l) => s + l.principal, 0);
  const weightedRate =
    totalOutstanding > 0
      ? liabilities.reduce((s, l) => s + l.interestRate * l.outstanding, 0) / totalOutstanding
      : 0;
  const overallPaidPct = totalPrincipal > 0 ? Math.max(0, Math.min(100, ((totalPrincipal - totalOutstanding) / totalPrincipal) * 100)) : 0;

  // "Debt-free by …" — the slowest debt's amortised payoff month. Hidden if
  // any debt's payment doesn't cover its interest (no honest date exists).
  const payoffMonths = liabilities.filter((l) => l.outstanding > 0).map(monthsToPayoff);
  const debtFreeDate =
    payoffMonths.length > 0 && payoffMonths.every((m): m is number => m !== null)
      ? addMonths(new Date(), Math.max(...payoffMonths))
      : null;

  return (
    <>
      <MobileScreen>
        <TopBarTitle
          title="Debts"
          backHref="/net-worth"
          action={<IconButton icon={PlusIcon} weight="bold" label="Add debt" onClick={() => setMobileCreateType("personal_loan")} />}
        />

        {liabilities.length === 0 ? (
          <WlEmptyState
            icon={CreditCardIcon}
            title="No debts yet"
            description="Add a loan or credit card to track what you owe and how fast you're paying it down."
          />
        ) : (
          <>
            <AmountHeader
              label="Total outstanding"
              value={formatINR(totalOutstanding)}
              meta={
                debtFreeDate ? (
                  <Badge tone="brand" icon={SparkleIcon}>
                    Debt-free by {debtFreeDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                  </Badge>
                ) : undefined
              }
            />

            <Reveal as="div" targets="children" className="flex flex-col gap-3">
              {liabilities.map((l) => {
                const isCard = l.type === "credit_card";
                const pct = isCard ? utilisationPct(l) : paidOffPct(l);
                return (
                  <Link
                    key={l.id}
                    href={`/debts/${l.id}`}
                    className="flex flex-col gap-3 rounded-wl-lg border border-wl-line-subtle bg-wl-surface p-4 transition-transform active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-3">
                      <CategoryIcon icon={LIABILITY_ICON[l.type]} tone={LIABILITY_TONE[l.type]} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="truncate type-label-l text-wl-fg">{l.name}</p>
                        <p className="truncate type-body-s text-wl-fg-2">{debtSubtitle(l)}</p>
                      </div>
                      <p className="shrink-0 type-num-s text-wl-fg">{formatINR(l.outstanding)}</p>
                    </div>
                    <ProgressBar value={pct} tone={isCard ? "brand" : "success"} />
                    <p className="type-caption text-wl-fg-3">
                      {isCard
                        ? `${pct.toFixed(0)}% of ${formatINR(l.principal, { compact: true })} limit used`
                        : `${pct.toFixed(0)}% paid off`}
                    </p>
                  </Link>
                );
              })}
            </Reveal>
          </>
        )}

        <div className="flex gap-3">
          <WlButton variant="tertiary" leadingIcon={PlusIcon} className="min-w-0 flex-1" onClick={() => setMobileCreateType("credit_card")}>
            Credit card
          </WlButton>
          <WlButton variant="tertiary" leadingIcon={PlusIcon} className="min-w-0 flex-1" onClick={() => setMobileCreateType("personal_loan")}>
            Loan
          </WlButton>
        </div>
      </MobileScreen>

      {mobileCreateType && (
        <MobileAddLiabilitySheet
          open={!!mobileCreateType}
          onOpenChange={(v) => !v && setMobileCreateType(null)}
          defaultType={mobileCreateType}
        />
      )}

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Debts"
          description={`${liabilities.length} ${liabilities.length === 1 ? "debt" : "debts"} tracked`}
          actions={<AddLiabilityDialog />}
        />

        {liabilities.length > 0 && (
          <section className="bg-hero relative overflow-hidden rounded-3xl p-8 text-white">
            <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-3xl" />
            <div className="relative grid gap-8 xl:grid-cols-[1.2fr_1fr] xl:items-end">
              <div>
                <p className="text-sm font-medium text-white/75">Total debt</p>
                <p className="mt-1 text-[52px] font-semibold leading-[60px] tracking-[-2px] tabular-nums">{formatINR(totalOutstanding)}</p>
                <p className="mt-2 text-sm text-white/75">
                  {overallPaidPct.toFixed(0)}% of {formatINR(totalPrincipal, { compact: true })} borrowed is paid off
                </p>
                <div className="mt-4 h-2 w-full max-w-md overflow-hidden rounded-full bg-white/20">
                  <div className="h-full rounded-full bg-white" style={{ width: `${overallPaidPct}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Monthly payments", value: formatINR(totalMonthlyPayment, { compact: true }), icon: CalendarDotsIcon },
                  { label: "Blended rate", value: formatPercent(weightedRate, 1), icon: PercentIcon },
                  { label: "Debts tracked", value: String(liabilities.length), icon: CreditCardIcon },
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
        )}

      {liabilities.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={CreditCardIcon}
              title="No debts yet"
              description="Add a loan or credit card to start tracking what you owe — and to link payments to it from Transactions."
              action={<AddLiabilityDialog />}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {liabilities.map((l) => {
            const paidOffPct = l.principal > 0 ? Math.min(100, ((l.principal - l.outstanding) / l.principal) * 100) : 0;
            const TypeIcon = TYPE_ICON[l.type] ?? CreditCardIcon;
            return (
              <Card key={l.id} className="gap-4 py-5">
                <CardContent className="space-y-4 px-6">
                  <div className="flex items-start justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                        <TypeIcon className="size-[18px]" />
                      </div>
                      <div className="min-w-0">
                        <Link href={`/debts/${l.id}`} className="block truncate text-[15px] font-semibold leading-tight hover:underline">{l.name}</Link>
                        <p className="text-xs text-muted-foreground">{TYPE_LABEL[l.type] ?? l.type}</p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={`More actions for ${l.name}`}>
                          <DotsThreeIcon className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditing(l)}>
                          <PencilSimpleIcon /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => {
                            deleteLiability(l.id);
                            toast.success("Debt removed");
                          }}
                        >
                          <TrashIcon /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-semibold tracking-[-0.04em] tabular-nums">{formatINR(l.outstanding, { compact: true })}</span>
                    <span className="text-sm text-muted-foreground">of {formatINR(l.principal, { compact: true })}</span>
                  </div>
                  <Progress value={paidOffPct} className="h-2" indicatorClassName="bg-positive" />
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>{paidOffPct.toFixed(0)}% paid off</span>
                    <span>{formatPercent(l.interestRate, 1)} interest</span>
                  </div>
                  <div className="border-t border-border/60 pt-3 text-xs text-muted-foreground">
                    Monthly payment: <span className="font-medium text-foreground">{formatINR(l.monthlyPayment, { compact: true })}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {liabilities.length > 0 && (
        <p className="rounded-2xl bg-muted px-5 py-4 text-xs leading-5 text-muted-foreground">
          Total original principal across all debts: {formatINR(totalPrincipal, { compact: true })}. Log a payment
          from <span className="font-medium text-foreground">Transactions → Add transaction</span> and pick this
          debt to reduce its balance automatically.
        </p>
      )}

      {editing && (
        <AddLiabilityDialog
          trigger={null}
          editLiability={editing}
          open={!!editing}
          onOpenChange={(v) => !v && setEditing(null)}
        />
      )}
      </div>
    </>
  );
}

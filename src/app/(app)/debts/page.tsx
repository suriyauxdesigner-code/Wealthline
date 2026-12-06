"use client";

import * as React from "react";
import {
  CalendarClock,
  Car,
  CreditCard,
  GraduationCap,
  Home,
  MoreHorizontal,
  Pencil,
  Percent,
  Plus,
  Trash2,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";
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
import type { Liability } from "@/lib/types";

const TYPE_LABEL: Record<string, string> = {
  credit_card: "Credit card",
  personal_loan: "Personal loan",
  vehicle_loan: "Vehicle loan",
  home_loan: "Home loan",
  education_loan: "Education loan",
  other: "Other debt",
};

const TYPE_ICON: Record<string, LucideIcon> = {
  credit_card: CreditCard,
  personal_loan: User,
  vehicle_loan: Car,
  home_loan: Home,
  education_loan: GraduationCap,
  other: Wallet,
};

export default function DebtsPage() {
  const { liabilities, deleteLiability } = useAppStore();
  const [editing, setEditing] = React.useState<Liability | null>(null);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const [mobileEditing, setMobileEditing] = React.useState<Liability | null>(null);

  const totalOutstanding = liabilities.reduce((s, l) => s + l.outstanding, 0);
  const totalMonthlyPayment = liabilities.reduce((s, l) => s + l.monthlyPayment, 0);
  const totalPrincipal = liabilities.reduce((s, l) => s + l.principal, 0);
  const weightedRate =
    totalOutstanding > 0
      ? liabilities.reduce((s, l) => s + l.interestRate * l.outstanding, 0) / totalOutstanding
      : 0;
  const overallPaidPct = totalPrincipal > 0 ? Math.max(0, Math.min(100, ((totalPrincipal - totalOutstanding) / totalPrincipal) * 100)) : 0;

  return (
    <>
      <MobilePage
        title="Debts"
        subtitle={liabilities.length > 0 ? `${liabilities.length} ${liabilities.length === 1 ? "debt" : "debts"} tracked` : "Loans and credit cards"}
        action={<MobileIconButton icon={Plus} variant="dark" label="Add debt" onClick={() => setMobileCreateOpen(true)} />}
      >
        {liabilities.length === 0 ? (
          <MobileEmpty
            icon={CreditCard}
            title="No debts yet"
            description="Add a loan or credit card to track what you owe and how fast you're paying it down."
            action={
              <MobilePrimaryButton onClick={() => setMobileCreateOpen(true)}>
                <Plus className="size-4" /> Add a debt
              </MobilePrimaryButton>
            }
          />
        ) : (
          <>
            <MobileCard>
              <MobileStat
                label="Total outstanding"
                value={formatINR(totalOutstanding)}
                caption={`${formatINR(totalMonthlyPayment)} in monthly payments`}
              />
              <MobileProgress value={overallPaidPct} tone="positive" className="mt-4" />
              <div className="mt-3 flex items-center justify-between text-[12px] font-semibold text-wl-muted">
                <span>{overallPaidPct.toFixed(0)}% paid off</span>
                <span>{formatPercent(weightedRate, 1)} blended rate</span>
              </div>
            </MobileCard>

            <div className="flex flex-col gap-3">
              <MobileSectionHeader title="Your liabilities" />
              <Reveal as="div" targets="children" className="flex flex-col gap-3">
                {liabilities.map((l) => {
                  const paidOffPct = l.principal > 0 ? Math.min(100, ((l.principal - l.outstanding) / l.principal) * 100) : 0;
                  return (
                    <MobileCard
                      as="button"
                      key={l.id}
                      onClick={() => setMobileEditing(l)}
                      aria-label={`Edit ${l.name}`}
                      className="w-full p-4 transition-transform active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3">
                        <MobileIconBubble icon={TYPE_ICON[l.type] ?? CreditCard} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold">{l.name}</p>
                          <p className="truncate text-[13px] font-medium text-wl-muted">
                            {TYPE_LABEL[l.type] ?? l.type} · {formatINR(l.monthlyPayment)}/mo
                          </p>
                        </div>
                        <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatINR(l.outstanding)}</p>
                      </div>
                      <MobileProgress value={paidOffPct} tone="positive" className="mt-3" />
                      <div className="mt-2 flex items-center justify-between text-[12px] font-medium text-wl-muted">
                        <span>{paidOffPct.toFixed(0)}% paid off</span>
                        <span>{formatPercent(l.interestRate, 1)} interest</span>
                      </div>
                    </MobileCard>
                  );
                })}
              </Reveal>
            </div>
          </>
        )}
      </MobilePage>

      {mobileCreateOpen && <MobileAddLiabilitySheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} />}
      {mobileEditing && (
        <MobileAddLiabilitySheet
          open={!!mobileEditing}
          onOpenChange={(v) => !v && setMobileEditing(null)}
          editLiability={mobileEditing}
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
                  { label: "Monthly payments", value: formatINR(totalMonthlyPayment, { compact: true }), icon: CalendarClock },
                  { label: "Blended rate", value: formatPercent(weightedRate, 1), icon: Percent },
                  { label: "Debts tracked", value: String(liabilities.length), icon: CreditCard },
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
              icon={CreditCard}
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
            const TypeIcon = TYPE_ICON[l.type] ?? CreditCard;
            return (
              <Card key={l.id} className="gap-4 py-5">
                <CardContent className="space-y-4 px-6">
                  <div className="flex items-start justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                        <TypeIcon className="size-[18px]" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold leading-tight">{l.name}</p>
                        <p className="text-xs text-muted-foreground">{TYPE_LABEL[l.type] ?? l.type}</p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={`More actions for ${l.name}`}>
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditing(l)}>
                          <Pencil /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => {
                            deleteLiability(l.id);
                            toast.success("Debt removed");
                          }}
                        >
                          <Trash2 /> Delete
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

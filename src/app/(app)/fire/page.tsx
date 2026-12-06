"use client";

import * as React from "react";
import { Flame, SlidersHorizontal, Sparkles } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { FireProjectionChart } from "@/components/finance/fire-projection-chart";
import { FinancialHealthCard } from "@/components/finance/financial-health-card";
import { MobileFireAssumptionsSheet } from "@/components/mobile/fire-assumptions-sheet";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import {
  MobileCard,
  MobileIconBubble,
  MobileIconButton,
  MobilePage,
  MobilePrimaryButton,
  MobileProgress,
  MobileSectionHeader,
  MobileStat,
} from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { formatINR, formatPercent, projectFire, calcFinancialHealth } from "@/lib/calculations";
import { cashFlowForMonth, getCurrentMonthKey, totalSpendForMonth } from "@/lib/selectors";
import { cn } from "@/lib/utils";

export default function FirePage() {
  const { fireProfile, updateFireProfile, accounts, liabilities, transactions } = useAppStore();
  const [mobileEditOpen, setMobileEditOpen] = React.useState(false);

  const investmentsTotal = accounts
    .filter((a) => a.group === "investment" || a.group === "other")
    .reduce((s, a) => s + a.balance, 0);
  const cashTotal = accounts
    .filter((a) => (a.group === "cash" || a.group === "bank") && !a.isLiabilityAccount)
    .reduce((s, a) => s + a.balance, 0);
  const totalAssets = investmentsTotal + cashTotal;
  const totalLiabilities = liabilities.reduce((s, l) => s + l.outstanding, 0);

  const projection = React.useMemo(() => projectFire(fireProfile, investmentsTotal), [fireProfile, investmentsTotal]);

  // Baseline (before any what-if change) captured once on first render, so
  // the "insight" comparison always reflects "vs when you opened this page".
  // Only the initializer is ever used — never reassigned — so this is a
  // read-only useState rather than a ref accessed during render.
  const [baselineMonthlyInvestment] = React.useState(fireProfile.monthlyInvestment);
  const baselineProjection = React.useMemo(
    () => projectFire({ ...fireProfile, monthlyInvestment: baselineMonthlyInvestment }, investmentsTotal),
    [fireProfile, investmentsTotal, baselineMonthlyInvestment]
  );

  const monthlyExpenses = Math.round(fireProfile.annualExpenses / 12);

  const currentMonth = getCurrentMonthKey();
  const cashFlow = cashFlowForMonth(transactions, currentMonth);
  const avgMonthlyExpenses = totalSpendForMonth(transactions, currentMonth);
  const savingsRatePct = cashFlow.income > 0 ? ((cashFlow.income - cashFlow.expenses) / cashFlow.income) * 100 : 0;
  const investmentRatePct = cashFlow.income > 0 ? (cashFlow.investments / cashFlow.income) * 100 : 0;
  const emergencyFundMonths = avgMonthlyExpenses > 0 ? cashTotal / avgMonthlyExpenses : 0;
  const debtToAssetPct = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;
  const assetClassCount = new Set(accounts.filter((a) => a.group === "investment" || a.group === "other").map((a) => a.type)).size;

  const health = calcFinancialHealth({
    savingsRatePct,
    investmentRatePct,
    emergencyFundMonths,
    debtToAssetPct,
    assetClassCount,
  });

  const weakestLabel: Record<string, string> = {
    savingsRate: "savings rate",
    investmentRate: "investment rate",
    emergencyFund: "emergency fund",
    debt: "debt load",
    diversification: "portfolio diversification",
  };

  // A single, plain-language headline replaces the old flat row of six
  // similarly-weighted numbers — everything else on the page supports this
  // one sentence instead of competing with it.
  const onTrack = projection.fireAge !== null && projection.fireAge <= fireProfile.targetAge;
  const yearsGap = projection.fireAge !== null ? Math.abs(projection.fireAge - fireProfile.targetAge) : null;
  const statusLabel = projection.fireAge === null ? "Out of reach at this pace" : onTrack ? "On track" : "Behind target";

  const mobileAssumptions: [string, string][] = [
    ["Current age", String(fireProfile.currentAge)],
    ["Target retirement age", String(fireProfile.targetAge)],
    ["Monthly retirement spending", formatINR(monthlyExpenses)],
    ["Withdrawal rate", `${formatPercent(fireProfile.withdrawalRate, 1)} / year`],
  ];

  return (
    <>
      <MobilePage
        title="FIRE planner"
        subtitle="Financial independence, at your pace."
        action={<MobileIconButton icon={SlidersHorizontal} variant="dark" label="Edit assumptions" onClick={() => setMobileEditOpen(true)} />}
      >
        <MobileCard>
          <MobileStat
            label="Target in today's money"
            value={formatINR(projection.fireNumberToday, { compact: true })}
            caption="Illustrative scenario · Not a guaranteed outcome"
          />
          <div className="mt-5 rounded-2xl bg-wl-chip p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-wl-muted">Invested so far</span>
              <span className="text-[13px] font-semibold tabular-nums">{formatPercent(projection.currentFirePercent, 1)}</span>
            </div>
            <MobileProgress value={projection.currentFirePercent} className="mt-2.5 bg-white" />
            <p className="mt-2 text-[12px] font-medium text-wl-muted">
              {formatINR(investmentsTotal, { compact: true })} of {formatINR(projection.fireNumberToday, { compact: true })}
            </p>
          </div>
        </MobileCard>

        <MobileCard className="flex items-center gap-4">
          <MobileIconBubble
            icon={Flame}
            className={cn(onTrack ? "bg-wl-positive/10 text-wl-positive" : "bg-wl-brand-soft text-wl-brand")}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-wl-muted">{statusLabel}</p>
            <p className="text-[18px] font-semibold tracking-[-0.4px]">
              {projection.fireAge !== null
                ? `Free at ${projection.fireAge}${projection.yearsRemaining !== null ? ` · ${projection.yearsRemaining} yrs` : ""}`
                : "Raise your monthly investment"}
            </p>
          </div>
        </MobileCard>

        <div className="flex flex-col gap-3">
          <MobileSectionHeader title="Your assumptions" actionLabel="Edit" onAction={() => setMobileEditOpen(true)} />
          <MobileCard className="py-1">
            <div className="divide-y divide-wl-border">
              {mobileAssumptions.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-[14px] font-medium text-wl-muted">{label}</span>
                  <span className="text-[14px] font-semibold tabular-nums text-wl-ink">{value}</span>
                </div>
              ))}
            </div>
          </MobileCard>
          <p className="px-1 text-[12px] font-medium leading-4 text-wl-muted">
            Target = yearly spending ÷ withdrawal rate. Future rupee amounts depend on inflation.
          </p>
        </div>

        <MobilePrimaryButton onClick={() => setMobileEditOpen(true)}>
          <SlidersHorizontal className="size-4" /> Edit assumptions
        </MobilePrimaryButton>
      </MobilePage>

      {mobileEditOpen && <MobileFireAssumptionsSheet open={mobileEditOpen} onOpenChange={setMobileEditOpen} />}

      <div className="hidden space-y-6 lg:block">
        <PageHeader title="FIRE" description="Financial Independence, Retire Early — plan and simulate your path" />

        {/* One clear headline instead of a flat grid of similarly-weighted numbers. */}
        <section className="bg-hero relative overflow-hidden rounded-3xl p-8 text-white">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid gap-8 xl:grid-cols-[1.2fr_1fr] xl:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <Flame className="size-3.5" /> {statusLabel}
              </span>
              <p className="mt-4 text-sm font-medium text-white/75">Your FIRE number</p>
              <p className="mt-1 text-[52px] font-semibold leading-[60px] tracking-[-2px] tabular-nums">
                {formatINR(projection.fireNumberToday, { compact: true })}
              </p>
              <p className="mt-1 text-sm text-white/75">
                What you&apos;d need to retire today, at today&apos;s expenses and withdrawal rate.
              </p>
              <div className="mt-5 max-w-xl text-[15px] leading-6 text-white/90">
                {projection.fireAge === null ? (
                  <p>
                    At this pace, you won&apos;t reach financial independence within the projection window — try increasing
                    your monthly investment below, or lowering your planned retirement expenses.
                  </p>
                ) : onTrack ? (
                  <p>
                    You&apos;re on track — projected to reach financial independence at age{" "}
                    <span className="font-semibold text-white">{projection.fireAge}</span>, in{" "}
                    <span className="font-semibold text-white">{projection.yearsRemaining}</span> years
                    {yearsGap ? (
                      <>
                        {" "}
                        — <span className="font-semibold text-white">{yearsGap}</span> year{yearsGap === 1 ? "" : "s"} ahead of
                        your target age of {fireProfile.targetAge}.
                      </>
                    ) : (
                      "."
                    )}
                  </p>
                ) : (
                  <p>
                    At this pace, you&apos;ll reach financial independence at age{" "}
                    <span className="font-semibold text-white">{projection.fireAge}</span> — {yearsGap} year
                    {yearsGap === 1 ? "" : "s"} later than your target age of {fireProfile.targetAge}. Increasing your
                    monthly investment (below) is the fastest way to close that gap.
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/12 p-4 backdrop-blur">
                <p className="text-xs font-medium text-white/75">Years to FI</p>
                <p className="mt-1 text-[32px] font-semibold leading-none tracking-[-1px] tabular-nums">
                  {projection.yearsRemaining ?? "—"}
                </p>
              </div>
              <div className="rounded-2xl bg-white/12 p-4 backdrop-blur">
                <p className="text-xs font-medium text-white/75">FI age</p>
                <p className="mt-1 text-[32px] font-semibold leading-none tracking-[-1px] tabular-nums">{projection.fireAge ?? "—"}</p>
                <p className="mt-1.5 text-xs text-white/70">Target {fireProfile.targetAge}</p>
              </div>
            </div>
          </div>
        </section>

        {baselineProjection.fireAge && projection.fireAge && baselineProjection.fireAge !== projection.fireAge && (
          <p className="flex items-start gap-2 rounded-2xl bg-brand-soft px-4 py-3 text-sm text-foreground">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-brand" />
            <span>
              Your changes move your estimated FIRE age from <span className="font-semibold">{baselineProjection.fireAge}</span> to{" "}
              <span className="font-semibold">{projection.fireAge}</span> — roughly{" "}
              <span className="font-semibold">
                {Math.abs(baselineProjection.fireAge - projection.fireAge)} year
                {Math.abs(baselineProjection.fireAge - projection.fireAge) === 1 ? "" : "s"}
              </span>{" "}
              {projection.fireAge < baselineProjection.fireAge ? "sooner" : "later"} than when you opened this page.
            </span>
          </p>
        )}

        {/* Supporting numbers, each captioned so it's clear what it means and
            how it differs from the others — not just a bare label + figure. */}
        <StatStrip className="sm:grid-cols-3">
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium text-muted-foreground">Current investments</p>
            <p className="text-2xl font-semibold tracking-[-0.6px] tabular-nums">{formatINR(investmentsTotal, { compact: true })}</p>
            <Progress value={projection.currentFirePercent} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {formatPercent(projection.currentFirePercent, 1)} of your FIRE number, from investment accounts.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium text-muted-foreground">Required monthly SIP</p>
            <p className="text-2xl font-semibold tracking-[-0.6px] tabular-nums">
              {formatINR(projection.requiredMonthlyInvestment, { compact: true })}
            </p>
            <p className="text-xs text-muted-foreground">
              To retire at exactly your target age of {fireProfile.targetAge} — a different question from &quot;at my current
              pace&quot; above.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium text-muted-foreground">Investing now</p>
            <p className="text-2xl font-semibold tracking-[-0.6px] tabular-nums">
              {formatINR(fireProfile.monthlyInvestment, { compact: true })}
              <span className="text-sm font-medium text-muted-foreground"> / mo</span>
            </p>
            <p className="text-xs text-muted-foreground">Your current monthly investment in this simulation.</p>
          </div>
        </StatStrip>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          {/* Inputs — every number on this page is derived from these. */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <SlidersHorizontal className="size-4 text-brand" /> Your inputs
              </CardTitle>
              <CardDescription>Change anything below and every calculation on this page updates instantly.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-5">
                <SimSlider
                  label="Monthly investment"
                  value={fireProfile.monthlyInvestment}
                  min={20000}
                  max={100000}
                  step={1000}
                  format={(v) => formatINR(v, { compact: true })}
                  onChange={(v) => updateFireProfile({ monthlyInvestment: v })}
                />
                <SimSlider
                  label="Expected annual return"
                  value={fireProfile.expectedReturn}
                  min={6}
                  max={14}
                  step={0.5}
                  format={(v) => `${v}%`}
                  onChange={(v) => updateFireProfile({ expectedReturn: v })}
                />
                <SimSlider
                  label="Target retirement age"
                  value={fireProfile.targetAge}
                  min={35}
                  max={60}
                  step={1}
                  format={(v) => String(v)}
                  onChange={(v) => updateFireProfile({ targetAge: v })}
                />
                <SimSlider
                  label="Monthly expenses (retirement)"
                  value={monthlyExpenses}
                  min={20000}
                  max={200000}
                  step={1000}
                  format={(v) => formatINR(v, { compact: true })}
                  onChange={(v) => updateFireProfile({ annualExpenses: v * 12 })}
                />
              </div>

              <div className="rounded-2xl bg-muted/60 p-4">
                <p className="mb-3 text-xs font-semibold text-muted-foreground">Other assumptions</p>
                <div className="grid grid-cols-2 gap-3 2xl:grid-cols-3">
                  <AssumptionInput label="Current age" value={fireProfile.currentAge} onChange={(v) => updateFireProfile({ currentAge: v })} />
                  <AssumptionInput
                    label="Life expectancy"
                    value={fireProfile.lifeExpectancy}
                    onChange={(v) => updateFireProfile({ lifeExpectancy: v })}
                  />
                  <AssumptionInput label="Inflation %" value={fireProfile.inflation} onChange={(v) => updateFireProfile({ inflation: v })} />
                  <AssumptionInput
                    label="Income growth %"
                    value={fireProfile.incomeGrowth}
                    onChange={(v) => updateFireProfile({ incomeGrowth: v })}
                  />
                  <AssumptionInput
                    label="Withdrawal rate %"
                    value={fireProfile.withdrawalRate}
                    onChange={(v) => updateFireProfile({ withdrawalRate: v })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">FIRE projection</CardTitle>
              <CardDescription>
                Your projected portfolio vs. the FIRE target — the target line rises with inflation each year, so it&apos;s higher
                than &quot;Your FIRE number&quot; above (which is in today&apos;s rupees).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FireProjectionChart points={projection.points} fireAge={projection.fireAge} height={380} />
            </CardContent>
          </Card>
        </div>

        <FinancialHealthCard
          result={health}
          insight={`Your ${weakestLabel[health.weakestFactor]} is below your recommended target — that's the highest-leverage place to focus next.`}
        />
      </div>
    </>
  );
}

function SimSlider({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label className="text-sm font-medium">{label}</Label>
        <span className="rounded-full bg-muted px-3 py-1 text-sm font-semibold tabular-nums">{format(value)}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v)} aria-label={label} />
      <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

function AssumptionInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const id = React.useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="bg-card tabular-nums"
      />
    </div>
  );
}

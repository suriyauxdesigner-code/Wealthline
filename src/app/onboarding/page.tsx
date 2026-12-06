"use client";

import * as React from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Flame, Flag, Sparkles, User, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";

import { completeOnboarding } from "./actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const TOTAL_STEPS = 3;

const STEP_META = [
  { icon: User, eyebrow: "About you", title: "Tell us about you", description: "This helps us personalize Wealthline for you." },
  {
    icon: Wallet,
    eyebrow: "Money snapshot",
    title: "Your financial profile",
    description: "Optional — skip anything you're not sure about, you can fill it in later.",
  },
  {
    icon: Flag,
    eyebrow: "Freedom plan",
    title: "Your FIRE assumptions",
    description: "Sensible defaults are already filled in — change them anytime in Settings.",
  },
] as const;

function Field({
  id,
  label,
  prefix,
  suffix,
  ...props
}: { id: string; label: string; prefix?: string; suffix?: string } & Omit<React.ComponentProps<typeof Input>, "id">) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-muted-foreground">
            {prefix}
          </span>
        )}
        <Input id={id} className={`h-12 text-[15px] ${prefix ? "pl-8" : ""} ${suffix ? "pr-9" : ""}`} {...props} />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function toNumber(value: string, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = React.useState(1);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  // Step 1 — personal information
  const [name, setName] = React.useState("");
  const [country, setCountry] = React.useState("India");

  // Step 2 — financial profile (all optional, skippable)
  const [currentAge, setCurrentAge] = React.useState("30");
  const [monthlyIncome, setMonthlyIncome] = React.useState("");
  const [monthlyExpenses, setMonthlyExpenses] = React.useState("");
  const [currentSavings, setCurrentSavings] = React.useState("");
  const [currentInvestments, setCurrentInvestments] = React.useState("");
  const [existingDebt, setExistingDebt] = React.useState("");

  // Step 3 — FIRE profile (pre-filled with sensible defaults)
  const [targetRetirementAge, setTargetRetirementAge] = React.useState("45");
  const [expectedReturn, setExpectedReturn] = React.useState("11");
  const [inflation, setInflation] = React.useState("6");
  const [withdrawalRate, setWithdrawalRate] = React.useState("3.5");

  async function handleFinish() {
    setError(null);
    setPending(true);
    try {
      await completeOnboarding({
        name,
        country,
        currency: "INR",
        currentAge: toNumber(currentAge, 30),
        monthlyIncome: toNumber(monthlyIncome),
        monthlyExpenses: toNumber(monthlyExpenses),
        currentSavings: toNumber(currentSavings),
        currentInvestments: toNumber(currentInvestments),
        existingDebt: toNumber(existingDebt),
        targetRetirementAge: toNumber(targetRetirementAge, 45),
        expectedReturn: toNumber(expectedReturn, 11),
        inflation: toNumber(inflation, 6),
        withdrawalRate: toNumber(withdrawalRate, 3.5),
      });
      router.push("/overview");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setPending(false);
    }
  }

  const meta = STEP_META[step - 1];
  const StepIcon = meta.icon;

  return (
    <div className="relative min-h-svh overflow-hidden bg-background">
      <div aria-hidden className="bg-aurora pointer-events-none absolute inset-x-0 top-0 h-[480px]" />
      <div className="relative mx-auto flex min-h-svh w-full max-w-[520px] flex-col px-4 py-8 sm:py-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Flame className="size-5" />
            </div>
            <span className="text-lg font-semibold tracking-[-0.4px]">Wealthline</span>
          </div>
          <span className="rounded-full bg-card px-3 py-1 text-[12px] font-semibold text-muted-foreground shadow-soft">
            Step {step} of {TOTAL_STEPS}
          </span>
        </div>

        <div className="mt-6 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step}>
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10">
              <div
                className={`h-full rounded-full bg-foreground transition-all duration-300 ${i < step ? "w-full" : "w-0"}`}
              />
            </div>
          ))}
        </div>

        <div className="mt-8 sm:mt-10">
          <div className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <StepIcon className="size-5" />
          </div>
          <p className="mt-4 text-[13px] font-semibold text-brand">{meta.eyebrow}</p>
          <h1 className="mt-1 text-[30px] leading-9 font-semibold tracking-[-1.1px] sm:text-[34px] sm:leading-10">
            {meta.title}
          </h1>
          <p className="mt-2 text-[14px] leading-5 text-muted-foreground">{meta.description}</p>
        </div>

        <div className="mt-6 rounded-3xl border border-border/60 bg-card p-5 shadow-soft sm:p-7 dark:border-border">
          {error && (
            <Alert variant="destructive" className="mb-5 rounded-2xl">
              <AlertCircle />
              <AlertDescription className="text-destructive/90">{error}</AlertDescription>
            </Alert>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <Field
                id="name"
                label="Name"
                placeholder="What should we call you?"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
              <Field id="country" label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
              <div className="space-y-2">
                <Label className="text-[13px] font-medium text-muted-foreground">Currency</Label>
                <div className="flex h-12 items-center justify-between rounded-xl bg-muted px-3.5 text-[15px]">
                  <span>India — INR (₹)</span>
                  <span className="text-[12px] text-muted-foreground">More soon</span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                id="current-age"
                label="Current age"
                inputMode="numeric"
                value={currentAge}
                onChange={(e) => setCurrentAge(e.target.value.replace(/[^0-9]/g, ""))}
              />
              <Field
                id="monthly-income"
                label="Monthly income"
                prefix="₹"
                inputMode="numeric"
                placeholder="0"
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(e.target.value.replace(/[^0-9]/g, ""))}
              />
              <Field
                id="monthly-expenses"
                label="Monthly expenses"
                prefix="₹"
                inputMode="numeric"
                placeholder="0"
                value={monthlyExpenses}
                onChange={(e) => setMonthlyExpenses(e.target.value.replace(/[^0-9]/g, ""))}
              />
              <Field
                id="current-savings"
                label="Current savings"
                prefix="₹"
                inputMode="numeric"
                placeholder="0"
                value={currentSavings}
                onChange={(e) => setCurrentSavings(e.target.value.replace(/[^0-9]/g, ""))}
              />
              <Field
                id="current-investments"
                label="Current investments"
                prefix="₹"
                inputMode="numeric"
                placeholder="0"
                value={currentInvestments}
                onChange={(e) => setCurrentInvestments(e.target.value.replace(/[^0-9]/g, ""))}
              />
              <Field
                id="existing-debt"
                label="Existing debt"
                prefix="₹"
                inputMode="numeric"
                placeholder="0"
                value={existingDebt}
                onChange={(e) => setExistingDebt(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="fire-age"
                  label="Desired FIRE age"
                  inputMode="numeric"
                  value={targetRetirementAge}
                  onChange={(e) => setTargetRetirementAge(e.target.value.replace(/[^0-9]/g, ""))}
                />
                <Field
                  id="expected-return"
                  label="Expected annual return"
                  suffix="%"
                  inputMode="decimal"
                  value={expectedReturn}
                  onChange={(e) => setExpectedReturn(e.target.value.replace(/[^0-9.]/g, ""))}
                />
                <Field
                  id="inflation"
                  label="Expected inflation"
                  suffix="%"
                  inputMode="decimal"
                  value={inflation}
                  onChange={(e) => setInflation(e.target.value.replace(/[^0-9.]/g, ""))}
                />
                <Field
                  id="withdrawal-rate"
                  label="Withdrawal rate"
                  suffix="%"
                  inputMode="decimal"
                  value={withdrawalRate}
                  onChange={(e) => setWithdrawalRate(e.target.value.replace(/[^0-9.]/g, ""))}
                />
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-brand-soft p-4 text-[13px] leading-5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-brand" />
                <p className="text-foreground/80">
                  We&apos;ll use these to estimate when you could reach financial independence. Tweak them any time.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center gap-3">
          {step > 1 && (
            <Button type="button" variant="outline" size="lg" className="px-5" onClick={() => setStep(step - 1)}>
              <ArrowLeft /> Back
            </Button>
          )}
          {step < TOTAL_STEPS && (
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={step === 1 && name.trim().length === 0}
              onClick={() => setStep(step + 1)}
            >
              Continue <ArrowRight />
            </Button>
          )}
          {step === TOTAL_STEPS && (
            <Button type="button" size="lg" className="flex-1" disabled={pending} onClick={handleFinish}>
              {pending ? "Setting up…" : (
                <>
                  Finish setup <ArrowRight />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

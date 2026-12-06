"use client";

import * as React from "react";
import { ArrowRightIcon, CaretLeftIcon, FlagIcon, SparkleIcon, UserIcon, WalletIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { Rise } from "cube-motion/react";

import { completeOnboarding } from "./actions";
import { AuthError, BrandMark } from "../(auth)/_components/auth-ui";
import { Badge, Button, Card, CategoryIcon, ScreenBackdrop, fieldBoxClass } from "@/components/mobile/ui";
import { cn } from "@/lib/utils";

// Post-signup onboarding, restyled into the Figma "1 · Onboarding" language
// (bg/canvas + backdrop, Display/M titles, field boxes, pill buttons).

const TOTAL_STEPS = 3;

const STEP_META = [
  { icon: UserIcon, eyebrow: "About you", title: "Tell us about you", description: "This helps us personalize Wealthline for you." },
  {
    icon: WalletIcon,
    eyebrow: "Money snapshot",
    title: "Your financial profile",
    description: "Optional — skip anything you're not sure about, you can fill it in later.",
  },
  {
    icon: FlagIcon,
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
  className,
  ...props
}: { id: string; label: string; prefix?: string; suffix?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id">) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="type-label-s text-wl-fg-2">
        {label}
      </label>
      <div className={fieldBoxClass}>
        {prefix && <span className="shrink-0 text-wl-fg-2">{prefix}</span>}
        <input id={id} className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-wl-fg-3" {...props} />
        {suffix && <span className="shrink-0 text-wl-fg-2">{suffix}</span>}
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
    <div className="wl-mobile relative min-h-svh overflow-x-clip bg-wl-canvas">
      <ScreenBackdrop />
      <div className="relative mx-auto flex min-h-svh w-full max-w-[520px] flex-col px-6 pt-[calc(max(8px,env(safe-area-inset-top))+16px)] pb-[calc(24px+env(safe-area-inset-bottom))] sm:py-12">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-10 rounded-wl-sm" />
            <span className="type-h3 text-wl-fg">Wealthline</span>
          </div>
          <Badge tone="neutral">
            Step {step} of {TOTAL_STEPS}
          </Badge>
        </div>

        <div className="mt-6 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step}>
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-wl-chart-track">
              <div className={cn("h-full rounded-full bg-wl-brand transition-all duration-300", i < step ? "w-full" : "w-0")} />
            </div>
          ))}
        </div>

        <Rise key={step} as="div" targets="children" className="mt-8 flex flex-col gap-3">
          <CategoryIcon icon={StepIcon} tone="violet" />
          <p className="type-overline text-wl-fg-brand">{meta.eyebrow}</p>
          <h1 className="type-display-m text-wl-fg">{meta.title}</h1>
          <p className="type-body-m text-wl-fg-2">{meta.description}</p>
        </Rise>

        <Card className="mt-6 flex flex-col gap-4">
          {error && <AuthError>{error}</AuthError>}

          {step === 1 && (
            <div className="flex flex-col gap-4">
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
              <div className="flex flex-col gap-2">
                <p className="type-label-s text-wl-fg-2">Currency</p>
                <div className={cn(fieldBoxClass, "justify-between")}>
                  <span>India — INR (₹)</span>
                  <span className="type-caption text-wl-fg-3">More soon</span>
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
            <div className="flex flex-col gap-4">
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
              <div className="flex items-center gap-2.5 rounded-wl-md bg-wl-brand-subtle px-3.5 py-3">
                <CategoryIcon icon={SparkleIcon} tone="violet" size="s" />
                <p className="type-body-s text-wl-fg-brand">
                  We&apos;ll use these to estimate when you could reach financial independence. Tweak them any time.
                </p>
              </div>
            </div>
          )}
        </Card>

        <div className="mt-6 flex items-center gap-3">
          {step > 1 && (
            <Button variant="tertiary" leadingIcon={CaretLeftIcon} onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          {step < TOTAL_STEPS && (
            <Button
              className="flex-1"
              trailingIcon={ArrowRightIcon}
              disabled={step === 1 && name.trim().length === 0}
              onClick={() => setStep(step + 1)}
            >
              Continue
            </Button>
          )}
          {step === TOTAL_STEPS && (
            <Button className="flex-1" trailingIcon={pending ? undefined : ArrowRightIcon} disabled={pending} onClick={handleFinish}>
              {pending ? "Setting up…" : "Finish setup"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

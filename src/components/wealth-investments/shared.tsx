"use client";

import * as React from "react";
import {
  BankIcon,
  BriefcaseIcon,
  CarIcon,
  ChartLineUpIcon,
  CreditCardIcon,
  CurrencyBtcIcon,
  GraduationCapIcon,
  HouseIcon,
  PackageIcon,
  ReceiptIcon,
  ScrollIcon,
  SparkleIcon,
  TrendUpIcon,
  UserIcon,
  VaultIcon,
} from "@phosphor-icons/react";

import type { IconComponent, Tone } from "@/components/mobile/ui";
import type { AssetClass, Liability, LiabilityType, OtherAssetCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────
// Presentation helpers shared by the Wealth › Investments / Debts / Other
// assets screens (Figma flows 7 & 8). Pure display mapping — no business
// logic; the numbers come from investment-selectors / calculations.
// ─────────────────────────────────────────────────────────────────────────

// ── Investments ──────────────────────────────────────────────────────────

/** Allocation buckets as the Figma donut shows them (Mutual funds / Stocks / Retirement / Gold …). */
export type AllocationBucket = "Mutual funds" | "Stocks" | "Retirement" | "Gold" | "Fixed income" | "Crypto";

export const ASSET_BUCKET: Record<AssetClass, AllocationBucket> = {
  mutual_fund: "Mutual funds",
  equity: "Stocks",
  etf: "Stocks",
  epf: "Retirement",
  ppf: "Retirement",
  gold: "Gold",
  fd: "Fixed income",
  bonds: "Fixed income",
  crypto: "Crypto",
};

export const BUCKET_TONE: Record<AllocationBucket, Exclude<Tone, "neutral">> = {
  "Mutual funds": "violet",
  Stocks: "blue",
  Retirement: "teal",
  Gold: "amber",
  "Fixed income": "pink",
  Crypto: "green",
};

const TONE_INDEX: Record<Exclude<Tone, "neutral">, number> = { violet: 1, blue: 2, teal: 3, amber: 4, pink: 5, green: 6 };
const TONE_BG: Record<Exclude<Tone, "neutral">, string> = {
  violet: "bg-wl-chart-1",
  blue: "bg-wl-chart-2",
  teal: "bg-wl-chart-3",
  amber: "bg-wl-chart-4",
  pink: "bg-wl-chart-5",
  green: "bg-wl-chart-6",
};

export function toneChartVar(tone: Exclude<Tone, "neutral">) {
  return `var(--wl-color-chart-${TONE_INDEX[tone]})`;
}

/** Singular label used in holding-row subtitles ("Mutual fund · +₹30,400"). */
export const ASSET_CLASS_SHORT: Record<AssetClass, string> = {
  mutual_fund: "Mutual fund",
  equity: "Stocks",
  etf: "ETF",
  epf: "Retirement",
  ppf: "Retirement",
  gold: "Gold",
  fd: "Fixed deposit",
  bonds: "Bonds",
  crypto: "Crypto",
};

export const ASSET_ICON: Record<AssetClass, IconComponent> = {
  mutual_fund: TrendUpIcon,
  equity: ChartLineUpIcon,
  etf: ChartLineUpIcon,
  epf: BriefcaseIcon,
  ppf: BankIcon,
  gold: SparkleIcon,
  fd: VaultIcon,
  bonds: ScrollIcon,
  crypto: CurrencyBtcIcon,
};

export function assetTone(assetClass: AssetClass): Exclude<Tone, "neutral"> {
  return BUCKET_TONE[ASSET_BUCKET[assetClass]];
}

export function signedINRText(value: number, format: (v: number) => string) {
  return `${value >= 0 ? "+" : "−"}${format(Math.abs(value))}`;
}

// ── Debts ────────────────────────────────────────────────────────────────

export const LIABILITY_LABEL: Record<LiabilityType, string> = {
  credit_card: "Credit card",
  personal_loan: "Personal loan",
  vehicle_loan: "Vehicle loan",
  home_loan: "Home loan",
  education_loan: "Education loan",
  other: "Other debt",
};

export const LIABILITY_ICON: Record<LiabilityType, IconComponent> = {
  credit_card: CreditCardIcon,
  personal_loan: UserIcon,
  vehicle_loan: CarIcon,
  home_loan: HouseIcon,
  education_loan: GraduationCapIcon,
  other: ReceiptIcon,
};

export const LIABILITY_TONE: Record<LiabilityType, Tone> = {
  credit_card: "pink",
  personal_loan: "blue",
  vehicle_loan: "blue",
  home_loan: "teal",
  education_loan: "violet",
  other: "blue",
};

/** Loan-style payoff % (principal repaid). Credit cards use utilisation instead. */
export function paidOffPct(l: Liability) {
  return l.principal > 0 ? Math.max(0, Math.min(100, ((l.principal - l.outstanding) / l.principal) * 100)) : 0;
}

/** Credit card: share of the limit (stored as principal) currently used. */
export function utilisationPct(l: Liability) {
  return l.principal > 0 ? Math.max(0, Math.min(100, (l.outstanding / l.principal) * 100)) : 0;
}

/**
 * Months to clear a balance at the given monthly payment and annual rate
 * (standard amortisation: n = −ln(1 − rB/P) / ln(1 + r)). Null when the
 * payment never clears it (no payment, or it doesn't cover the interest).
 */
export function monthsToPayoff(l: Liability): number | null {
  if (l.outstanding <= 0) return 0;
  if (l.monthlyPayment <= 0) return null;
  const r = l.interestRate / 100 / 12;
  if (r === 0) return Math.ceil(l.outstanding / l.monthlyPayment);
  const ratio = (r * l.outstanding) / l.monthlyPayment;
  if (ratio >= 1) return null;
  return Math.ceil(-Math.log(1 - ratio) / Math.log(1 + r));
}

export function addMonths(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

// ── Other assets ─────────────────────────────────────────────────────────

export const OTHER_ASSET_LABEL: Record<OtherAssetCategory, string> = {
  property: "Property",
  vehicle: "Vehicle",
  other: "Other",
};

export const OTHER_ASSET_ICON: Record<OtherAssetCategory, IconComponent> = {
  property: HouseIcon,
  vehicle: CarIcon,
  other: PackageIcon,
};

export const OTHER_ASSET_TONE: Record<OtherAssetCategory, Tone> = {
  property: "violet",
  vehicle: "teal",
  other: "amber",
};

// ── Shared building blocks ───────────────────────────────────────────────

/** Large amount header used on pushed Wealth screens (label · value · meta). */
export function AmountHeader({
  label,
  value,
  size = "xl",
  meta,
  className,
}: {
  label: string;
  value: React.ReactNode;
  size?: "xl" | "m";
  meta?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", size === "m" && "py-2", className)}>
      <p className={cn("text-wl-fg-2", size === "xl" ? "type-body-m" : "type-body-s")}>{label}</p>
      <p className={cn("truncate text-wl-fg tabular-nums", size === "xl" ? "type-display-xl" : "type-display-m")}>{value}</p>
      {meta && <div className={cn("flex", size === "xl" && "pt-1")}>{meta}</div>}
    </div>
  );
}

/** Stat tile (Figma "Stat tile", no delta). */
export function StatTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-wl-lg border border-wl-line-subtle bg-wl-surface p-4">
      <p className="truncate type-body-s text-wl-fg-2">{label}</p>
      <p className="truncate type-num-l text-wl-fg">{value}</p>
    </div>
  );
}

/** Label/value rows inside a card (Figma "Details" / "Summary"). */
export function DetailRows({
  rows,
  className,
}: {
  rows: { label: string; value: React.ReactNode; tone?: "danger" | "success" }[];
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col rounded-wl-xl border border-wl-line-subtle bg-wl-surface px-4 py-1", className)}>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-3 border-b border-wl-line-subtle py-[13px] last:border-b-0">
          <span className="type-body-m text-wl-fg-2">{r.label}</span>
          <span
            className={cn(
              "truncate text-right type-label-l tabular-nums",
              r.tone === "danger" ? "text-wl-fg-danger" : r.tone === "success" ? "text-wl-fg-success" : "text-wl-fg"
            )}
          >
            {r.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Donut card (Figma "Donut card"): 140px ring with 2° gaps between
 * segments, centre shows the largest slice, legend on the right.
 */
export function DonutCard({
  title,
  total,
  segments,
}: {
  title: string;
  total: string;
  segments: { name: string; value: number; tone: Exclude<Tone, "neutral"> }[];
}) {
  const sum = segments.reduce((s, x) => s + x.value, 0);
  const sorted = [...segments].sort((a, b) => b.value - a.value);
  const top = sorted[0];
  const size = 140;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = segments.length > 1 ? (2 / 360) * c + stroke : 0; // round caps eat stroke/2 on each side
  let offset = 0;

  return (
    <div className="flex flex-col gap-4 rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5">
      <div className="flex items-center">
        <h2 className="min-w-0 flex-1 type-h3 text-wl-fg">{title}</h2>
        <span className="type-num-s text-wl-fg-2">{total}</span>
      </div>
      <div className="flex items-center gap-5">
        <div className="relative size-[140px] shrink-0">
          <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--wl-color-chart-track)" strokeWidth={stroke} />
            {sum > 0 &&
              segments.map((s) => {
                const len = (s.value / sum) * c;
                const dash = Math.max(0.001, len - gap);
                const el = (
                  <circle
                    key={s.name}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={toneChartVar(s.tone)}
                    strokeWidth={stroke}
                    strokeLinecap={segments.length > 1 ? "round" : "butt"}
                    strokeDasharray={`${dash} ${c - dash}`}
                    strokeDashoffset={-(offset + (segments.length > 1 ? stroke / 2 : 0))}
                    className="transition-[stroke-dasharray] duration-500"
                  />
                );
                offset += len;
                return el;
              })}
          </svg>
          {top && sum > 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="type-num-l text-wl-fg">{Math.round((top.value / sum) * 100)}%</span>
              <span className="type-caption text-wl-fg-2">{top.name}</span>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          {segments.map((s) => (
            <div key={s.name} className="flex items-center gap-2">
              <span className={cn("size-2.5 shrink-0 rounded-full", TONE_BG[s.tone])} />
              <span className="min-w-0 flex-1 truncate type-body-s text-wl-fg-2">{s.name}</span>
              <span className="shrink-0 type-label-s text-wl-fg">{sum > 0 ? Math.round((s.value / sum) * 100) : 0}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

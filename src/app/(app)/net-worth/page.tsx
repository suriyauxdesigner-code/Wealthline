"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BankIcon,
  BuildingsIcon,
  CarIcon,
  ChartLineIcon,
  CreditCardIcon,
  DiamondIcon,
  EyeIcon,
  EyeSlashIcon,
  HouseIcon,
  MoneyIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  TrendDownIcon,
  TrendUpIcon,
  type Icon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddOtherAssetDialog } from "@/components/add-other-asset-dialog";
import { Button } from "@/components/ui/button";
import { Card as DesktopCard, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/finance/empty-state";
import { AccountTile } from "@/components/finance/account-card";
import { PageHeader } from "@/components/layout/page-header";
import { MobileAddAccountSheet } from "@/components/mobile/add-account-sheet";
import {
  Badge,
  Card,
  CategoryIcon,
  IconButton,
  ListCard,
  ListRow,
  MobileScreen,
  SectionHeader,
  SegmentedControl,
  TopBarLarge,
} from "@/components/mobile/ui";
import { NetWorthChart } from "@/components/wealth/net-worth-chart";
import { useAppStore } from "@/lib/store";
import { formatINR } from "@/lib/calculations";
import { holdingsWithReturns } from "@/lib/investment-selectors";
import { calcNetWorthBreakdown, netWorthSeries, type NetWorthRange } from "@/lib/net-worth-selectors";
import type { OtherAsset } from "@/lib/types";
import { cn } from "@/lib/utils";

const LIABILITY_LABEL: Record<string, string> = {
  credit_card: "Credit cards",
  personal_loan: "Personal loans",
  vehicle_loan: "Vehicle loans",
  home_loan: "Home loans",
  education_loan: "Education loans",
  other: "Other debt",
};

const ASSET_ICON: Record<string, Icon> = {
  Cash: MoneyIcon,
  "Bank accounts": BankIcon,
  Investments: TrendUpIcon,
  Vehicles: CarIcon,
  Property: HouseIcon,
  "Other assets": DiamondIcon,
};

const OTHER_ASSET_ICON: Record<string, Icon> = {
  property: BuildingsIcon,
  vehicle: CarIcon,
  other: DiamondIcon,
};

const RANGE_OPTIONS: { value: NetWorthRange; label: string }[] = [
  { value: "1M", label: "1M" },
  { value: "6M", label: "6M" },
  { value: "1Y", label: "1Y" },
  { value: "All", label: "All" },
];

const RANGE_TITLE: Record<NetWorthRange, string> = {
  "1M": "Change this month",
  "6M": "Change in 6 months",
  "1Y": "Change this year",
  All: "Change since you started",
};

const HIDDEN = "₹ • • • • •";

function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

function signedINR(value: number, compact = false) {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatINR(Math.abs(value), { compact })}`;
}

function changeOf(series: { value: number }[]) {
  const first = series[0]?.value ?? 0;
  const last = series[series.length - 1]?.value ?? 0;
  const change = last - first;
  const pct = first > 0 ? (change / first) * 100 : null;
  return { change, pct };
}

function pctLabel(pct: number) {
  return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct).toFixed(1)}%`;
}

export default function NetWorthPage() {
  const accounts = useAppStore((s) => s.accounts);
  const liabilities = useAppStore((s) => s.liabilities);
  const otherAssets = useAppStore((s) => s.otherAssets);
  const investments = useAppStore((s) => s.investments);
  const transactions = useAppStore((s) => s.transactions);
  const usdInrRate = useAppStore((s) => s.usdInrRate);
  const deleteOtherAsset = useAppStore((s) => s.deleteOtherAsset);
  const [editingAsset, setEditingAsset] = React.useState<OtherAsset | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const [range, setRange] = React.useState<NetWorthRange>("1Y");

  const breakdown = calcNetWorthBreakdown(accounts, liabilities, otherAssets);
  const assetRows = [
    { label: "Cash", value: breakdown.cash },
    { label: "Bank accounts", value: breakdown.bank },
    { label: "Investments", value: breakdown.investments },
    { label: "Vehicles", value: breakdown.vehicles },
    { label: "Property", value: breakdown.property },
    { label: "Other assets", value: breakdown.otherAssetsTotal },
  ].filter((r) => r.value > 0);

  const liabilityTotals = new Map<string, number>();
  for (const l of liabilities) {
    liabilityTotals.set(l.type, (liabilityTotals.get(l.type) ?? 0) + l.outstanding);
  }
  const liabilityRows = Array.from(liabilityTotals.entries()).map(([type, value]) => ({
    label: LIABILITY_LABEL[type] ?? type,
    value,
  }));

  // ── Mobile (Figma "Wealth" 38:1146) ────────────────────────────────────
  const yearSeries = React.useMemo(
    () => netWorthSeries(breakdown.netWorth, transactions, "1Y"),
    [breakdown.netWorth, transactions]
  );
  const rangeSeries = React.useMemo(
    () => (range === "1Y" ? yearSeries : netWorthSeries(breakdown.netWorth, transactions, range)),
    [range, yearSeries, breakdown.netWorth, transactions]
  );
  const yearChange = changeOf(yearSeries);
  const rangeChange = changeOf(rangeSeries);

  const cashBankAccounts = accounts.filter((a) => a.group === "cash" || a.group === "bank");
  const holdings = holdingsWithReturns(investments, usdInrRate);
  const totalGain = holdings.reduce((s, h) => s + h.gain, 0);
  const otherAssetsValue = breakdown.vehicles + breakdown.property + breakdown.otherAssetsTotal;
  const vehicleCount = otherAssets.filter((o) => o.category === "vehicle").length;
  const propertyCount = otherAssets.filter((o) => o.category === "property").length;
  const miscCount = otherAssets.filter((o) => o.category === "other").length;
  const cardCount = liabilities.filter((l) => l.type === "credit_card").length;
  const loanCount = liabilities.length - cardCount;

  const money = (v: number) => (hidden ? HIDDEN : formatINR(v));

  const breakdownRows = [
    {
      title: "Cash & bank",
      subtitle: cashBankAccounts.length ? plural(cashBankAccounts.length, "account") : "No accounts yet",
      value: money(breakdown.cash + breakdown.bank),
      icon: BankIcon,
      tone: "neutral" as const,
      href: "/accounts",
    },
    {
      title: "Investments",
      subtitle: holdings.length
        ? `${plural(holdings.length, "holding")} · ${hidden ? "returns hidden" : `${signedINR(totalGain, true)} returns`}`
        : "No holdings yet",
      value: money(breakdown.investments),
      icon: TrendUpIcon,
      tone: "violet" as const,
      href: "/investments",
    },
    {
      title: "Other assets",
      subtitle:
        [
          vehicleCount ? plural(vehicleCount, "vehicle") : null,
          propertyCount ? plural(propertyCount, "property", "properties") : null,
          miscCount ? `${miscCount} other` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Property, vehicles and more",
      value: money(otherAssetsValue),
      icon: CarIcon,
      tone: "blue" as const,
      href: "/other-assets",
    },
    {
      title: "Debts",
      subtitle:
        [cardCount ? plural(cardCount, "card") : null, loanCount ? plural(loanCount, "loan") : null].filter(Boolean).join(" · ") ||
        "Nothing owed",
      value: hidden ? HIDDEN : breakdown.totalLiabilities > 0 ? `−${formatINR(breakdown.totalLiabilities)}` : formatINR(0),
      danger: breakdown.totalLiabilities > 0 && !hidden,
      icon: CreditCardIcon,
      tone: "pink" as const,
      href: "/debts",
    },
  ];

  const stackTotal = breakdown.totalAssets + breakdown.totalLiabilities;
  const stack = [
    { label: "Cash", value: breakdown.cash + breakdown.bank, className: "bg-wl-chart-2" },
    { label: "Investments", value: breakdown.investments, className: "bg-wl-chart-1" },
    { label: "Assets", value: otherAssetsValue, className: "bg-wl-chart-3" },
    { label: "Debt", value: breakdown.totalLiabilities, className: "bg-wl-danger" },
  ];
  const debtRatio = breakdown.totalAssets > 0 ? Math.round((breakdown.totalLiabilities / breakdown.totalAssets) * 100) : null;

  const tileAccounts = accounts.filter((a) => a.group !== "credit");

  return (
    <>
      <MobileScreen backdrop>
        <TopBarLarge
          title="Wealth"
          eyebrow="What you own and owe"
          actions={<IconButton icon={PlusIcon} weight="bold" label="Add to Wealth" onClick={() => setAddOpen(true)} />}
        />

        <Reveal as="div" targets="children" className="flex flex-col gap-3">
          {/* Balance hero */}
          <div className="flex flex-col gap-4 py-2">
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 type-body-m text-wl-fg-2">Net worth</p>
              <button
                type="button"
                onClick={() => setHidden((h) => !h)}
                aria-label={hidden ? "Show amounts" : "Hide amounts"}
                aria-pressed={hidden}
                className="shrink-0 text-wl-fg-2 transition-transform active:scale-90"
              >
                {hidden ? <EyeSlashIcon className="size-5" weight="fill" /> : <EyeIcon className="size-5" weight="fill" />}
              </button>
            </div>
            <p className={cn("type-display-xl tabular-nums", breakdown.netWorth < 0 && !hidden ? "text-wl-fg-danger" : "text-wl-fg")}>
              {hidden ? HIDDEN : `${breakdown.netWorth < 0 ? "−" : ""}${formatINR(Math.abs(breakdown.netWorth))}`}
            </p>
            {yearChange.change !== 0 && !hidden && (
              <Badge
                tone={yearChange.change > 0 ? "success" : "danger"}
                icon={yearChange.change > 0 ? TrendUpIcon : TrendDownIcon}
                className="self-start"
              >
                {yearChange.pct !== null ? pctLabel(yearChange.pct) : signedINR(yearChange.change, true)} · last 12 months
              </Badge>
            )}
          </div>

          {/* Line chart card */}
          <Card className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="truncate type-body-s text-wl-fg-2">{RANGE_TITLE[range]}</p>
                <p className="truncate type-display-m text-wl-fg tabular-nums">{hidden ? HIDDEN : signedINR(rangeChange.change)}</p>
              </div>
              {rangeChange.pct !== null && rangeChange.change !== 0 && !hidden && (
                <Badge
                  tone={rangeChange.change > 0 ? "success" : "danger"}
                  icon={rangeChange.change > 0 ? TrendUpIcon : TrendDownIcon}
                >
                  {pctLabel(rangeChange.pct)} {range}
                </Badge>
              )}
            </div>
            <NetWorthChart data={rangeSeries} range={range} />
            <SegmentedControl options={RANGE_OPTIONS} value={range} onChange={setRange} />
          </Card>

          {/* Breakdown */}
          <ListCard>
            {breakdownRows.map((r) => (
              <ListRow
                key={r.title}
                href={r.href}
                leading={<CategoryIcon icon={r.icon} tone={r.tone} />}
                title={r.title}
                subtitle={r.subtitle}
                value={<span className={cn(r.danger && "text-wl-fg-danger")}>{r.value}</span>}
              />
            ))}
          </ListCard>

          {/* Account tiles (Figma "Account tile" 14:435) */}
          {tileAccounts.length > 0 && (
            <div className="flex flex-col gap-3">
              <SectionHeader title="Accounts" actionLabel="See all" href="/accounts" />
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
                {tileAccounts.map((a) => (
                  <AccountTile key={a.id} account={a} />
                ))}
              </div>
            </div>
          )}

          {/* Assets vs debt */}
          {stackTotal > 0 && (
            <Card className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <p className="type-h3 text-wl-fg">Assets vs debt</p>
                {debtRatio !== null && <p className="type-body-s text-wl-fg-2">{debtRatio}% debt ratio</p>}
              </div>
              <div className="flex h-3 w-full gap-[3px] overflow-hidden rounded-wl-xs">
                {stack
                  .filter((s) => s.value > 0)
                  .map((s) => (
                    <div
                      key={s.label}
                      className={cn("h-full transition-[width] duration-500", s.className)}
                      style={{ width: `${(s.value / stackTotal) * 100}%` }}
                    />
                  ))}
              </div>
              <div className="flex flex-wrap gap-x-3.5 gap-y-1">
                {stack.map((s) => (
                  <div key={s.label} className="flex items-center gap-1.5">
                    <span className={cn("size-2.5 rounded-full", s.className)} />
                    <span className="type-body-s text-wl-fg-2">{s.label}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </Reveal>
      </MobileScreen>

      {addOpen && <MobileAddAccountSheet open={addOpen} onOpenChange={setAddOpen} />}

      <div className="hidden space-y-6 lg:block">
        <PageHeader title="Net worth" description="Assets − Liabilities = Net Worth" actions={<AddOtherAssetDialog />} />

        <section className="bg-hero relative overflow-hidden rounded-3xl p-8 text-white">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid gap-8 xl:grid-cols-[1.2fr_1fr] xl:items-end">
            <div>
              <p className="text-sm font-medium text-white/75">Total net worth</p>
              <p className="mt-1 text-[52px] font-semibold leading-[60px] tracking-[-2px] tabular-nums">
                {breakdown.netWorth < 0 ? "−" : ""}
                {formatINR(Math.abs(breakdown.netWorth))}
              </p>
              <p className="mt-2 text-sm text-white/75">What you own minus what you owe</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Total assets", value: formatINR(breakdown.totalAssets, { compact: true }), icon: TrendUpIcon },
                { label: "Total liabilities", value: formatINR(breakdown.totalLiabilities, { compact: true }), icon: CreditCardIcon },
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

        <DesktopCard>
          <CardHeader>
            <CardTitle>Net worth growth</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={ChartLineIcon}
              title="History will build up over time"
              description="Net worth trends need more than one snapshot — check back after using Wealthline for a while."
              className="py-20"
            />
          </CardContent>
        </DesktopCard>

        <div className="grid gap-6 lg:grid-cols-2">
          <DesktopCard>
            <CardHeader>
              <CardTitle>Assets</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {assetRows.length === 0 ? (
                <p className="text-sm text-muted-foreground">No assets yet — add an account or asset to see it here.</p>
              ) : (
                assetRows.map((r) => (
                  <Row
                    key={r.label}
                    label={r.label}
                    icon={ASSET_ICON[r.label] ?? DiamondIcon}
                    value={r.value}
                    total={breakdown.totalAssets}
                    color="var(--positive)"
                  />
                ))
              )}
              <div className="flex items-center justify-between border-t border-border/70 pt-3 text-sm font-semibold">
                <span>Total assets</span>
                <span className="tabular-nums">{formatINR(breakdown.totalAssets)}</span>
              </div>
            </CardContent>
          </DesktopCard>

          <DesktopCard>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Liabilities</CardTitle>
              <Link href="/debts" className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Manage debts <ArrowRightIcon className="size-3" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {liabilityRows.length === 0 ? (
                <p className="text-sm text-muted-foreground">No liabilities yet — nothing counting against your net worth.</p>
              ) : (
                liabilityRows.map((r) => (
                  <Row key={r.label} label={r.label} value={r.value} total={breakdown.totalLiabilities} color="var(--negative)" />
                ))
              )}
              <div className="flex items-center justify-between border-t border-border/70 pt-3 text-sm font-semibold">
                <span>Total liabilities</span>
                <span className="tabular-nums">{formatINR(breakdown.totalLiabilities)}</span>
              </div>
            </CardContent>
          </DesktopCard>
        </div>

        <DesktopCard>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Manage other assets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {otherAssets.length === 0 ? (
              <EmptyState
                icon={DiamondIcon}
                title="No other assets yet"
                description="Add property, vehicles or anything else of value to include it in your net worth."
                action={<AddOtherAssetDialog />}
                className="py-10"
              />
            ) : (
              otherAssets.map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:bg-muted/60">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                    {React.createElement(OTHER_ASSET_ICON[o.category] ?? DiamondIcon, { className: "size-[18px]" })}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{o.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{o.category}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="mr-1 text-sm font-semibold tabular-nums">{formatINR(o.value, { compact: true })}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground"
                      aria-label={`Edit ${o.name}`}
                      onClick={() => setEditingAsset(o)}
                    >
                      <PencilSimpleIcon className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-negative"
                      aria-label={`Delete ${o.name}`}
                      onClick={() => {
                        deleteOtherAsset(o.id);
                        toast.success("Asset removed");
                      }}
                    >
                      <TrashIcon className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </DesktopCard>
      </div>

      {editingAsset && (
        <AddOtherAssetDialog
          trigger={null}
          editAsset={editingAsset}
          open={!!editingAsset}
          onOpenChange={(v) => !v && setEditingAsset(null)}
        />
      )}
    </>
  );
}

function Row({ label, value, total, color, icon: RowIcon }: { label: string; value: number; total: number; color: string; icon?: Icon }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-muted-foreground">
          {RowIcon && <RowIcon className="size-4" />}
          {label}
        </span>
        <span className="font-semibold tabular-nums">{formatINR(value, { compact: true })}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

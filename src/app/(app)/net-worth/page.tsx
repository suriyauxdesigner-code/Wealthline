"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Building2,
  Car,
  CreditCard,
  Gem,
  Home,
  Landmark,
  LineChart,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AddOtherAssetDialog } from "@/components/add-other-asset-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/finance/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { MobileCard, MobileIconBubble, MobilePage, MobileSectionHeader, MobileStat } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { formatINR } from "@/lib/calculations";
import { calcNetWorthBreakdown } from "@/lib/net-worth-selectors";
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

const ASSET_ICON: Record<string, LucideIcon> = {
  Cash: Banknote,
  "Bank accounts": Landmark,
  Investments: TrendingUp,
  Vehicles: Car,
  Property: Home,
  "Other assets": Gem,
};

const OTHER_ASSET_ICON: Record<string, LucideIcon> = {
  property: Building2,
  vehicle: Car,
  other: Gem,
};

export default function NetWorthPage() {
  const { accounts, liabilities, otherAssets, deleteOtherAsset } = useAppStore();
  const [editingAsset, setEditingAsset] = React.useState<OtherAsset | null>(null);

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

  return (
    <>
      <MobilePage
        title="Net worth"
        subtitle="Assets minus outstanding debt"
        action={
          <AddOtherAssetDialog
            trigger={
              <button
                type="button"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-wl-ink text-white transition-transform active:scale-95"
              >
                <Plus className="size-5" strokeWidth={1.9} />
                <span className="sr-only">Add asset</span>
              </button>
            }
          />
        }
      >
        <MobileCard>
          <MobileStat
            label="Your net worth"
            value={
              <span className={cn(breakdown.netWorth < 0 && "text-wl-error")}>
                {breakdown.netWorth < 0 ? "−" : ""}
                {formatINR(Math.abs(breakdown.netWorth))}
              </span>
            }
          />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-wl-chip p-3">
              <p className="text-[12px] font-medium text-wl-muted">Assets</p>
              <p className="mt-0.5 text-[16px] font-semibold tabular-nums">{formatINR(breakdown.totalAssets, { compact: true })}</p>
            </div>
            <div className="rounded-2xl bg-wl-chip p-3">
              <p className="text-[12px] font-medium text-wl-muted">Liabilities</p>
              <p className="mt-0.5 text-[16px] font-semibold tabular-nums">{formatINR(breakdown.totalLiabilities, { compact: true })}</p>
            </div>
          </div>
        </MobileCard>

        <div className="flex flex-col gap-3">
          <MobileSectionHeader title="Assets" />
          <MobileCard className="py-1">
            {assetRows.length === 0 ? (
              <p className="py-6 text-center text-[14px] font-medium text-wl-muted">
                No assets yet — add an account or asset to see it here.
              </p>
            ) : (
              <div className="divide-y divide-wl-border">
                {assetRows.map((r) => (
                  <div key={r.label} className="flex items-center gap-3 py-3">
                    <MobileIconBubble icon={ASSET_ICON[r.label] ?? Gem} />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{r.label}</span>
                    <span className="shrink-0 text-[15px] font-semibold tabular-nums">{formatINR(r.value)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between py-4">
                  <span className="text-[14px] font-medium text-wl-muted">Total assets</span>
                  <span className="text-[15px] font-semibold tabular-nums">{formatINR(breakdown.totalAssets)}</span>
                </div>
              </div>
            )}
          </MobileCard>
        </div>

        <div className="flex flex-col gap-3">
          <MobileSectionHeader title="Liabilities" actionLabel="View debts" href="/debts" />
          <MobileCard className="py-1">
            {liabilityRows.length === 0 ? (
              <p className="py-6 text-center text-[14px] font-medium text-wl-muted">
                No liabilities — nothing counting against your net worth.
              </p>
            ) : (
              <div className="divide-y divide-wl-border">
                {liabilityRows.map((r) => (
                  <div key={r.label} className="flex items-center gap-3 py-3">
                    <MobileIconBubble icon={CreditCard} />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{r.label}</span>
                    <span className="shrink-0 text-[15px] font-semibold tabular-nums">{formatINR(r.value)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between py-4">
                  <span className="text-[14px] font-medium text-wl-muted">Total liabilities</span>
                  <span className="text-[15px] font-semibold tabular-nums">{formatINR(breakdown.totalLiabilities)}</span>
                </div>
              </div>
            )}
          </MobileCard>
        </div>

        {otherAssets.length > 0 && (
          <div className="flex flex-col gap-3">
            <MobileSectionHeader title="Other assets" />
            <MobileCard className="py-1">
              <div className="divide-y divide-wl-border">
                {otherAssets.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setEditingAsset(o)}
                    aria-label={`Edit ${o.name}`}
                    className="flex w-full items-center gap-3 py-3 text-left"
                  >
                    <MobileIconBubble icon={OTHER_ASSET_ICON[o.category] ?? Gem} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold">{o.name}</p>
                      <p className="text-[13px] font-medium capitalize text-wl-muted">{o.category}</p>
                    </div>
                    <span className="shrink-0 text-[15px] font-semibold tabular-nums">{formatINR(o.value)}</span>
                  </button>
                ))}
              </div>
            </MobileCard>
          </div>
        )}

        <MobileCard className="flex items-start gap-3">
          <MobileIconBubble icon={LineChart} className="bg-wl-brand-soft text-wl-brand" />
          <div>
            <p className="text-[15px] font-semibold">Your history starts here</p>
            <p className="mt-0.5 text-[13px] font-medium leading-5 text-wl-muted">
              Monthly snapshots will show how your net worth changes over time.
            </p>
          </div>
        </MobileCard>
      </MobilePage>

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
                { label: "Total assets", value: formatINR(breakdown.totalAssets, { compact: true }), icon: TrendingUp },
                { label: "Total liabilities", value: formatINR(breakdown.totalLiabilities, { compact: true }), icon: CreditCard },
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

      <Card>
        <CardHeader>
          <CardTitle>Net worth growth</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={LineChart}
            title="History will build up over time"
            description="Net worth trends need more than one snapshot — check back after using Wealthline for a while."
            className="py-20"
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Assets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {assetRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assets yet — add an account or asset to see it here.</p>
            ) : (
              assetRows.map((r) => (
                <Row key={r.label} label={r.label} value={r.value} total={breakdown.totalAssets} color="var(--positive)" />
              ))
            )}
            <div className="flex items-center justify-between border-t border-border/70 pt-3 text-sm font-semibold">
              <span>Total assets</span>
              <span className="tabular-nums">{formatINR(breakdown.totalAssets)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Liabilities</CardTitle>
            <Link href="/debts" className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              Manage debts <ArrowRight className="size-3" />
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
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Manage other assets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {otherAssets.length === 0 ? (
            <EmptyState
              icon={Gem}
              title="No other assets yet"
              description="Add property, vehicles or anything else of value to include it in your net worth."
              action={<AddOtherAssetDialog />}
              className="py-10"
            />
          ) : (
            otherAssets.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:bg-muted/60">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                  {React.createElement(OTHER_ASSET_ICON[o.category] ?? Gem, { className: "size-[18px]" })}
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
                    <Pencil className="size-3.5" />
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
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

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

function Row({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{formatINR(value, { compact: true })}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

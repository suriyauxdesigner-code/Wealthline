"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bitcoin,
  Briefcase,
  ChevronRight,
  Coins,
  FileText,
  Landmark,
  Layers,
  LineChart,
  MoreHorizontal,
  Pencil,
  PieChart,
  PiggyBank,
  Plus,
  TrendingUp,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddInvestmentDialog } from "@/components/add-investment-dialog";
import { MobileAddInvestmentSheet } from "@/components/mobile/add-investment-sheet";
import { MobileInvestmentContributionSheet } from "@/components/mobile/investment-contribution-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/finance/empty-state";
import { MetricCard } from "@/components/finance/metric-card";
import { AllocationDonut } from "@/components/finance/allocation-donut";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import {
  MobileCard,
  MobileEmpty,
  MobileIconBubble,
  MobileIconButton,
  MobilePage,
  MobilePrimaryButton,
  MobileSectionHeader,
  MobileStat,
} from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { formatCurrency, formatINR, formatPercent } from "@/lib/calculations";
import { allocationByGroup, ASSET_CLASS_LABEL, ASSET_GROUP, holdingsWithReturns } from "@/lib/investment-selectors";
import type { AssetClass } from "@/lib/types";
import { cn } from "@/lib/utils";

const GROUP_COLORS: Record<string, string> = {
  Equity: "var(--chart-1)",
  Debt: "var(--chart-6)",
  Gold: "var(--chart-3)",
  Crypto: "var(--chart-5)",
};

const ASSET_ICON: Record<AssetClass, LucideIcon> = {
  equity: TrendingUp,
  etf: Layers,
  mutual_fund: PieChart,
  gold: Coins,
  bonds: FileText,
  fd: Landmark,
  epf: Briefcase,
  ppf: PiggyBank,
  crypto: Bitcoin,
};

function signedINR(value: number, compact = false) {
  return `${value >= 0 ? "+" : "−"}${formatINR(Math.abs(value), { compact })}`;
}

export default function InvestmentsPage() {
  const { investments, deleteInvestment, usdInrRate } = useAppStore();
  const holdings = holdingsWithReturns(investments, usdInrRate);
  const [editing, setEditing] = React.useState<(typeof holdings)[number] | null>(null);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const [mobileContributeOpen, setMobileContributeOpen] = React.useState(false);
  const totalInvested = holdings.reduce((s, h) => s + h.invested, 0);
  const totalValue = holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalReturn = totalValue - totalInvested;
  const returnPct = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0;

  const allocation = allocationByGroup(holdings).map((g) => ({ ...g, color: GROUP_COLORS[g.name] ?? "var(--chart-9)" }));

  function removeHolding(id: string) {
    deleteInvestment(id);
    toast.success("Investment removed");
  }

  return (
    <>
      <MobilePage
        title="Investments"
        subtitle={
          holdings.length > 0
            ? `${holdings.length} holding${holdings.length === 1 ? "" : "s"} · Updated just now`
            : "Track your portfolio in one place"
        }
        action={<MobileIconButton icon={Plus} variant="dark" label="Add investment" onClick={() => setMobileCreateOpen(true)} />}
      >
        {holdings.length === 0 ? (
          <MobileEmpty
            icon={TrendingUp}
            title="No investments yet"
            description="Add a stock, fund, FD or any other holding to start tracking your portfolio."
            action={
              <MobilePrimaryButton arrow onClick={() => setMobileCreateOpen(true)}>
                Add your first holding
              </MobilePrimaryButton>
            }
          />
        ) : (
          <>
            <MobileCard>
              <MobileStat
                label="Portfolio value"
                value={formatINR(totalValue)}
                caption={
                  <span className={cn("font-semibold", totalReturn >= 0 ? "text-wl-positive" : "text-wl-error")}>
                    {signedINR(totalReturn)} ({totalReturn >= 0 ? "+" : "−"}
                    {formatPercent(Math.abs(returnPct), 1)}) all time
                  </span>
                }
              />

              {allocation.length > 0 && totalValue > 0 && (
                <div className="mt-5">
                  <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full">
                    {allocation.map((g) => (
                      <div
                        key={g.name}
                        className="h-full rounded-full"
                        style={{ width: `${(g.value / totalValue) * 100}%`, backgroundColor: g.color }}
                      />
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                    {allocation.map((g) => (
                      <span key={g.name} className="flex items-center gap-1.5 text-[12px] font-medium text-wl-muted">
                        <span className="size-2 rounded-full" style={{ backgroundColor: g.color }} />
                        {g.name} {formatPercent((g.value / totalValue) * 100, 0)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-wl-chip p-3.5">
                  <p className="text-[12px] font-medium text-wl-muted">Invested</p>
                  <p className="mt-0.5 text-[16px] font-semibold tabular-nums">{formatINR(totalInvested)}</p>
                </div>
                <div className="rounded-2xl bg-wl-chip p-3.5">
                  <p className="text-[12px] font-medium text-wl-muted">Returns</p>
                  <p className={cn("mt-0.5 text-[16px] font-semibold tabular-nums", totalReturn >= 0 ? "text-wl-positive" : "text-wl-error")}>
                    {signedINR(totalReturn)}
                  </p>
                </div>
              </div>
            </MobileCard>

            <div className="flex flex-col gap-3">
              <MobileSectionHeader title="Holdings" />
              <MobileCard className="py-1">
                <Reveal as="div" targets="children" className="divide-y divide-wl-border">
                  {holdings.map((h) => (
                    <Link key={h.id} href={`/investments/${h.id}`} className="flex min-h-[68px] items-center gap-3 py-3">
                      <MobileIconBubble icon={ASSET_ICON[h.assetClass]} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-wl-ink">{h.name}</p>
                        <p className="truncate text-[13px] font-medium text-wl-muted">{ASSET_CLASS_LABEL[h.assetClass]}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[15px] font-semibold tabular-nums text-wl-ink">{formatINR(h.currentValue)}</p>
                        <p className={cn("text-[12px] font-semibold tabular-nums", h.gain >= 0 ? "text-wl-positive" : "text-wl-error")}>
                          {signedINR(h.gain)} ({formatPercent(h.returnPct, 1)})
                        </p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-wl-muted" />
                    </Link>
                  ))}
                </Reveal>
              </MobileCard>
            </div>

            <MobilePrimaryButton onClick={() => setMobileContributeOpen(true)}>
              <Plus className="size-4" /> Record contribution
            </MobilePrimaryButton>
            <p className="text-center text-[12px] font-medium text-wl-muted">Values are based on your latest recorded prices.</p>
          </>
        )}
      </MobilePage>

      {mobileCreateOpen && <MobileAddInvestmentSheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} />}
      {mobileContributeOpen && <MobileInvestmentContributionSheet open={mobileContributeOpen} onOpenChange={setMobileContributeOpen} />}

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Investments"
          description="Portfolio across equity, debt, gold and crypto"
          actions={
            <AddInvestmentDialog
              trigger={
                <Button>
                  <Plus /> Add investment
                </Button>
              }
            />
          }
        />

        <section className="bg-hero relative overflow-hidden rounded-3xl p-8 text-white">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid gap-8 xl:grid-cols-[1.2fr_1fr] xl:items-end">
            <div>
              <p className="text-sm font-medium text-white/75">Portfolio value</p>
              <p className="mt-1 text-[52px] font-semibold leading-[60px] tracking-[-2px] tabular-nums">{formatINR(totalValue)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
                <span className="rounded-full bg-white/15 px-3 py-1 tabular-nums">
                  {signedINR(totalReturn)} · {formatPercent(returnPct, 1)}
                </span>
                <span className="font-medium text-white/75">all-time return on {formatINR(totalInvested)} invested</span>
              </div>
            </div>
            {allocation.length > 0 && totalValue > 0 && (
              <div className="rounded-2xl bg-white/12 p-5 backdrop-blur">
                <p className="text-xs font-medium text-white/75">Allocation</p>
                <div className="mt-3 flex h-2.5 w-full gap-1 overflow-hidden rounded-full">
                  {allocation.map((g, i) => (
                    <div
                      key={g.name}
                      className="h-full rounded-full bg-white"
                      style={{ width: `${(g.value / totalValue) * 100}%`, opacity: Math.max(0.3, 1 - i * 0.22) }}
                    />
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                  {allocation.map((g) => (
                    <span key={g.name} className="text-xs font-medium text-white/85 tabular-nums">
                      {g.name} {formatPercent((g.value / totalValue) * 100, 0)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <StatStrip>
          <MetricCard label="Invested" value={formatINR(totalInvested)} size="lg" />
          <MetricCard label="Total returns" value={signedINR(totalReturn)} size="lg" />
          <MetricCard label="Return" value={formatPercent(returnPct, 1)} size="lg" />
          <MetricCard label="Holdings" value={String(holdings.length)} size="lg" />
        </StatStrip>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Portfolio value over time</CardTitle>
            </CardHeader>
            <CardContent>
              <EmptyState
                icon={LineChart}
                title="History will build up over time"
                description="Portfolio trends need more than one snapshot — check back after using Wealthline for a while."
                className="py-16"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Asset allocation</CardTitle>
            </CardHeader>
            <CardContent>
              {allocation.length > 0 ? (
                <AllocationDonut data={allocation} centerLabel="Total" centerValue={formatINR(totalValue, { compact: true })} size={160} />
              ) : (
                <EmptyState icon={PieChart} title="Nothing to allocate yet" description="Your mix appears once you add a holding." className="py-12" />
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="gap-0 py-0">
          <CardHeader className="flex-row items-center justify-between py-5">
            <CardTitle className="text-base font-semibold">Holdings</CardTitle>
            {holdings.length > 0 && (
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{holdings.length} assets</span>
            )}
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {holdings.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No investments yet"
                description="Add a holding to start tracking your portfolio."
                action={
                  <AddInvestmentDialog
                    trigger={
                      <Button>
                        <Plus /> Add your first holding
                      </Button>
                    }
                  />
                }
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6">Name</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Avg. cost</TableHead>
                    <TableHead className="text-right">LTP</TableHead>
                    <TableHead className="text-right">Current value</TableHead>
                    <TableHead className="text-right">Gain / Loss</TableHead>
                    <TableHead className="w-14 pr-6" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {holdings.map((h) => {
                    const Icon = ASSET_ICON[h.assetClass];
                    return (
                      <TableRow key={h.id}>
                        <TableCell className="py-3 pl-6">
                          <Link href={`/investments/${h.id}`} className="group flex items-center gap-3">
                            <span
                              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted"
                              style={{ color: GROUP_COLORS[ASSET_GROUP[h.assetClass]] }}
                            >
                              <Icon className="size-[18px]" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate font-semibold group-hover:underline">{h.name}</span>
                              <span className="block text-xs text-muted-foreground">{ASSET_CLASS_LABEL[h.assetClass]}</span>
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {h.quantity < 1 ? h.quantity.toFixed(4) : h.quantity.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {formatCurrency(h.averageCost, h.currency, { decimals: 4 })}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {formatCurrency(h.currentPrice, h.currency, { decimals: 4 })}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{formatINR(h.currentValue, { compact: true })}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          <span className={cn("block font-medium", h.gain >= 0 ? "text-positive" : "text-negative")}>
                            {h.gain >= 0 ? "+" : ""}
                            {formatINR(h.gain, { compact: true })}
                          </span>
                          <span className={cn("block text-xs", h.returnPct >= 0 ? "text-positive" : "text-negative")}>
                            {formatPercent(h.returnPct, 1)}
                          </span>
                        </TableCell>
                        <TableCell className="pr-6">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-9" aria-label={`Actions for ${h.name}`}>
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditing(h)}>
                                <Pencil /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem variant="destructive" onClick={() => removeHolding(h.id)}>
                                <Trash2 /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {editing && (
          <AddInvestmentDialog
            trigger={null}
            editInvestment={editing}
            open={!!editing}
            onOpenChange={(v) => !v && setEditing(null)}
          />
        )}
      </div>
    </>
  );
}

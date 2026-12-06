"use client";

import * as React from "react";
import Link from "next/link";
import {
  BankIcon,
  BriefcaseIcon,
  ChartLineIcon,
  ChartPieSliceIcon,
  CoinsIcon,
  CurrencyBtcIcon,
  DotsThreeIcon,
  FileTextIcon,
  PencilSimpleIcon,
  PiggyBankIcon,
  PlusIcon,
  StackIcon,
  TrashIcon,
  TrendDownIcon,
  TrendUpIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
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
  Badge,
  Button as WlButton,
  CategoryIcon,
  EmptyState as WlEmptyState,
  IconButton,
  ListCard,
  ListRow,
  MobileScreen,
  SectionHeader,
  TopBarTitle,
} from "@/components/mobile/ui";
import {
  AmountHeader,
  ASSET_BUCKET,
  ASSET_CLASS_SHORT,
  ASSET_ICON,
  assetTone,
  BUCKET_TONE,
  DonutCard,
  StatTile,
  type AllocationBucket,
} from "@/components/wealth-investments/shared";
import { useAppStore } from "@/lib/store";
import { formatCurrency, formatINR, formatPercent } from "@/lib/calculations";
import { allocationByGroup, ASSET_CLASS_LABEL, ASSET_GROUP, holdingsWithReturns, isUnitBasedAssetClass } from "@/lib/investment-selectors";
import { getCurrentMonthKey, isInMonth } from "@/lib/selectors";
import * as investmentsRepo from "@/lib/repositories/investments";
import * as exchangeRatesRepo from "@/lib/repositories/exchange-rates";
import type { AssetClass } from "@/lib/types";
import { cn } from "@/lib/utils";

const GROUP_COLORS: Record<string, string> = {
  Equity: "var(--chart-1)",
  Debt: "var(--chart-6)",
  Gold: "var(--chart-3)",
  Crypto: "var(--chart-5)",
};

const DESKTOP_ASSET_ICON: Record<AssetClass, PhosphorIcon> = {
  equity: TrendUpIcon,
  etf: StackIcon,
  mutual_fund: ChartPieSliceIcon,
  gold: CoinsIcon,
  bonds: FileTextIcon,
  fd: BankIcon,
  epf: BriefcaseIcon,
  ppf: PiggyBankIcon,
  crypto: CurrencyBtcIcon,
};

function signedINR(value: number, compact = false) {
  return `${value >= 0 ? "+" : "−"}${formatINR(Math.abs(value), { compact })}`;
}

/**
 * The store's init() swallows load errors (toast only) and leaves
 * dataLoaded false. This screen surfaces that as the Figma
 * "Investments · Error" state and retries the two feeds it depends on —
 * holdings and the live USD/INR rate — without a full reload.
 */
function useInvestmentsLoadState() {
  const dataLoaded = useAppStore((s) => s.dataLoaded);
  const [failed, setFailed] = React.useState(false);
  const [retrying, setRetrying] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    useAppStore
      .getState()
      .init()
      .then(() => {
        if (!cancelled && !useAppStore.getState().dataLoaded) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function retry() {
    setRetrying(true);
    try {
      const [investments, usdInrRate] = await Promise.all([investmentsRepo.listInvestments(), exchangeRatesRepo.getUsdInrRate()]);
      useAppStore.setState({ investments, usdInrRate });
      setFailed(false);
    } catch {
      toast.error("Still couldn't load your investments");
    } finally {
      setRetrying(false);
    }
  }

  return { loading: !dataLoaded && !failed, failed: failed && !dataLoaded, retrying, retry };
}

export default function InvestmentsPage() {
  const { investments, deleteInvestment, usdInrRate, transactions } = useAppStore();
  const holdings = holdingsWithReturns(investments, usdInrRate);
  const [editing, setEditing] = React.useState<(typeof holdings)[number] | null>(null);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const [mobileContributeOpen, setMobileContributeOpen] = React.useState(false);
  const load = useInvestmentsLoadState();
  const totalInvested = holdings.reduce((s, h) => s + h.invested, 0);
  const totalValue = holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalReturn = totalValue - totalInvested;
  const returnPct = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0;

  const allocation = allocationByGroup(holdings).map((g) => ({ ...g, color: GROUP_COLORS[g.name] ?? "var(--chart-9)" }));

  // Mobile donut buckets follow the Figma legend (Mutual funds / Stocks / Retirement / Gold …).
  const bucketTotals = new Map<AllocationBucket, number>();
  for (const h of holdings) bucketTotals.set(ASSET_BUCKET[h.assetClass], (bucketTotals.get(ASSET_BUCKET[h.assetClass]) ?? 0) + h.currentValue);
  const buckets = Array.from(bucketTotals.entries())
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value, tone: BUCKET_TONE[name] }));

  const monthKey = getCurrentMonthKey();
  const investedThisMonth = transactions.filter((t) => t.type === "investment" && isInMonth(t, monthKey)).reduce((s, t) => s + t.amount, 0);
  const hasValueBased = investments.some((i) => !isUnitBasedAssetClass(i.assetClass));

  function removeHolding(id: string) {
    deleteInvestment(id);
    toast.success("Investment removed");
  }

  return (
    <>
      <MobileScreen>
        <TopBarTitle
          title="Investments"
          backHref="/net-worth"
          action={<IconButton icon={PlusIcon} weight="bold" label="Add investment" onClick={() => setMobileCreateOpen(true)} />}
        />

        {load.failed ? (
          <WlEmptyState
            icon={ChartPieSliceIcon}
            title="Couldn’t load your investments"
            description="The price feed didn’t respond. Your holdings are safe — try again in a moment."
            actionLabel={load.retrying ? "Trying…" : "Try again"}
            onAction={load.retrying ? undefined : load.retry}
          />
        ) : load.loading ? (
          <div className="flex flex-col gap-3" aria-busy>
            <div className="h-[108px] animate-pulse rounded-wl-lg bg-wl-surface" />
            <div className="h-[222px] animate-pulse rounded-wl-xl bg-wl-surface" />
          </div>
        ) : holdings.length === 0 ? (
          <WlEmptyState
            icon={TrendUpIcon}
            title="No investments yet"
            description="Add a stock, fund, FD or any other holding to start tracking your portfolio."
            actionLabel="Add your first holding"
            onAction={() => setMobileCreateOpen(true)}
          />
        ) : (
          <>
            <AmountHeader
              label="Portfolio value"
              value={formatINR(totalValue)}
              meta={
                <Badge tone={totalReturn >= 0 ? "success" : "danger"} icon={totalReturn >= 0 ? TrendUpIcon : TrendDownIcon}>
                  {signedINR(totalReturn)} · {formatPercent(Math.abs(returnPct), 1)} all time
                </Badge>
              }
            />

            <div className="flex gap-3">
              <StatTile label="Invested" value={formatINR(totalInvested, { compact: true })} />
              <StatTile label="Invested this month" value={formatINR(investedThisMonth, { compact: true })} />
            </div>

            {buckets.length > 0 && <DonutCard title="Allocation" total={formatINR(totalValue, { compact: true })} segments={buckets} />}

            <SectionHeader title="Holdings" actionLabel="+ Add" onAction={() => setMobileCreateOpen(true)} />
            <ListCard>
              <Reveal as="div" targets="children" className="flex flex-col">
                {holdings.map((h) => (
                  <ListRow
                    key={h.id}
                    href={`/investments/${h.id}`}
                    leading={<CategoryIcon icon={ASSET_ICON[h.assetClass]} tone={assetTone(h.assetClass)} />}
                    title={h.name}
                    subtitle={[ASSET_CLASS_SHORT[h.assetClass], h.currency !== "INR" ? h.currency : null, h.gain !== 0 ? signedINR(h.gain) : null]
                      .filter(Boolean)
                      .join(" · ")}
                    value={formatINR(h.currentValue)}
                  />
                ))}
              </Reveal>
            </ListCard>

            {hasValueBased && (
              <WlButton variant="tertiary" fullWidth leadingIcon={PlusIcon} onClick={() => setMobileContributeOpen(true)}>
                Record contribution
              </WlButton>
            )}
          </>
        )}
      </MobileScreen>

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
                  <PlusIcon /> Add investment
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
                icon={ChartLineIcon}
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
                <EmptyState icon={ChartPieSliceIcon} title="Nothing to allocate yet" description="Your mix appears once you add a holding." className="py-12" />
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
                icon={TrendUpIcon}
                title="No investments yet"
                description="Add a holding to start tracking your portfolio."
                action={
                  <AddInvestmentDialog
                    trigger={
                      <Button>
                        <PlusIcon /> Add your first holding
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
                    const Icon = DESKTOP_ASSET_ICON[h.assetClass];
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
                                <DotsThreeIcon className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditing(h)}>
                                <PencilSimpleIcon /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem variant="destructive" onClick={() => removeHolding(h.id)}>
                                <TrashIcon /> Delete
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

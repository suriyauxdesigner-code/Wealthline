"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Coins, History, Minus, MoreHorizontal, Pencil, Plus, Trash2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddInvestmentDialog } from "@/components/add-investment-dialog";
import { LogInvestmentTransactionDialog } from "@/components/log-investment-transaction-dialog";
import { MobileAddInvestmentSheet } from "@/components/mobile/add-investment-sheet";
import { MobileLogInvestmentTransactionSheet } from "@/components/mobile/log-investment-transaction-sheet";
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
import { calcCurrentValue, calcInvestedValue, calcReturnPct, convertToINR, formatCurrency, formatINR, formatPercent } from "@/lib/calculations";
import { ASSET_CLASS_LABEL, isUnitBasedAssetClass } from "@/lib/investment-selectors";
import * as investmentTransactionsRepo from "@/lib/repositories/investment-transactions";
import type { InvestmentTransaction } from "@/lib/types";
import { cn } from "@/lib/utils";

type InvestmentTransactionType = InvestmentTransaction["type"];

const TX_TYPE_LABEL: Record<InvestmentTransactionType, string> = {
  buy: "Buy",
  sell: "Sell",
  dividend: "Dividend",
};

const TX_TYPE_ICON: Record<InvestmentTransactionType, LucideIcon> = {
  buy: Plus,
  sell: Minus,
  dividend: Coins,
};

const TX_TYPE_TONE: Record<InvestmentTransactionType, string> = {
  buy: "bg-brand-soft text-brand",
  sell: "bg-muted text-foreground",
  dividend: "bg-positive/10 text-positive",
};

function formatUnits(q: number) {
  return q < 1 ? q.toFixed(4) : q.toLocaleString("en-IN");
}

export default function InvestmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const investments = useAppStore((s) => s.investments);
  const accounts = useAppStore((s) => s.accounts);
  const dataLoaded = useAppStore((s) => s.dataLoaded);
  const usdInrRate = useAppStore((s) => s.usdInrRate);
  const deleteInvestment = useAppStore((s) => s.deleteInvestment);
  const deleteInvestmentTransactionEntry = useAppStore((s) => s.deleteInvestmentTransactionEntry);

  const investment = investments.find((i) => i.id === id);
  const [transactions, setTransactions] = React.useState<InvestmentTransaction[] | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<InvestmentTransaction | null>(null);
  const [mobileEditing, setMobileEditing] = React.useState(false);
  const [mobileLogOpen, setMobileLogOpen] = React.useState(false);
  const [mobileEditingTx, setMobileEditingTx] = React.useState<InvestmentTransaction | null>(null);

  const refetchTransactions = React.useCallback(() => {
    investmentTransactionsRepo.listInvestmentTransactions(id).then(setTransactions);
  }, [id]);

  React.useEffect(() => {
    let cancelled = false;
    investmentTransactionsRepo.listInvestmentTransactions(id).then((rows) => {
      if (!cancelled) setTransactions(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!investment) {
    return (
      <>
        <MobilePage title={dataLoaded ? "Not found" : "Loading…"} backHref="/investments">
          <MobileEmpty
            icon={History}
            title={dataLoaded ? "Investment not found" : "Loading…"}
            description={dataLoaded ? "This holding may have been deleted." : "Fetching this holding's details."}
          />
        </MobilePage>
        <div className="hidden space-y-6 lg:block">
          <Link
            href="/investments"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Back to investments
          </Link>
          <Card>
            <CardContent>
              <EmptyState
                icon={History}
                title={dataLoaded ? "Investment not found" : "Loading…"}
                description={dataLoaded ? "This holding may have been deleted." : "Fetching this holding's details."}
              />
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  const unitBased = isUnitBasedAssetClass(investment.assetClass);
  const invested = calcInvestedValue(investment.quantity, investment.averageCost);
  const currentValue = calcCurrentValue(investment.quantity, investment.currentPrice);
  const currentValueINR = convertToINR(currentValue, investment.currency, usdInrRate);
  const gain = currentValue - invested;
  const returnPct = calcReturnPct(invested, currentValue);
  const accountName = investment.accountId ? accounts.find((a) => a.id === investment.accountId)?.name : undefined;
  // A holding created before per-transaction tracking (or whose opening
  // position was never logged) has a quantity with nothing behind it in
  // history — offer to back-fill it as the first Buy instead of leaving the
  // history tab silently empty next to a non-zero quantity.
  const openingBalance =
    transactions?.length === 0 && investment.quantity > 0
      ? { quantity: investment.quantity, price: investment.averageCost }
      : undefined;

  async function handleDeleteTransaction(txId: string) {
    if (!investment) return;
    await deleteInvestmentTransactionEntry(investment.id, txId);
    refetchTransactions();
    toast.success("Transaction removed");
  }

  const detailRows: [string, string][] = [
    ["Invested", formatCurrency(invested, investment.currency)],
    ...(unitBased
      ? ([
          ["Units held", formatUnits(investment.quantity)],
          ["Avg. cost", formatCurrency(investment.averageCost, investment.currency, { decimals: 4 })],
          ["Latest NAV", formatCurrency(investment.currentPrice, investment.currency, { decimals: 4 })],
        ] as [string, string][])
      : ([["Current value", formatCurrency(currentValue, investment.currency)]] as [string, string][])),
  ];

  return (
    <>
      <MobilePage
        title={investment.name}
        subtitle={[ASSET_CLASS_LABEL[investment.assetClass], accountName].filter(Boolean).join(" · ")}
        backHref="/investments"
        action={<MobileIconButton icon={Pencil} label="Edit holding" onClick={() => setMobileEditing(true)} />}
      >
        <MobileCard>
          <MobileStat
            label="Current value"
            value={formatCurrency(currentValue, investment.currency)}
            caption={investment.currency !== "INR" ? `≈ ${formatINR(currentValueINR)}` : undefined}
          />
          <span
            className={cn(
              "mt-3 inline-flex rounded-full px-3 py-1 text-[13px] font-semibold tabular-nums",
              gain >= 0 ? "bg-wl-positive/10 text-wl-positive" : "bg-wl-error/10 text-wl-error"
            )}
          >
            {gain >= 0 ? "+" : "−"}
            {formatCurrency(Math.abs(gain), investment.currency)} ({formatPercent(returnPct, 1)}) total return
          </span>

          <div className="mt-4 divide-y divide-wl-border border-t border-wl-border">
            {detailRows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-3">
                <span className="text-[14px] font-medium text-wl-muted">{label}</span>
                <span className="text-[14px] font-semibold tabular-nums text-wl-ink">{value}</span>
              </div>
            ))}
          </div>
        </MobileCard>

        {unitBased ? (
          <>
            <MobilePrimaryButton onClick={() => setMobileLogOpen(true)}>
              <Plus className="size-4" /> Log transaction
            </MobilePrimaryButton>

            <div className="flex flex-col gap-3">
              <MobileSectionHeader title="History" />
              {!transactions ? (
                <MobileCard className="py-8 text-center text-[14px] font-medium text-wl-muted">Loading…</MobileCard>
              ) : transactions.length === 0 ? (
                <MobileEmpty
                  icon={History}
                  title={openingBalance ? "No logged history yet" : "No transactions logged yet"}
                  description={
                    openingBalance
                      ? `Shows ${openingBalance.quantity.toLocaleString("en-IN")} units — log that as your opening Buy to start tracking it.`
                      : "Log your buys, sells and dividends to build this holding's history."
                  }
                />
              ) : (
                <MobileCard className="py-1">
                  <Reveal as="div" targets="children" className="divide-y divide-wl-border">
                    {transactions.map((tx) => (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => setMobileEditingTx(tx)}
                        className="flex min-h-[64px] w-full items-center gap-3 py-3 text-left"
                      >
                        <MobileIconBubble icon={TX_TYPE_ICON[tx.type]} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-semibold text-wl-ink">{TX_TYPE_LABEL[tx.type]}</p>
                          <p className="truncate text-[13px] font-medium text-wl-muted">
                            {new Date(tx.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            {tx.type !== "dividend" &&
                              ` · ${tx.quantity.toLocaleString("en-IN")} units · ${formatCurrency(tx.price, investment.currency, { decimals: 4 })}`}
                          </p>
                        </div>
                        <p className={cn("shrink-0 text-[15px] font-semibold tabular-nums", tx.type === "dividend" ? "text-wl-positive" : "text-wl-ink")}>
                          {formatCurrency(tx.amount, investment.currency, { decimals: 2 })}
                        </p>
                      </button>
                    ))}
                  </Reveal>
                </MobileCard>
              )}
            </div>
          </>
        ) : (
          <p className="rounded-2xl bg-wl-surface/70 px-4 py-3 text-[13px] font-medium leading-5 text-wl-muted">
            {ASSET_CLASS_LABEL[investment.assetClass]} holdings track a lump invested amount and current value — use Edit to update it, or
            record a contribution from the Investments list.
          </p>
        )}
      </MobilePage>

      {mobileEditing && (
        <MobileAddInvestmentSheet open={mobileEditing} onOpenChange={setMobileEditing} editInvestment={investment} />
      )}
      {mobileLogOpen && (
        <MobileLogInvestmentTransactionSheet
          open={mobileLogOpen}
          onOpenChange={setMobileLogOpen}
          investment={investment}
          openingBalance={openingBalance}
          onLogged={refetchTransactions}
        />
      )}
      {mobileEditingTx && (
        <MobileLogInvestmentTransactionSheet
          open={!!mobileEditingTx}
          onOpenChange={(v) => !v && setMobileEditingTx(null)}
          investment={investment}
          editEntry={mobileEditingTx}
          onLogged={refetchTransactions}
        />
      )}

      <div className="hidden space-y-6 lg:block">
        <Link
          href="/investments"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to investments
        </Link>

        <PageHeader
          title={investment.name}
          description={[ASSET_CLASS_LABEL[investment.assetClass], accountName].filter(Boolean).join(" · ")}
          actions={
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </Button>
              {unitBased && (
                <LogInvestmentTransactionDialog
                  investment={investment}
                  onLogged={refetchTransactions}
                  openingBalance={openingBalance}
                  trigger={
                    <Button>
                      <Plus /> Log transaction
                    </Button>
                  }
                />
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="More actions">
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setEditing(true)}>
                    <Pencil /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={async () => {
                      await deleteInvestment(investment.id);
                      toast.success("Investment removed");
                      router.push("/investments");
                    }}
                  >
                    <Trash2 /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          }
        />

        <section className="bg-hero relative overflow-hidden rounded-3xl p-8 text-white">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-3xl" />
          <div className="relative grid gap-8 xl:grid-cols-[1.2fr_1fr] xl:items-end">
            <div>
              <p className="text-sm font-medium text-white/75">Current value</p>
              <p className="mt-1 text-[52px] font-semibold leading-[60px] tracking-[-2px] tabular-nums">
                {formatCurrency(currentValue, investment.currency)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
                <span className="rounded-full bg-white/15 px-3 py-1 tabular-nums">
                  {gain >= 0 ? "+" : ""}
                  {formatCurrency(gain, investment.currency)} · {formatPercent(returnPct, 1)}
                </span>
                {investment.currency !== "INR" && <span className="font-medium text-white/75">≈ {formatINR(currentValueINR)}</span>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/12 p-4 backdrop-blur">
                <p className="text-xs font-medium text-white/75">{unitBased ? "Units held" : "Return"}</p>
                <p className="mt-0.5 text-xl font-semibold tabular-nums">
                  {unitBased ? formatUnits(investment.quantity) : formatPercent(returnPct, 1)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/12 p-4 backdrop-blur">
                <p className="text-xs font-medium text-white/75">Invested</p>
                <p className="mt-0.5 text-xl font-semibold tabular-nums">{formatCurrency(invested, investment.currency)}</p>
              </div>
            </div>
          </div>
        </section>

        <StatStrip>
          <MetricCard label="Invested" value={formatCurrency(invested, investment.currency)} size="lg" />
          <MetricCard
            label="Total returns"
            value={`${gain >= 0 ? "+" : ""}${formatCurrency(gain, investment.currency)}`}
            changePct={returnPct}
            size="lg"
          />
          {unitBased ? (
            <>
              <MetricCard label="Avg. cost / NAV" value={formatCurrency(investment.averageCost, investment.currency, { decimals: 4 })} size="lg" />
              <MetricCard label="Current price / NAV" value={formatCurrency(investment.currentPrice, investment.currency, { decimals: 4 })} size="lg" />
            </>
          ) : (
            <>
              <MetricCard label="Return" value={formatPercent(returnPct, 1)} size="lg" />
              <MetricCard label="Asset class" value={ASSET_CLASS_LABEL[investment.assetClass]} size="lg" />
            </>
          )}
        </StatStrip>

        {unitBased ? (
          <Card className="gap-0 py-0">
            <CardHeader className="flex-row items-center justify-between py-5">
              <CardTitle className="text-base font-semibold">Transaction history</CardTitle>
              {transactions && transactions.length > 0 && (
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{transactions.length} entries</span>
              )}
            </CardHeader>
            <CardContent className="px-0 pb-2">
              {!transactions ? (
                <div className="px-6 py-10 text-center text-sm text-muted-foreground">Loading…</div>
              ) : transactions.length === 0 ? (
                <EmptyState
                  icon={History}
                  title={openingBalance ? "This holding has no logged history yet" : "No transactions logged yet"}
                  description={
                    openingBalance
                      ? `It shows ${openingBalance.quantity.toLocaleString("en-IN")} units — log that as your opening Buy to start tracking it.`
                      : "Log your buys, sells, and dividends to build this holding's history."
                  }
                  action={
                    <LogInvestmentTransactionDialog
                      investment={investment}
                      onLogged={refetchTransactions}
                      openingBalance={openingBalance}
                      trigger={
                        <Button>
                          <Plus /> Log transaction
                        </Button>
                      }
                    />
                  }
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                      <TableHead className="w-24 pr-6" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((tx) => {
                      const Icon = TX_TYPE_ICON[tx.type];
                      return (
                        <TableRow key={tx.id}>
                          <TableCell className="py-3 pl-6 text-muted-foreground">
                            {new Date(tx.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </TableCell>
                          <TableCell>
                            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", TX_TYPE_TONE[tx.type])}>
                              <Icon className="size-3" />
                              {TX_TYPE_LABEL[tx.type]}
                            </span>
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-muted-foreground">
                            {tx.type === "dividend" ? "—" : tx.quantity.toLocaleString("en-IN")}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-muted-foreground">
                            {tx.type === "dividend" ? "—" : formatCurrency(tx.price, investment.currency, { decimals: 4 })}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatCurrency(tx.amount, investment.currency, { decimals: 2 })}
                          </TableCell>
                          <TableCell className="pr-6">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-muted-foreground"
                                aria-label="Edit transaction"
                                onClick={() => setEditingTx(tx)}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-muted-foreground hover:text-negative"
                                aria-label="Delete transaction"
                                onClick={() => handleDeleteTransaction(tx.id)}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        ) : (
          <p className="rounded-2xl bg-muted/70 px-4 py-3 text-sm text-muted-foreground">
            {ASSET_CLASS_LABEL[investment.assetClass]} holdings track a lump invested amount and current value rather
            than unit-by-unit transactions — use Edit to update its current value over time.
          </p>
        )}

        {editing && (
          <AddInvestmentDialog
            trigger={null}
            editInvestment={investment}
            open={editing}
            onOpenChange={setEditing}
          />
        )}

        {editingTx && (
          <LogInvestmentTransactionDialog
            investment={investment}
            trigger={null}
            editEntry={editingTx}
            open={!!editingTx}
            onOpenChange={(v) => !v && setEditingTx(null)}
            onLogged={refetchTransactions}
          />
        )}
      </div>
    </>
  );
}

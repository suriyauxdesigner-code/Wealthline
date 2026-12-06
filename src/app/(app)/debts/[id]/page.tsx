"use client";

import { compareTransactionsNewestFirst } from "@/lib/selectors";
import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, CreditCardIcon, DotsThreeIcon, PencilSimpleIcon, PlusIcon, ReceiptIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddLiabilityDialog } from "@/components/add-liability-dialog";
import { MobileAddLiabilitySheet } from "@/components/mobile/add-liability-sheet";
import { MobileTransactionDetailSheet } from "@/components/mobile/transaction-detail-sheet";
import { MobileTransactionRow } from "@/components/finance/mobile-transaction-row";
import { EmptyState } from "@/components/finance/empty-state";
import { MetricCard } from "@/components/finance/metric-card";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import {
  Button as WlButton,
  EmptyState as WlEmptyState,
  IconButton,
  ListCard,
  MobileScreen,
  ProgressBar,
  SectionHeader,
  TopBarTitle,
} from "@/components/mobile/ui";
import {
  addMonths,
  AmountHeader,
  DetailRows,
  LIABILITY_LABEL,
  monthsToPayoff,
  paidOffPct,
  utilisationPct,
} from "@/components/wealth-investments/shared";
import { LogPaymentSheet } from "@/components/wealth-investments/log-payment-sheet";
import { formatINR, formatPercent } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { Transaction } from "@/lib/types";

const PREVIEW_COUNT = 3;

export default function DebtDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const liabilities = useAppStore((s) => s.liabilities);
  const accounts = useAppStore((s) => s.accounts);
  const transactions = useAppStore((s) => s.transactions);
  const dataLoaded = useAppStore((s) => s.dataLoaded);
  const deleteLiability = useAppStore((s) => s.deleteLiability);

  const liability = liabilities.find((l) => l.id === id);
  const [mobileEditing, setMobileEditing] = React.useState(false);
  const [desktopEditing, setDesktopEditing] = React.useState(false);
  const [payOpen, setPayOpen] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const [selectedTx, setSelectedTx] = React.useState<Transaction | null>(null);

  const payments = React.useMemo(
    () => transactions.filter((t) => t.liabilityId === id).sort(compareTransactionsNewestFirst),
    [transactions, id]
  );

  if (!liability) {
    const title = dataLoaded ? "Debt not found" : "Loading…";
    const description = dataLoaded ? "This debt may have been deleted." : "Fetching this debt's details.";
    return (
      <>
        <MobileScreen>
          <TopBarTitle title={dataLoaded ? "Not found" : "Loading…"} backHref="/debts" />
          <WlEmptyState icon={CreditCardIcon} title={title} description={description} />
        </MobileScreen>
        <div className="hidden space-y-6 lg:block">
          <Link
            href="/debts"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" /> Back to debts
          </Link>
          <Card>
            <CardContent>
              <EmptyState icon={CreditCardIcon} title={title} description={description} />
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  const isCard = liability.type === "credit_card";
  const pct = isCard ? utilisationPct(liability) : paidOffPct(liability);
  const months = monthsToPayoff(liability);
  const payoffDate = months ? addMonths(new Date(), months) : null;
  const accountName = liability.accountId ? accounts.find((a) => a.id === liability.accountId)?.name : undefined;
  const totalPaid = payments.reduce((s, t) => s + t.amount, 0);
  const visiblePayments = showAll ? payments : payments.slice(0, PREVIEW_COUNT);

  const caption = isCard
    ? liability.monthlyPayment > 0
      ? `Paying ${formatINR(liability.monthlyPayment)} / month`
      : undefined
    : [liability.monthlyPayment > 0 ? `EMI ${formatINR(liability.monthlyPayment)}` : null, months ? `${months} months left` : null]
        .filter(Boolean)
        .join(" · ") || undefined;

  const rows: { label: string; value: React.ReactNode; tone?: "danger" | "success" }[] = isCard
    ? [
        { label: "Available", value: formatINR(Math.max(0, liability.principal - liability.outstanding)) },
        { label: "Credit limit", value: formatINR(liability.principal) },
        ...(liability.interestRate > 0
          ? [{ label: "Interest if unpaid", value: `${formatPercent(liability.interestRate / 12, 1)} / month`, tone: "danger" as const }]
          : []),
        ...(liability.monthlyPayment > 0 ? [{ label: "Monthly payment", value: formatINR(liability.monthlyPayment) }] : []),
        ...(accountName ? [{ label: "Account", value: accountName }] : []),
      ]
    : [
        { label: "Principal", value: formatINR(liability.principal) },
        { label: "Repaid", value: formatINR(Math.max(0, liability.principal - liability.outstanding)) },
        { label: "Interest rate", value: `${formatPercent(liability.interestRate, 1)} / year` },
        ...(liability.monthlyPayment > 0 ? [{ label: "EMI", value: formatINR(liability.monthlyPayment) }] : []),
        ...(payoffDate ? [{ label: "Paid off by", value: payoffDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" }) }] : []),
        ...(accountName ? [{ label: "Account", value: accountName }] : []),
      ];

  async function handleDelete() {
    if (!liability) return;
    await deleteLiability(liability.id);
    toast.success("Debt removed");
    router.push("/debts");
  }

  return (
    <>
      <MobileScreen>
        <TopBarTitle
          title={liability.name}
          backHref="/debts"
          action={<IconButton icon={DotsThreeIcon} weight="bold" label="Edit debt" onClick={() => setMobileEditing(true)} />}
        />

        <AmountHeader
          size="m"
          label="Outstanding"
          value={formatINR(liability.outstanding)}
          meta={caption ? <p className="type-caption text-wl-fg-warning">{caption}</p> : undefined}
        />

        <ProgressBar value={pct} tone={isCard ? "warning" : "success"} />
        <p className="type-caption text-wl-fg-3">
          {isCard ? `${pct.toFixed(0)}% of ${formatINR(liability.principal)} limit used` : `${pct.toFixed(0)}% of ${formatINR(liability.principal)} paid off`}
        </p>

        <DetailRows rows={rows} />

        <SectionHeader
          title="Payments"
          actionLabel={payments.length > PREVIEW_COUNT ? (showAll ? "Show less" : "See all") : undefined}
          onAction={() => setShowAll((v) => !v)}
        />
        {payments.length === 0 ? (
          <WlEmptyState
            icon={ReceiptIcon}
            title="No payments yet"
            description={`Payments you log against ${liability.name} reduce its balance and show up here.`}
          />
        ) : (
          <ListCard>
            <Reveal as="div" targets="children" className="flex flex-col">
              {visiblePayments.map((t) => (
                <MobileTransactionRow key={t.id} transaction={t} onClick={() => setSelectedTx(t)} />
              ))}
            </Reveal>
          </ListCard>
        )}

        <WlButton fullWidth leadingIcon={PlusIcon} onClick={() => setPayOpen(true)}>
          Log a payment
        </WlButton>
      </MobileScreen>

      {mobileEditing && (
        <MobileAddLiabilitySheet
          open={mobileEditing}
          onOpenChange={(v) => {
            setMobileEditing(v);
            // The edit sheet's Delete removes the debt — leave this screen with it.
            if (!v && !useAppStore.getState().liabilities.some((l) => l.id === id)) router.push("/debts");
          }}
          editLiability={liability}
        />
      )}
      {payOpen && <LogPaymentSheet liability={liability} open={payOpen} onOpenChange={setPayOpen} />}
      <MobileTransactionDetailSheet transaction={selectedTx} open={!!selectedTx} onOpenChange={(v) => !v && setSelectedTx(null)} />

      <div className="hidden space-y-6 lg:block">
        <Link
          href="/debts"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" /> Back to debts
        </Link>

        <PageHeader
          title={liability.name}
          description={[LIABILITY_LABEL[liability.type], accountName].filter(Boolean).join(" · ")}
          actions={
            <>
              <Button variant="outline" onClick={() => setDesktopEditing(true)}>
                <PencilSimpleIcon /> Edit
              </Button>
              <Button onClick={() => setPayOpen(true)}>
                <PlusIcon /> Log payment
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="More actions">
                    <DotsThreeIcon className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem variant="destructive" onClick={handleDelete}>
                    <TrashIcon /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          }
        />

        <StatStrip>
          <MetricCard label="Outstanding" value={formatINR(liability.outstanding)} size="lg" />
          <MetricCard label={isCard ? "Credit limit" : "Principal"} value={formatINR(liability.principal)} size="lg" />
          <MetricCard label="Interest rate" value={formatPercent(liability.interestRate, 1)} size="lg" />
          <MetricCard label={isCard ? "Monthly payment" : "EMI"} value={formatINR(liability.monthlyPayment)} size="lg" />
        </StatStrip>

        <Card>
          <CardContent className="space-y-3">
            <Progress value={pct} className="h-2" indicatorClassName={isCard ? "bg-warning" : "bg-positive"} />
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{isCard ? `${pct.toFixed(0)}% of limit used` : `${pct.toFixed(0)}% paid off`}</span>
              {payoffDate && <span>Paid off by {payoffDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>}
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <CardHeader className="flex-row items-center justify-between py-5">
            <CardTitle className="text-base font-semibold">Payments</CardTitle>
            {payments.length > 0 && (
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                {formatINR(totalPaid, { compact: true })} paid
              </span>
            )}
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {payments.length === 0 ? (
              <EmptyState icon={ReceiptIcon} title="No payments yet" description="Log a payment to reduce this debt's balance." />
            ) : (
              <ul className="divide-y divide-border">
                {payments.map((t) => (
                  <li key={t.id} className="flex items-center justify-between px-6 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.merchant}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        {" · "}
                        {accounts.find((a) => a.id === t.accountId)?.name ?? "Account"}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatINR(t.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {desktopEditing && (
          <AddLiabilityDialog trigger={null} editLiability={liability} open={desktopEditing} onOpenChange={setDesktopEditing} />
        )}
      </div>
    </>
  );
}

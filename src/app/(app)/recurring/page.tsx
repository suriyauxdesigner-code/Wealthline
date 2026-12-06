"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowsClockwiseIcon, BankIcon } from "@phosphor-icons/react";
import { Reveal, Rise } from "cube-motion/react";

import { Card as DesktopCard, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState as DesktopEmptyState } from "@/components/finance/empty-state";
import { categoryTone } from "@/components/finance/icon-map";
import { MerchantIcon } from "@/components/finance/merchant-icon";
import { PageHeader } from "@/components/layout/page-header";
import { MobileTransactionDetailSheet } from "@/components/mobile/transaction-detail-sheet";
import { CategoryIcon, EmptyState, ListCard, ListRow, MobileScreen, TopBarTitle } from "@/components/mobile/ui";
import { commitmentSubtitle, useCommitments, type Commitment } from "@/components/plan/plan-data";
import { formatINR } from "@/lib/calculations";
import type { Transaction } from "@/lib/types";

function CommitmentIcon({ item }: { item: Commitment }) {
  if (item.kind === "emi") return <CategoryIcon icon={BankIcon} tone="amber" />;
  return (
    <CategoryIcon tone={categoryTone(item.category)}>
      <MerchantIcon merchant={item.label} categoryIcon={item.category?.icon ?? "MoreHorizontal"} className="size-5" weight="fill" />
    </CategoryIcon>
  );
}

// Recurring & EMIs — what's committed every month. Built from real data:
// debt EMIs plus payments that repeated in recent months (recurring
// templates aren't persisted yet, so there is no "Add recurring" here).
export default function RecurringPage() {
  const { items, total } = useCommitments();
  const [selected, setSelected] = React.useState<Transaction | null>(null);

  return (
    <>
      <MobileScreen>
        <TopBarTitle title="Recurring & EMIs" backHref="/goals" />
        <Rise as="div" className="flex flex-col gap-1">
          <p className="type-body-m text-wl-fg-2">Committed every month</p>
          <p className="type-display-xl text-wl-fg tabular-nums">{formatINR(total)}</p>
        </Rise>
        {items.length === 0 ? (
          <EmptyState
            icon={ArrowsClockwiseIcon}
            title="Nothing recurring yet"
            description="Loan EMIs and payments that repeat month to month will show up here."
            actionLabel="Add a loan"
            actionHref="/debts"
          />
        ) : (
          <ListCard>
            <Reveal as="div" targets="children" className="flex flex-col">
              {items.map((item) => (
                <ListRow
                  key={item.id}
                  leading={<CommitmentIcon item={item} />}
                  title={item.label}
                  subtitle={commitmentSubtitle(item)}
                  value={formatINR(item.amount)}
                  href={item.kind === "emi" ? "/debts" : undefined}
                  onClick={item.kind === "repeat" ? () => setSelected(item.latest) : undefined}
                />
              ))}
            </Reveal>
          </ListCard>
        )}
      </MobileScreen>

      <MobileTransactionDetailSheet transaction={selected} open={!!selected} onOpenChange={(v) => !v && setSelected(null)} />

      <div className="hidden space-y-6 lg:block">
        <PageHeader title="Recurring & EMIs" description={`${formatINR(total)} committed every month`} />
        <DesktopCard>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Monthly commitments</CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <DesktopEmptyState
                icon={ArrowsClockwiseIcon}
                title="Nothing recurring yet"
                description="Loan EMIs and payments that repeat month to month will show up here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-4 py-3">
                    <CommitmentIcon item={item} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{item.label}</p>
                      <p className="text-sm text-muted-foreground">{commitmentSubtitle(item)}</p>
                    </div>
                    <p className="font-semibold tabular-nums">{formatINR(item.amount)}</p>
                    {item.kind === "emi" && (
                      <Link href="/debts" className="text-sm font-medium text-brand">
                        View debt
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </DesktopCard>
      </div>
    </>
  );
}

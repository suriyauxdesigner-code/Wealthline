"use client";

import * as React from "react";
import { ChevronRight, CreditCard, Layers, Plus, TrendingUp, Wallet } from "lucide-react";
import { Reveal } from "cube-motion/react";

import { AddAccountDialog } from "@/components/add-account-dialog";
import { MobileAddAccountSheet } from "@/components/mobile/add-account-sheet";
import { AccountCard } from "@/components/finance/account-card";
import { AccountIcon } from "@/components/finance/account-icon";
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
  MobileStat,
} from "@/components/mobile/ui";
import { Card } from "@/components/ui/card";
import { useAppStore } from "@/lib/store";
import { formatINR } from "@/lib/calculations";
import { cn } from "@/lib/utils";
import type { Account, AccountGroup } from "@/lib/types";

const GROUP_ORDER: AccountGroup[] = ["cash", "bank", "credit", "investment", "other"];
const GROUP_TITLE: Record<AccountGroup, string> = {
  cash: "Cash",
  bank: "Bank",
  credit: "Credit",
  investment: "Investments",
  other: "Other",
};
const MOBILE_GROUP_TITLE: Record<AccountGroup, string> = {
  cash: "Cash",
  bank: "Bank accounts",
  credit: "Credit",
  investment: "Investment accounts",
  other: "Other",
};

export default function AccountsPage() {
  const accounts = useAppStore((s) => s.accounts);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const [mobileEditing, setMobileEditing] = React.useState<Account | null>(null);
  const cashAndBank = accounts
    .filter((a) => a.group === "cash" || a.group === "bank")
    .reduce((s, a) => s + a.balance, 0);

  const groupTotal = (group: AccountGroup) =>
    accounts
      .filter((a) => a.group === group)
      .reduce((s, a) => s + (a.isLiabilityAccount ? -a.balance : a.balance), 0);
  const creditOwed = accounts
    .filter((a) => a.isLiabilityAccount)
    .reduce((s, a) => s + a.balance, 0);
  const netAcrossAccounts = accounts.reduce((s, a) => s + (a.isLiabilityAccount ? -a.balance : a.balance), 0);

  return (
    <>
      <MobilePage
        title="Accounts"
        subtitle={accounts.length > 0 ? `${accounts.length} account${accounts.length === 1 ? "" : "s"}` : "Where your money lives"}
        action={<MobileIconButton icon={Plus} variant="dark" label="Add account" onClick={() => setMobileCreateOpen(true)} />}
      >
        {accounts.length === 0 ? (
          <MobileEmpty
            icon={Layers}
            title="No accounts yet"
            description="Add a bank account, wallet or card to start tracking balances."
            action={
              <MobilePrimaryButton onClick={() => setMobileCreateOpen(true)}>
                <Plus className="size-4" /> Add your first account
              </MobilePrimaryButton>
            }
          />
        ) : (
          <>
            <MobileStat
              label="Cash & bank balance"
              value={formatINR(cashAndBank)}
              caption={`Across ${accounts.length} account${accounts.length === 1 ? "" : "s"}`}
            />

            <Reveal as="div" targets="children" className="flex flex-col gap-4">
              {GROUP_ORDER.map((group) => {
                const groupAccounts = accounts.filter((a) => a.group === group);
                if (groupAccounts.length === 0) return null;
                return (
                  <section key={group} className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between px-1">
                      <h2 className="text-[15px] font-semibold text-wl-ink">{MOBILE_GROUP_TITLE[group]}</h2>
                      <span className="text-[13px] font-semibold text-wl-muted tabular-nums">
                        {formatINR(groupTotal(group), { compact: true })}
                      </span>
                    </div>
                    <MobileCard className="px-4 py-1">
                      <div className="divide-y divide-wl-border">
                        {groupAccounts.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setMobileEditing(a)}
                            className="flex h-[68px] w-full items-center gap-3 text-left"
                          >
                            <MobileIconBubble className="overflow-hidden">
                              <AccountIcon
                                name={a.name}
                                institution={a.institution}
                                group={a.group}
                                className="size-5 shrink-0 text-wl-ink"
                                strokeWidth={1.8}
                              />
                            </MobileIconBubble>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[15px] font-semibold leading-5 tracking-[-0.2px] text-wl-ink">{a.name}</span>
                              {((a.institution && a.institution !== "—") || a.last4) && (
                                <span className="mt-0.5 block truncate text-[12px] font-medium leading-4 text-wl-muted">
                                  {[a.institution && a.institution !== "—" ? a.institution : null, a.last4 ? `•••• ${a.last4}` : null]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </span>
                              )}
                            </span>
                            <span
                              className={cn(
                                "shrink-0 text-[15px] font-semibold leading-5 tabular-nums",
                                a.isLiabilityAccount && a.balance > 0 ? "text-wl-error" : "text-wl-ink"
                              )}
                            >
                              {a.isLiabilityAccount && a.balance > 0 ? "−" : ""}
                              {formatINR(a.balance)}
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-wl-muted" />
                          </button>
                        ))}
                      </div>
                    </MobileCard>
                    {group === "investment" && (
                      <p className="px-1 text-[12px] font-medium text-wl-muted">Included in your portfolio value.</p>
                    )}
                  </section>
                );
              })}
            </Reveal>
          </>
        )}
      </MobilePage>

      {mobileCreateOpen && <MobileAddAccountSheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} />}
      {mobileEditing && (
        <MobileAddAccountSheet open={!!mobileEditing} onOpenChange={(v) => !v && setMobileEditing(null)} editAccount={mobileEditing} />
      )}

      <div className="hidden space-y-8 lg:block">
        <PageHeader
          title="Accounts"
          description={`${accounts.length} account${accounts.length === 1 ? "" : "s"} across cash, bank, credit and investments`}
          actions={<AddAccountDialog />}
        />

        {accounts.length === 0 ? (
          <Card>
            <EmptyState
              icon={Layers}
              title="No accounts yet"
              description="Add a bank account, wallet or card to start tracking balances."
              action={<AddAccountDialog />}
            />
          </Card>
        ) : (
          <>
            <StatStrip>
              <MetricCard label="Cash & bank" value={formatINR(cashAndBank)} icon={Wallet} />
              <MetricCard label="Investments" value={formatINR(groupTotal("investment"))} icon={TrendingUp} />
              <MetricCard label="Credit owed" value={formatINR(creditOwed)} icon={CreditCard} />
              <MetricCard label="Net across accounts" value={formatINR(netAcrossAccounts)} icon={Layers} />
            </StatStrip>

            {GROUP_ORDER.map((group) => {
              const groupAccounts = accounts.filter((a) => a.group === group);
              if (groupAccounts.length === 0) return null;
              return (
                <section key={group} className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-semibold tracking-[-0.3px]">{GROUP_TITLE[group]}</h2>
                    <span className="text-sm font-semibold text-muted-foreground tabular-nums">
                      {formatINR(groupTotal(group), { compact: true })}
                    </span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {groupAccounts.map((a) => (
                      <AccountCard key={a.id} account={a} />
                    ))}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </div>
    </>
  );
}

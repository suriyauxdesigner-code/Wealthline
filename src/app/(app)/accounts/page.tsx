"use client";

import * as React from "react";
import { BankIcon, CreditCardIcon, PlusIcon, StackIcon, TrendUpIcon, WalletIcon } from "@phosphor-icons/react";
import { Reveal } from "cube-motion/react";

import { AddAccountDialog } from "@/components/add-account-dialog";
import { MobileAddAccountSheet } from "@/components/mobile/add-account-sheet";
import { AccountCard } from "@/components/finance/account-card";
import { AccountTileIcon } from "@/components/finance/account-icon";
import { EmptyState as DesktopEmptyState } from "@/components/finance/empty-state";
import { MetricCard } from "@/components/finance/metric-card";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import { Button, EmptyState, ListCard, ListRow, MobileScreen, SectionHeader, TopBarTitle } from "@/components/mobile/ui";
import { OverflowMenu } from "@/components/wealth/account-menu";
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

const TYPE_LABEL: Record<string, string> = {
  cash_wallet: "Cash",
  savings: "Savings",
  current: "Current",
  credit_card: "Credit card",
  brokerage: "Brokerage",
};

function typeLabel(a: Account) {
  return (
    TYPE_LABEL[a.type] ??
    a.type
      .split("_")
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ")
  );
}

/** "Savings · •• 4410" — the account's type plus its masked last digits. */
function accountSubtitle(a: Account) {
  return [typeLabel(a), a.last4 ? `•• ${a.last4}` : null].filter(Boolean).join(" · ");
}

function AccountRow({ account }: { account: Account }) {
  const owed = account.isLiabilityAccount && account.balance > 0;
  return (
    <ListRow
      href={`/accounts/${account.id}`}
      leading={<AccountTileIcon name={account.name} institution={account.institution} group={account.group} />}
      title={account.name}
      subtitle={accountSubtitle(account)}
      value={
        <span className={cn(owed && "text-wl-fg-danger")}>
          {owed ? "−" : ""}
          {formatINR(account.balance)}
        </span>
      }
    />
  );
}

export default function AccountsPage() {
  const accounts = useAppStore((s) => s.accounts);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const cashAndBankAccounts = accounts.filter((a) => a.group === "bank" || a.group === "cash");
  // Bank accounts first, then cash wallets (Figma "Cash & bank" 38:1350).
  const cashAndBankSorted = [...cashAndBankAccounts].sort((a, b) => (a.group === b.group ? 0 : a.group === "bank" ? -1 : 1));
  const cashAndBank = cashAndBankAccounts.reduce((s, a) => s + a.balance, 0);
  const otherSections: { title: string; accounts: Account[] }[] = [
    { title: "Cards", accounts: accounts.filter((a) => a.group === "credit") },
    { title: "Investment accounts", accounts: accounts.filter((a) => a.group === "investment" || a.group === "other") },
  ].filter((s) => s.accounts.length > 0);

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
      <MobileScreen>
        <TopBarTitle
          title="Cash & bank"
          backHref="/net-worth"
          action={<OverflowMenu items={[{ label: "Add account", icon: PlusIcon, onSelect: () => setMobileCreateOpen(true) }]} />}
        />

        {accounts.length === 0 ? (
          <EmptyState
            icon={BankIcon}
            title="No accounts yet"
            description="Add a bank account or wallet to start tracking balances."
            actionLabel="Add your first account"
            onAction={() => setMobileCreateOpen(true)}
          />
        ) : (
          <Reveal as="div" targets="children" className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <p className="type-body-m text-wl-fg-2">Total</p>
              <p className="type-display-xl text-wl-fg tabular-nums">{formatINR(cashAndBank)}</p>
            </div>

            {cashAndBankSorted.length > 0 && (
              <ListCard>
                {cashAndBankSorted.map((a) => (
                  <AccountRow key={a.id} account={a} />
                ))}
              </ListCard>
            )}

            <Button variant="tertiary" fullWidth leadingIcon={PlusIcon} onClick={() => setMobileCreateOpen(true)}>
              Add account
            </Button>

            {otherSections.map((section) => (
              <div key={section.title} className="mt-2 flex flex-col gap-3">
                <SectionHeader title={section.title} />
                <ListCard>
                  {section.accounts.map((a) => (
                    <AccountRow key={a.id} account={a} />
                  ))}
                </ListCard>
              </div>
            ))}
          </Reveal>
        )}
      </MobileScreen>

      {mobileCreateOpen && <MobileAddAccountSheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} />}

      <div className="hidden space-y-8 lg:block">
        <PageHeader
          title="Accounts"
          description={`${accounts.length} account${accounts.length === 1 ? "" : "s"} across cash, bank, credit and investments`}
          actions={<AddAccountDialog />}
        />

        {accounts.length === 0 ? (
          <Card>
            <DesktopEmptyState
              icon={StackIcon}
              title="No accounts yet"
              description="Add a bank account, wallet or card to start tracking balances."
              action={<AddAccountDialog />}
            />
          </Card>
        ) : (
          <>
            <StatStrip>
              <MetricCard label="Cash & bank" value={formatINR(cashAndBank)} icon={WalletIcon} />
              <MetricCard label="Investments" value={formatINR(groupTotal("investment"))} icon={TrendUpIcon} />
              <MetricCard label="Credit owed" value={formatINR(creditOwed)} icon={CreditCardIcon} />
              <MetricCard label="Net across accounts" value={formatINR(netAcrossAccounts)} icon={StackIcon} />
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

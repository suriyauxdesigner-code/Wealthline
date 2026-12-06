"use client";

import { compareTransactionsNewestFirst } from "@/lib/selectors";
import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, ListBulletsIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AccountCard } from "@/components/finance/account-card";
import { EmptyState as DesktopEmptyState } from "@/components/finance/empty-state";
import { TransactionRow } from "@/components/finance/transaction-row";
import { MobileTransactionRow } from "@/components/finance/mobile-transaction-row";
import { PageHeader } from "@/components/layout/page-header";
import { MobileTransactionDetailSheet } from "@/components/mobile/transaction-detail-sheet";
import { Button, Card, EmptyState, ListCard, MobileScreen, SectionHeader, TopBarTitle } from "@/components/mobile/ui";
import { Card as DesktopCard, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCOUNT_MENU_ICONS, OverflowMenu } from "@/components/wealth/account-menu";
import { DeleteAccountSheet } from "@/components/wealth/delete-account-sheet";
import { EditAccountSheet } from "@/components/wealth/edit-account-sheet";
import { UpdateBalanceSheet } from "@/components/wealth/update-balance-sheet";
import { DetailLine } from "@/components/wealth/wealth-sheet";
import { useAppStore } from "@/lib/store";
import { formatINR } from "@/lib/calculations";
import { cn } from "@/lib/utils";
import type { Account, Transaction } from "@/lib/types";

const TYPE_LABEL: Record<string, string> = {
  cash_wallet: "Cash",
  savings: "Savings",
  current: "Current",
  credit_card: "Credit card",
  brokerage: "Brokerage",
};

const PAGE_SIZE = 20;

function typeLabel(a: Account) {
  return (
    TYPE_LABEL[a.type] ??
    a.type
      .split("_")
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ")
  );
}

function hasInstitution(a: Account) {
  return !!a.institution && a.institution !== "—";
}

function exportStatement(account: Account, rows: Transaction[], categoryName: (id: string) => string, accountName: (id?: string) => string) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ["Date", "Merchant", "Category", "Type", "From account", "To account", "Amount", "Notes"];
  const lines = rows.map((t) =>
    [t.date, t.merchant, categoryName(t.categoryId), t.type, accountName(t.accountId), accountName(t.toAccountId), t.amount, t.notes ?? ""]
      .map(esc)
      .join(",")
  );
  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${account.name.replace(/[^\w-]+/g, "-").toLowerCase()}-statement.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success("Statement exported", { description: `${rows.length} transaction${rows.length === 1 ? "" : "s"}` });
}

export default function AccountDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const accounts = useAppStore((s) => s.accounts);
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const dataLoaded = useAppStore((s) => s.dataLoaded);
  const account = accounts.find((a) => a.id === id);

  const [editOpen, setEditOpen] = React.useState(false);
  const [balanceOpen, setBalanceOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const [detail, setDetail] = React.useState<Transaction | null>(null);

  const accountTransactions = React.useMemo(
    () =>
      transactions
        .filter((t) => t.accountId === id || t.toAccountId === id)
        .sort(compareTransactionsNewestFirst),
    [transactions, id]
  );
  const visible = showAll ? accountTransactions : accountTransactions.slice(0, PAGE_SIZE);

  if (!account) {
    return (
      <>
        <MobileScreen>
          <TopBarTitle title="Account" backHref="/accounts" />
          {dataLoaded && (
            <EmptyState
              icon={MagnifyingGlassIcon}
              title="Account not found"
              description="It may have been deleted."
              actionLabel="Back to Cash & bank"
              actionHref="/accounts"
            />
          )}
        </MobileScreen>
        <div className="hidden space-y-6 lg:block">
          <Link href="/accounts" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" /> Accounts
          </Link>
          {dataLoaded && (
            <DesktopCard>
              <DesktopEmptyState icon={MagnifyingGlassIcon} title="Account not found" description="It may have been deleted." />
            </DesktopCard>
          )}
        </div>
      </>
    );
  }

  const owed = account.isLiabilityAccount && account.balance > 0;
  const categoryName = (cid: string) => categories.find((c) => c.id === cid)?.name ?? "";
  const accountName = (aid?: string) => (aid ? (accounts.find((a) => a.id === aid)?.name ?? "") : "");
  const eyebrow = [typeLabel(account), hasInstitution(account) ? account.institution : null].filter(Boolean).join(" · ");
  const afterDelete = () => router.push("/accounts");

  return (
    <>
      <MobileScreen>
        <TopBarTitle
          title={account.name}
          backHref="/accounts"
          action={
            <OverflowMenu
              items={[
                { label: "Edit account", icon: ACCOUNT_MENU_ICONS.edit, onSelect: () => setEditOpen(true) },
                { label: "Update balance", icon: ACCOUNT_MENU_ICONS.balance, onSelect: () => setBalanceOpen(true) },
                {
                  label: "Export statement",
                  icon: ACCOUNT_MENU_ICONS.export,
                  onSelect: () => exportStatement(account, accountTransactions, categoryName, accountName),
                },
                { label: "Delete account", icon: ACCOUNT_MENU_ICONS.delete, onSelect: () => setDeleteOpen(true), destructive: true },
              ]}
            />
          }
        />

        <Reveal as="div" targets="children" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <p className="truncate type-body-m text-wl-fg-2">{eyebrow}</p>
            <p className={cn("type-display-xl tabular-nums", owed ? "text-wl-fg-danger" : "text-wl-fg")}>
              {owed ? "−" : ""}
              {formatINR(account.balance)}
            </p>
            <p className="type-caption text-wl-fg-3">{account.isLiabilityAccount ? "Amount owed as of today" : "Balance as of today"}</p>
          </div>

          <Card className="flex flex-col py-2">
            {hasInstitution(account) && <DetailLine label={account.group === "cash" ? "Wallet" : "Bank"} value={account.institution} />}
            {account.last4 && <DetailLine label="Account" value={`•••• ${account.last4}`} />}
            <DetailLine label="Type" value={typeLabel(account)} />
            <DetailLine label="In net worth" value={account.group === "credit" ? "No · tracked as debt" : "Yes"} last />
          </Card>

          <div className="flex gap-3">
            <Button variant="tertiary" className="min-w-0 flex-1" onClick={() => setBalanceOpen(true)}>
              Update balance
            </Button>
            <Button variant="tertiary" className="min-w-0 flex-1" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          </div>

          <SectionHeader
            title="Transactions"
            actionLabel={accountTransactions.length > PAGE_SIZE ? (showAll ? "Show less" : "See all") : undefined}
            onAction={() => setShowAll((v) => !v)}
          />
          {accountTransactions.length === 0 ? (
            <EmptyState icon={ListBulletsIcon} title="No transactions yet" description="Expenses, income and transfers on this account will show up here." />
          ) : (
            <ListCard>
              {visible.map((t) => (
                <MobileTransactionRow key={t.id} transaction={t} onClick={() => setDetail(t)} />
              ))}
            </ListCard>
          )}
        </Reveal>
      </MobileScreen>

      <MobileTransactionDetailSheet transaction={detail} open={!!detail} onOpenChange={(v) => !v && setDetail(null)} />
      {editOpen && <EditAccountSheet account={account} open={editOpen} onOpenChange={setEditOpen} onDeleted={afterDelete} />}
      {balanceOpen && <UpdateBalanceSheet account={account} open={balanceOpen} onOpenChange={setBalanceOpen} />}
      <DeleteAccountSheet account={account} open={deleteOpen} onOpenChange={setDeleteOpen} onDeleted={afterDelete} />

      <div className="hidden space-y-6 lg:block">
        <Link href="/accounts" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon className="size-4" /> Accounts
        </Link>
        <PageHeader title={account.name} description={eyebrow} />
        <div className="grid gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
          <AccountCard account={account} />
          <DesktopCard>
            <CardHeader>
              <CardTitle>Transactions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {accountTransactions.length === 0 ? (
                <DesktopEmptyState
                  icon={ListBulletsIcon}
                  title="No transactions yet"
                  description="Expenses, income and transfers on this account will show up here."
                  className="py-10"
                />
              ) : (
                accountTransactions.map((t) => <TransactionRow key={t.id} transaction={t} />)
              )}
            </CardContent>
          </DesktopCard>
        </div>
      </div>
    </>
  );
}

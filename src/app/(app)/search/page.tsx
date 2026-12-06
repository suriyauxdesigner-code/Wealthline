"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MagnifyingGlassIcon, TargetIcon } from "@phosphor-icons/react";
import { Rise } from "cube-motion/react";

import { AccountTileIcon } from "@/components/finance/account-icon";
import { EmptyState as DesktopEmptyState } from "@/components/finance/empty-state";
import { MobileTransactionRow } from "@/components/finance/mobile-transaction-row";
import { TransactionRow } from "@/components/finance/transaction-row";
import { useLocalList } from "@/components/home/hooks";
import { searchAll, searchSuggestions } from "@/components/home/search";
import { PageHeader } from "@/components/layout/page-header";
import { MobileTransactionDetailSheet } from "@/components/mobile/transaction-detail-sheet";
import {
  Card,
  CategoryIcon,
  Chip,
  ListCard,
  ListRow,
  MobileScreen,
  SearchField,
  SectionHeader,
  TopBarTitle,
} from "@/components/mobile/ui";
import { Card as DesktopCard, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { Transaction } from "@/lib/types";

const RECENT_KEY = "wl:recent-searches";
const MAX_RECENT = 6;

export default function SearchPage() {
  const router = useRouter();
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const accounts = useAppStore((s) => s.accounts);
  const goals = useAppStore((s) => s.goals);

  const [query, setQuery] = React.useState("");
  const [recent, setRecent] = useLocalList(RECENT_KEY);
  const [selected, setSelected] = React.useState<Transaction | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  const trimmed = query.trim();
  const results = React.useMemo(
    () => searchAll(trimmed, { transactions, categories, accounts, goals }),
    [trimmed, transactions, categories, accounts, goals]
  );
  const suggestions = React.useMemo(() => searchSuggestions(transactions, categories), [transactions, categories]);
  const total = results.transactions.length + results.accounts.length + results.goals.length;
  const exampleAmount = transactions.find((t) => t.type === "expense")?.amount;

  function remember(term: string) {
    const t = term.trim();
    if (!t) return;
    setRecent([t, ...recent.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, MAX_RECENT));
  }

  function runSearch(term: string) {
    setQuery(term);
    remember(term);
  }

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/overview");
  }

  return (
    <>
      {/* Mobile — Figma "Search" (36:502) / "Search · No results" (64:11751) */}
      <MobileScreen>
        <TopBarTitle title="Search" onBack={goBack} />
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            remember(query);
          }}
        >
          <SearchField
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transactions, accounts, goals"
            aria-label="Search"
            enterKeyHint="search"
          />
        </form>

        <Rise as="div" targets="children" className="flex flex-col gap-3">
          {recent.length > 0 && (!trimmed || total > 0) && (
            <>
              <SectionHeader title="Recent searches" />
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <Chip key={r} selected={r.toLowerCase() === trimmed.toLowerCase()} onClick={() => runSearch(r)}>
                    {r}
                  </Chip>
                ))}
              </div>
            </>
          )}

          {!trimmed && recent.length === 0 && suggestions.length > 0 && <TryChips suggestions={suggestions} onPick={runSearch} />}

          {trimmed && total === 0 && (
            <>
              <Card className="flex flex-col items-center gap-3 px-6 py-8 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-wl-brand-subtle text-wl-fg-brand">
                  <MagnifyingGlassIcon className="size-6" weight="fill" />
                </span>
                <p className="type-h3 text-wl-fg">No matches for “{trimmed}”</p>
                <p className="type-body-m text-wl-fg-2">
                  Try a merchant, a category or an amount{exampleAmount ? ` like ${exampleAmount}` : ""}.
                </p>
              </Card>
              <TryChips suggestions={suggestions} onPick={runSearch} />
            </>
          )}

          {trimmed && results.transactions.length > 0 && (
            <>
              <SectionHeader title={`Results for “${trimmed}”`} />
              <ListCard>
                {results.transactions.map((t) => (
                  <MobileTransactionRow
                    key={t.id}
                    transaction={t}
                    onClick={() => {
                      remember(query);
                      setSelected(t);
                      setDetailOpen(true);
                    }}
                  />
                ))}
              </ListCard>
            </>
          )}

          {trimmed && results.accounts.length > 0 && (
            <>
              <SectionHeader title="Accounts" />
              <ListCard>
                {results.accounts.map((a) => (
                  <ListRow
                    key={a.id}
                    href="/accounts"
                    leading={<AccountTileIcon name={a.name} institution={a.institution} group={a.group} />}
                    title={a.name}
                    subtitle={a.institution}
                    value={formatINR(a.balance)}
                  />
                ))}
              </ListCard>
            </>
          )}

          {trimmed && results.goals.length > 0 && (
            <>
              <SectionHeader title="Goals" />
              <ListCard>
                {results.goals.map((g) => (
                  <ListRow
                    key={g.id}
                    href="/goals"
                    leading={<CategoryIcon icon={TargetIcon} tone="violet" />}
                    title={g.name}
                    subtitle={`${formatINR(g.currentAmount)} of ${formatINR(g.targetAmount)}`}
                  />
                ))}
              </ListCard>
            </>
          )}
        </Rise>
      </MobileScreen>

      <MobileTransactionDetailSheet transaction={selected} open={detailOpen} onOpenChange={setDetailOpen} />

      {/* Desktop */}
      <div className="hidden space-y-6 lg:block">
        <PageHeader title="Search" description="Find transactions, accounts and goals." />
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            remember(query);
          }}
          className="relative max-w-xl"
        >
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transactions, accounts, goals"
            aria-label="Search"
            className="pl-9"
          />
        </form>
        {recent.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Recent:</span>
            {recent.map((r) => (
              <button key={r} type="button" onClick={() => runSearch(r)} className="rounded-full bg-muted px-3 py-1 font-medium hover:bg-muted/70">
                {r}
              </button>
            ))}
          </div>
        )}
        {trimmed &&
          (total === 0 ? (
            <DesktopEmptyState
              icon={MagnifyingGlassIcon}
              title={`No matches for “${trimmed}”`}
              description="Try a merchant, a category, an amount, or “> 1000”."
            />
          ) : (
            <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
              <DesktopCard>
                <CardHeader>
                  <CardTitle>Transactions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-0.5">
                  {results.transactions.length > 0 ? (
                    results.transactions.map((t) => <TransactionRow key={t.id} transaction={t} />)
                  ) : (
                    <p className="py-6 text-center text-sm text-muted-foreground">No matching transactions.</p>
                  )}
                </CardContent>
              </DesktopCard>
              <DesktopCard>
                <CardHeader>
                  <CardTitle>Accounts &amp; goals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1">
                  {results.accounts.map((a) => (
                    <Link key={a.id} href="/accounts" className="flex items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-muted">
                      <span className="font-medium">{a.name}</span>
                      <span className="tabular-nums text-muted-foreground">{formatINR(a.balance)}</span>
                    </Link>
                  ))}
                  {results.goals.map((g) => (
                    <Link key={g.id} href="/goals" className="flex items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-muted">
                      <span className="font-medium">{g.name}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatINR(g.currentAmount)} / {formatINR(g.targetAmount)}
                      </span>
                    </Link>
                  ))}
                  {results.accounts.length + results.goals.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">No matching accounts or goals.</p>
                  )}
                </CardContent>
              </DesktopCard>
            </div>
          ))}
      </div>
    </>
  );
}

function TryChips({ suggestions, onPick }: { suggestions: string[]; onPick: (s: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="type-overline uppercase text-wl-fg-3">Try</p>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {suggestions.map((s) => (
          <Chip key={s} onClick={() => onPick(s)}>
            {s}
          </Chip>
        ))}
      </div>
    </div>
  );
}

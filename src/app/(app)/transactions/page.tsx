"use client";

import { compareTransactionsNewestFirst } from "@/lib/selectors";
import * as React from "react";
import {
  ArrowsLeftRightIcon,
  DotsThreeIcon,
  DownloadSimpleIcon,
  FunnelSimpleIcon,
  PencilSimpleIcon,
  ReceiptIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { Reveal } from "cube-motion/react";

import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { ActivityHeader } from "@/components/activity/activity-header";
import { FilterSheet, type ActivityFilterState } from "@/components/activity/filter-sheet";
import { useActivityMonth } from "@/components/activity/period-store";
import {
  EMPTY_FILTERS,
  inWindow,
  resolveDateWindow,
  transactionMatches,
  type DateMode,
  type TransactionFilterValues,
} from "@/components/activity/transaction-filters";
import { MobileAddTransactionSheet } from "@/components/mobile/add-transaction-sheet";
import { MobileTransactionDetailSheet } from "@/components/mobile/transaction-detail-sheet";
import { MobileTransactionRow } from "@/components/finance/mobile-transaction-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/finance/empty-state";
import { FilterBar } from "@/components/finance/filter-bar";
import { resolveIcon } from "@/components/finance/icon-map";
import { MerchantIcon } from "@/components/finance/merchant-icon";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card as MobileCardPrimitive,
  Chip,
  EmptyState as MobileEmptyState,
  ListCard,
  MobileScreen,
  SearchField,
} from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { formatINR } from "@/lib/calculations";
import { cn } from "@/lib/utils";
import type { Category, Transaction, TransactionType } from "@/lib/types";
import { toast } from "sonner";

const TYPE_BADGE: Record<TransactionType, "default" | "positive" | "secondary"> = {
  expense: "secondary",
  income: "positive",
  transfer: "default",
  investment: "default",
};

const PAGE_SIZE = 12;

const FALLBACK_CATEGORY: Category = {
  id: "",
  name: "Other",
  kind: "expense",
  icon: "MoreHorizontal",
  color: "chart-9",
};

const MOBILE_TYPE_CHIPS = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfers" },
];

/** Figma day header right side: the day's net (income − expenses), e.g. "−₹656". */
function signedINR(net: number): string {
  if (net === 0) return formatINR(0);
  return `${net > 0 ? "+" : "−"}${formatINR(Math.abs(net))}`;
}

/** Figma "Stat tile" (20:75) without the delta badge. */
function StatTile({ label, value, valueClassName }: { label: string; value: string; valueClassName?: string }) {
  return (
    <MobileCardPrimitive className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-wl-lg p-4">
      <p className="truncate type-body-s text-wl-fg-2">{label}</p>
      <p className={cn("truncate type-num-l tabular-nums", valueClassName ?? "text-wl-fg")}>{value}</p>
    </MobileCardPrimitive>
  );
}

export default function TransactionsPage() {
  const { transactions, accounts, categories, deleteTransaction, deleteTransactions } = useAppStore();

  function getCategory(id: string): Category {
    return categories.find((c) => c.id === id) ?? FALLBACK_CATEGORY;
  }

  function getAccount(id: string) {
    return accounts.find((a) => a.id === id);
  }

  const [search, setSearch] = React.useState("");
  const [type, setType] = React.useState<string>("all");
  const [categoryId, setCategoryId] = React.useState<string>("all");
  const [accountId, setAccountId] = React.useState<string>("all");
  const [minAmount, setMinAmount] = React.useState("");
  const [maxAmount, setMaxAmount] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<Transaction | null>(null);
  const [mobileCreateOpen, setMobileCreateOpen] = React.useState(false);
  const [mobileDetail, setMobileDetail] = React.useState<Transaction | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  // Mobile Activity's Date filter (Figma Filters sheet) — relative to the
  // Activity month chosen in the top bar's month picker.
  const [mobileDateMode, setMobileDateMode] = React.useState<DateMode>("month");
  const [mobileCustomRange, setMobileCustomRange] = React.useState<{ start: Date; end: Date } | null>(null);
  const activityMonth = useActivityMonth();

  // Picking a new Activity month resets the Date filter to that month.
  const [lastActivityMonth, setLastActivityMonth] = React.useState(activityMonth);
  if (lastActivityMonth !== activityMonth) {
    setLastActivityMonth(activityMonth);
    setMobileDateMode("month");
  }

  const filterValues: TransactionFilterValues = { type, categoryId, accountId, minAmount, maxAmount };

  const activeCount = [type !== "all", categoryId !== "all", accountId !== "all", !!minAmount, !!maxAmount].filter(
    Boolean
  ).length;

  const filtered = React.useMemo(() => {
    const f: TransactionFilterValues = { type, categoryId, accountId, minAmount, maxAmount };
    return transactions
      .filter((t) => transactionMatches(t, f, search))
      .sort(compareTransactionsNewestFirst);
  }, [transactions, search, type, categoryId, accountId, minAmount, maxAmount]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Back to page 1 whenever the filters change (render-time reset, no effect).
  const filterKey = [search, type, categoryId, accountId, minAmount, maxAmount].join("|");
  const [lastFilterKey, setLastFilterKey] = React.useState(filterKey);
  if (lastFilterKey !== filterKey) {
    setLastFilterKey(filterKey);
    setPage(1);
  }

  // Mobile: `filtered` applies search + type/category/account/amount; the
  // Date filter layers on top, then rows are grouped by day.
  const mobileWindow = resolveDateWindow(mobileDateMode, activityMonth, mobileCustomRange);
  const mobileFiltered = filtered.filter((t) => inWindow(t, mobileWindow));
  const mobileGroups: { key: string; label: string; net: number; items: Transaction[] }[] = [];
  for (const t of mobileFiltered) {
    const key = t.date.slice(0, 10);
    const lastGroup = mobileGroups[mobileGroups.length - 1];
    const delta = t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0;
    if (lastGroup && lastGroup.key === key) {
      lastGroup.items.push(t);
      lastGroup.net += delta;
    } else {
      const label = new Date(key + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
      mobileGroups.push({ key, label, net: delta, items: [t] });
    }
  }

  const mobileFilterState: ActivityFilterState = {
    filters: filterValues,
    dateMode: mobileDateMode,
    custom: mobileCustomRange,
  };

  function countForDraft(draft: ActivityFilterState): number {
    const w = resolveDateWindow(draft.dateMode, activityMonth, draft.custom);
    return transactions.filter((t) => transactionMatches(t, draft.filters, search) && inWindow(t, w)).length;
  }

  function applyMobileFilters(next: ActivityFilterState) {
    setType(next.filters.type);
    setCategoryId(next.filters.categoryId);
    setAccountId(next.filters.accountId);
    setMinAmount(next.filters.minAmount);
    setMaxAmount(next.filters.maxAmount);
    setMobileDateMode(next.dateMode);
    setMobileCustomRange(next.custom);
  }

  function resetMobileFilters() {
    applyMobileFilters({ filters: EMPTY_FILTERS, dateMode: "month", custom: null });
    setSearch("");
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelected((prev) => (prev.size === pageItems.length ? new Set() : new Set(pageItems.map((t) => t.id))));
  }

  function exportCsv(rows: Transaction[]) {
    const header = ["Date", "Merchant", "Category", "Account", "Type", "Amount"];
    const lines = rows.map((t) => {
      const category = getCategory(t.categoryId);
      const account = getAccount(t.accountId);
      return [t.date, t.merchant, category.name, account?.name ?? "", t.type, t.amount].join(",");
    });
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} transaction${rows.length === 1 ? "" : "s"}`);
  }

  function handleBulkDelete() {
    deleteTransactions(Array.from(selected));
    toast.success(`Deleted ${selected.size} transaction${selected.size === 1 ? "" : "s"}`);
    setSelected(new Set());
  }

  // Filters beyond the type chips (category / account / amount / date).
  const mobileExtraFilters =
    [categoryId !== "all", accountId !== "all", !!minAmount, !!maxAmount, mobileDateMode !== "month"].filter(Boolean).length;
  const hasMobileQuery = !!search || type !== "all" || mobileExtraFilters > 0;
  // Period totals for the stat tiles — ignore search/filters so they always
  // read as "this period", not "this filtered view".
  const mobilePeriodTxns = transactions.filter((t) => inWindow(t, mobileWindow));
  const mobileIn = mobilePeriodTxns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const mobileOut = mobilePeriodTxns.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const mobileEyebrow =
    mobileDateMode === "month"
      ? undefined
      : `${mobileWindow.label} · ${mobilePeriodTxns.length} transaction${mobilePeriodTxns.length === 1 ? "" : "s"}`;
  const mobileIsEmpty = mobilePeriodTxns.length === 0 && !hasMobileQuery;

  return (
    <>
      <MobileScreen backdrop>
        <ActivityHeader active="transactions" eyebrow={mobileEyebrow} />

        {mobileIsEmpty ? (
          <MobileEmptyState
            icon={ReceiptIcon}
            title="No transactions yet"
            description="Add one by hand, scan a UPI screenshot, or link your bank to import automatically."
            actionLabel="Add transaction"
            onAction={() => setMobileCreateOpen(true)}
          />
        ) : (
          <>
            <div className="flex gap-3">
              <StatTile label="Money in" value={formatINR(mobileIn)} valueClassName="text-wl-fg-success" />
              <StatTile label="Money out" value={formatINR(mobileOut)} />
            </div>

            <SearchField
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions"
              aria-label="Search transactions"
            />

            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              {MOBILE_TYPE_CHIPS.map((o) => (
                <Chip key={o.value} selected={type === o.value} onClick={() => setType(o.value)}>
                  {o.label}
                </Chip>
              ))}
              <Chip icon={FunnelSimpleIcon} selected={mobileExtraFilters > 0} onClick={() => setMobileFiltersOpen(true)}>
                {mobileExtraFilters > 0 ? `Filters · ${mobileExtraFilters}` : "Filters"}
              </Chip>
            </div>

            {mobileGroups.length === 0 ? (
              <MobileEmptyState
                icon={ReceiptIcon}
                title="No matches"
                description="Try a different search or filter."
                actionLabel="Clear filters"
                onAction={resetMobileFilters}
              />
            ) : (
              <Reveal as="div" targets="children" className="flex flex-col gap-3">
                {mobileGroups.map((group) => (
                  <section key={group.key} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between px-1 pt-2">
                      <h2 className="type-label-m text-wl-fg-2">{group.label}</h2>
                      <p className="type-caption text-wl-fg-3 tabular-nums">{signedINR(group.net)}</p>
                    </div>
                    <ListCard>
                      {group.items.map((t) => (
                        <MobileTransactionRow key={t.id} transaction={t} timeOnly onClick={() => setMobileDetail(t)} />
                      ))}
                    </ListCard>
                  </section>
                ))}
              </Reveal>
            )}
          </>
        )}
      </MobileScreen>

      {mobileCreateOpen && (
        <MobileAddTransactionSheet open={mobileCreateOpen} onOpenChange={setMobileCreateOpen} defaultType="expense" />
      )}
      <MobileTransactionDetailSheet
        transaction={mobileDetail}
        open={!!mobileDetail}
        onOpenChange={(v) => !v && setMobileDetail(null)}
      />
      {mobileFiltersOpen && (
        <FilterSheet
          open={mobileFiltersOpen}
          onOpenChange={setMobileFiltersOpen}
          value={mobileFilterState}
          monthKey={activityMonth}
          categories={categories}
          accounts={accounts}
          countFor={countForDraft}
          onApply={applyMobileFilters}
        />
      )}

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Transactions"
          description={`${filtered.length} transaction${filtered.length === 1 ? "" : "s"}${activeCount > 0 || search ? " match your filters" : ""}`}
          actions={
            <>
              <Button variant="outline" onClick={() => exportCsv(filtered)}>
                <DownloadSimpleIcon /> Export CSV
              </Button>
              <AddTransactionDialog />
            </>
          }
        />

        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={type} onValueChange={setType}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="expense">Expenses</TabsTrigger>
              <TabsTrigger value="income">Income</TabsTrigger>
              <TabsTrigger value="transfer">Transfers</TabsTrigger>
              <TabsTrigger value="investment">Investments</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="min-w-0 flex-1">
            <FilterBar
              search={search}
              onSearchChange={setSearch}
              activeCount={activeCount}
              onClearAll={() => {
                setType("all");
                setCategoryId("all");
                setAccountId("all");
                setMinAmount("");
                setMaxAmount("");
              }}
              filters={
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Type</Label>
                    <Select value={type} onValueChange={setType}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All types</SelectItem>
                        <SelectItem value="expense">Expense</SelectItem>
                        <SelectItem value="income">Income</SelectItem>
                        <SelectItem value="transfer">Transfer</SelectItem>
                        <SelectItem value="investment">Investment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Category</Label>
                    <Select value={categoryId} onValueChange={setCategoryId}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All categories</SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Account</Label>
                    <Select value={accountId} onValueChange={setAccountId}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All accounts</SelectItem>
                        {accounts.map((a) => (
                          <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Min amount</Label>
                      <Input value={minAmount} onChange={(e) => setMinAmount(e.target.value.replace(/[^0-9]/g, ""))} placeholder="0" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Max amount</Label>
                      <Input value={maxAmount} onChange={(e) => setMaxAmount(e.target.value.replace(/[^0-9]/g, ""))} placeholder="Any" />
                    </div>
                  </div>
                </>
              }
            />
          </div>
        </div>

        {selected.size > 0 && (
          <div className="shadow-soft flex items-center gap-2 rounded-full bg-foreground py-1.5 pr-1.5 pl-5 text-sm text-background">
            <span className="font-semibold">{selected.size} selected</span>
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="text-background hover:bg-background/15 hover:text-background"
                onClick={() => exportCsv(filtered.filter((t) => selected.has(t.id)))}
              >
                <DownloadSimpleIcon /> Export selected
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-background hover:bg-background/15 hover:text-background"
                onClick={handleBulkDelete}
              >
                <TrashIcon /> Delete
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSelected(new Set())}>
                Clear
              </Button>
            </div>
          </div>
        )}

        <Card className="overflow-hidden py-0">
          <CardContent className="px-0">
            {pageItems.length === 0 ? (
              <EmptyState
                icon={ArrowsLeftRightIcon}
                title="No transactions found"
                description={
                  activeCount > 0 || search
                    ? "Try adjusting your search or filters."
                    : "Add your first expense or income to get started."
                }
                action={<AddTransactionDialog />}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-12 w-10 pl-6">
                      <Checkbox
                        aria-label="Select all on this page"
                        checked={selected.size > 0 && selected.size === pageItems.length}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="h-12">Merchant</TableHead>
                    <TableHead className="h-12">Date</TableHead>
                    <TableHead className="h-12">Category</TableHead>
                    <TableHead className="h-12">Account</TableHead>
                    <TableHead className="h-12">Type</TableHead>
                    <TableHead className="h-12 text-right">Amount</TableHead>
                    <TableHead className="h-12 w-14 pr-6" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((t) => {
                    const category = getCategory(t.categoryId);
                    const account = getAccount(t.accountId);
                    const Icon = resolveIcon(category.icon);
                    const isPositive = t.type === "income";
                    const sign = isPositive ? "+" : t.type === "expense" ? "-" : "";
                    return (
                      <TableRow key={t.id} className="border-border/60" data-state={selected.has(t.id) ? "selected" : undefined}>
                        <TableCell className="py-3.5 pl-6">
                          <Checkbox
                            aria-label={`Select ${t.merchant}`}
                            checked={selected.has(t.id)}
                            onCheckedChange={() => toggleSelect(t.id)}
                          />
                        </TableCell>
                        <TableCell className="py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
                              <MerchantIcon merchant={t.merchant} categoryIcon={category.icon} className="size-4 text-foreground" />
                            </span>
                            <span className="font-semibold">{t.merchant}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5 text-muted-foreground">
                          {new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </TableCell>
                        <TableCell className="py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <Icon className="size-3.5" /> {category.name}
                          </span>
                        </TableCell>
                        <TableCell className="py-3.5 text-muted-foreground">{account?.name ?? "—"}</TableCell>
                        <TableCell className="py-3.5">
                          <Badge variant={TYPE_BADGE[t.type]} className="capitalize">{t.type}</Badge>
                        </TableCell>
                        <TableCell className={cn("py-3.5 text-right font-semibold tabular-nums", isPositive && "text-positive")}>
                          {sign}
                          {formatINR(t.amount)}
                        </TableCell>
                        <TableCell className="py-3.5 pr-6">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={`Actions for ${t.merchant}`}>
                                <DotsThreeIcon className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditing(t)}>
                                <PencilSimpleIcon /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => {
                                  deleteTransaction(t.id);
                                  toast.success("Transaction deleted");
                                }}
                              >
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

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}

      {editing && (
        <AddTransactionDialog
          trigger={null}
          editTransaction={editing}
          open={!!editing}
          onOpenChange={(v) => !v && setEditing(null)}
        />
      )}
      </div>
    </>
  );
}

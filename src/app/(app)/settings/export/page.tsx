"use client";

import * as React from "react";
import {
  BankIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  ChartPieIcon,
  ExportIcon,
  ReceiptIcon,
  TargetIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button, CategoryIcon, Chip, ListCard, ListRow, Toggle, fieldBoxClass } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import { exportAccounts, exportAllTransactions, exportBudgetsAndGoals, exportInvestments } from "../_lib/export";
import { Overline, SettingsField, SettingsSubpage } from "../_lib/settings-ui";

type Range = "all" | "month" | "3m" | "fy" | "12m";

const RANGES: { value: Range; label: string }[] = [
  { value: "fy", label: "This financial year" },
  { value: "month", label: "This month" },
  { value: "3m", label: "Last 3 months" },
  { value: "12m", label: "Last 12 months" },
  { value: "all", label: "All time" },
];

function rangeStart(range: Range, today: Date): Date | null {
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (range) {
    case "month":
      return new Date(y, m, 1);
    case "3m":
      return new Date(y, m - 2, 1);
    case "12m":
      return new Date(y, m - 11, 1);
    case "fy":
      // Indian financial year starts 1 April.
      return new Date(m >= 3 ? y : y - 1, 3, 1);
    default:
      return null;
  }
}

const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

// Figma "Settings · Export data" (66:12114 dark / 67:14952 light). CSV only —
// files are built on the device and downloaded straight away.
export default function SettingsExportPage() {
  const transactions = useAppStore((s) => s.transactions);
  const accounts = useAppStore((s) => s.accounts);
  const investments = useAppStore((s) => s.investments);
  const budgets = useAppStore((s) => s.budgets);
  const goals = useAppStore((s) => s.goals);
  const categories = useAppStore((s) => s.categories);

  const [range, setRange] = React.useState<Range>("fy");
  const [include, setInclude] = React.useState({ transactions: true, accounts: true, investments: true, plans: true });

  const today = React.useMemo(() => new Date(), []);
  const start = React.useMemo(() => rangeStart(range, today), [range, today]);
  const inRange = React.useMemo(() => {
    if (!start) return transactions;
    const from = isoDay(start);
    return transactions.filter((t) => t.date.slice(0, 10) >= from);
  }, [transactions, start]);
  const rangeText = start ? `${fmtDate(start)} – ${fmtDate(today)}` : "Everything you’ve recorded";
  const nothingSelected = !Object.values(include).some(Boolean);

  function runExport() {
    if (include.transactions) exportAllTransactions(inRange);
    if (include.accounts) exportAccounts(accounts);
    if (include.investments) exportInvestments(investments);
    if (include.plans) exportBudgetsAndGoals(budgets, goals, categories);
    if (!include.transactions) toast.success("Export ready");
  }

  const setOne = (key: keyof typeof include) => (v: boolean) => setInclude((s) => ({ ...s, [key]: v }));

  return (
    <SettingsSubpage title="Export data" description="Download your data as CSV files.">
      <Overline>Format</Overline>
      <div className="flex gap-2">
        <Chip selected>CSV</Chip>
      </div>

      <SettingsField label="Date range" helper={`${rangeText} · applies to transactions`}>
        {(id) => (
          <div className={fieldBoxClass}>
            <CalendarBlankIcon className="size-5 shrink-0 text-wl-fg" weight="fill" />
            <select
              id={id}
              value={range}
              onChange={(e) => setRange(e.target.value as Range)}
              className="h-full min-w-0 flex-1 appearance-none bg-transparent text-wl-fg outline-none"
            >
              {RANGES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <CaretDownIcon className="pointer-events-none size-5 shrink-0 text-wl-fg" weight="bold" />
          </div>
        )}
      </SettingsField>

      <Overline>Include</Overline>
      <ListCard>
        <ListRow
          leading={<CategoryIcon icon={ReceiptIcon} tone="amber" />}
          title="Transactions"
          subtitle={plural(inRange.length, "row")}
          trailing={<Toggle checked={include.transactions} onCheckedChange={setOne("transactions")} label="Include transactions" />}
        />
        <ListRow
          leading={<CategoryIcon icon={BankIcon} tone="blue" />}
          title="Accounts & balances"
          subtitle={plural(accounts.length, "account")}
          trailing={<Toggle checked={include.accounts} onCheckedChange={setOne("accounts")} label="Include accounts" />}
        />
        <ListRow
          leading={<CategoryIcon icon={ChartPieIcon} tone="violet" />}
          title="Investments"
          subtitle={plural(investments.length, "holding")}
          trailing={<Toggle checked={include.investments} onCheckedChange={setOne("investments")} label="Include investments" />}
        />
        <ListRow
          leading={<CategoryIcon icon={TargetIcon} tone="green" />}
          title="Budgets & goals"
          subtitle={plural(budgets.length + goals.length, "item")}
          trailing={<Toggle checked={include.plans} onCheckedChange={setOne("plans")} label="Include budgets and goals" />}
        />
      </ListCard>

      <div className="flex items-center gap-2.5 rounded-wl-md bg-wl-brand-subtle px-3.5 py-3">
        <CategoryIcon icon={ExportIcon} tone="violet" size="s" />
        <p className="min-w-0 flex-1 type-body-s text-wl-fg-brand">
          Files are created on this device and download straight away — one CSV per section. Nothing is uploaded.
        </p>
      </div>

      <Button fullWidth leadingIcon={ExportIcon} iconWeight="fill" onClick={runExport} disabled={nothingSelected}>
        {include.transactions ? `Export ${plural(inRange.length, "transaction")}` : "Export"}
      </Button>
    </SettingsSubpage>
  );
}

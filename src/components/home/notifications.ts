import {
  BriefcaseIcon,
  CalendarBlankIcon,
  ChartBarIcon,
  CreditCardIcon,
  SparkleIcon,
  TrendUpIcon,
  type Icon,
} from "@phosphor-icons/react";

import { resolveIcon, categoryTone } from "@/components/finance/icon-map";
import type { Tone } from "@/components/mobile/ui";
import { formatINR } from "@/lib/calculations";
import { generateInsights } from "@/lib/insights";
import { budgetLinesForMonth, getCurrentMonthKey } from "@/lib/selectors";
import type { Account, Budget, Category, FIREProfile, Liability, Transaction } from "@/lib/types";
import { upcomingDues } from "./upcoming";

// Notifications are derived — never stored — from the same data the rest
// of the app reads: dues projected from liabilities, budgets at/over 80%,
// deterministic insights, and recent ledger events (weekly spend, income
// credited, investments processed). Ids are stable per event so "mark all
// as read" can remember what was dismissed.

export interface AppNotification {
  id: string;
  group: "today" | "earlier";
  icon: Icon;
  tone: Tone;
  title: string;
  subtitle: string;
  href: string;
}

const DAY = 86_400_000;

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isoDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function deriveNotifications(
  data: {
    transactions: Transaction[];
    categories: Category[];
    accounts: Account[];
    budgets: Budget[];
    liabilities: Liability[];
    fireProfile: FIREProfile;
    portfolioValue: number;
  },
  now: Date = new Date()
): AppNotification[] {
  const { transactions, categories, accounts, budgets, liabilities, fireProfile, portfolioValue } = data;
  const today = startOfDay(now);
  const monthKey = getCurrentMonthKey(now);
  const out: AppNotification[] = [];
  const accountName = (id: string) => accounts.find((a) => a.id === id)?.name;

  // ── Today: dues in the next 7 days ──
  for (const due of upcomingDues(liabilities, transactions, accounts, now)) {
    if (!due.dueDate || due.daysUntil === null || due.daysUntil > 7) continue;
    const when = due.daysUntil <= 0 ? "due today" : due.daysUntil === 1 ? "due tomorrow" : `due in ${due.daysUntil} days`;
    const isCard = due.liability.type === "credit_card";
    out.push({
      id: `due:${due.id}:${isoDay(due.dueDate)}`,
      group: "today",
      icon: isCard ? CreditCardIcon : CalendarBlankIcon,
      tone: isCard ? "pink" : "amber",
      title: `${due.title} ${when}`,
      subtitle: [formatINR(due.amount), due.accountName].filter(Boolean).join(" · "),
      href: "/debts",
    });
  }

  // ── Today: budgets at 80% or more ──
  for (const line of budgetLinesForMonth(budgets, transactions, categories, monthKey)) {
    if (line.pct < 80) continue;
    const over = line.pct > 100;
    out.push({
      id: `budget:${line.budget.id}:${monthKey}:${over ? "over" : "near"}`,
      group: "today",
      icon: resolveIcon(line.category.icon),
      tone: categoryTone(line.category),
      title: over ? `Over budget on ${line.category.name}` : `${line.category.name} budget at ${Math.round(line.pct)}%`,
      subtitle: `${formatINR(line.spent)} of ${formatINR(line.budget.limit)} used`,
      href: "/budget",
    });
  }

  // ── Today: insights (budget overage is already covered above) ──
  const insights = generateInsights({
    transactions,
    categories,
    budgets,
    netWorthHistory: [],
    fireProfile,
    currentPortfolioValue: portfolioValue,
    currentMonthKey: monthKey,
  }).filter((i) => !i.id.startsWith("insight_over_budget_"));
  for (const insight of insights) {
    out.push({
      id: `${insight.id}:${monthKey}`,
      group: "today",
      icon: SparkleIcon,
      tone: "violet",
      title: insight.title,
      subtitle: insight.description,
      href: "/reports",
    });
  }

  // Weekly summary: the last full Mon–Sun week.
  const dow = (today.getDay() + 6) % 7; // 0 = Monday
  const weekEnd = new Date(today.getTime() - dow * DAY); // this Monday 00:00
  const weekStart = new Date(weekEnd.getTime() - 7 * DAY);
  const lastWeekSpend = transactions
    .filter((t) => t.type === "expense")
    .filter((t) => {
      const d = new Date(t.date);
      return d >= weekStart && d < weekEnd;
    })
    .reduce((s, t) => s + t.amount, 0);
  if (lastWeekSpend > 0) {
    out.push({
      id: `weekly:${isoDay(weekStart)}`,
      group: "earlier",
      icon: ChartBarIcon,
      tone: "blue",
      title: "Weekly summary ready",
      subtitle: `You spent ${formatINR(lastWeekSpend, { compact: true })} last week`,
      href: "/reports",
    });
  }

  // ── Ledger events: today's go under Today, the last two weeks under Earlier ──
  const since = new Date(today.getTime() - 14 * DAY);
  const recent = transactions.filter((t) => new Date(t.date) >= since);
  const groupOf = (iso: string): AppNotification["group"] => (startOfDay(new Date(iso)) >= today ? "today" : "earlier");

  const incomes = recent
    .filter((t) => t.type === "income")
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 2);
  for (const t of incomes) {
    const category = categories.find((c) => c.id === t.categoryId)?.name;
    out.push({
      id: `income:${t.id}`,
      group: groupOf(t.date),
      icon: BriefcaseIcon,
      tone: "green",
      title: `${category ?? t.merchant} credited`,
      subtitle: [`+${formatINR(t.amount)}`, accountName(t.accountId)].filter(Boolean).join(" · "),
      href: "/transactions",
    });
  }

  const invested = recent.filter((t) => t.type === "investment");
  if (invested.length > 0) {
    const total = invested.reduce((s, t) => s + t.amount, 0);
    const holdings = new Set(invested.map((t) => t.investmentId ?? t.merchant)).size;
    const latest = invested.reduce((a, b) => (new Date(a.date) > new Date(b.date) ? a : b));
    out.push({
      id: `invest:${latest.id}`,
      group: groupOf(latest.date),
      icon: TrendUpIcon,
      tone: "violet",
      title: invested.length > 1 ? "Investments processed" : "Investment processed",
      subtitle: `${formatINR(total)} across ${holdings} ${holdings === 1 ? "holding" : "holdings"}`,
      href: "/investments",
    });
  }

  return out;
}

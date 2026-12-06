import type { Account, Liability, Transaction } from "@/lib/types";

// Upcoming bills / EMIs, derived from real liabilities. Liabilities carry no
// explicit due date, so the next due date is projected one month on from
// the most recent payment logged against the liability (rolled forward to
// today or later). Liabilities with no payment history are still listed,
// just without a date.

export interface UpcomingDue {
  id: string;
  liability: Liability;
  title: string;
  /** Amount due: the EMI for loans, the outstanding bill for credit cards. */
  amount: number;
  /** Minimum due for credit cards (the configured monthly payment), if any. */
  minimumDue?: number;
  dueDate: Date | null;
  /** Whole days from today to dueDate (0 = today). */
  daysUntil: number | null;
  accountName?: string;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addMonths(d: Date, n: number): Date {
  const day = d.getDate();
  const next = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));
  return next;
}

export function upcomingDues(
  liabilities: Liability[],
  transactions: Transaction[],
  accounts: Account[],
  today: Date = new Date()
): UpcomingDue[] {
  const t0 = startOfDay(today);
  const dues: UpcomingDue[] = [];

  for (const l of liabilities) {
    if (l.outstanding <= 0) continue;
    const isCard = l.type === "credit_card";
    const amount = isCard ? l.outstanding : l.monthlyPayment;
    if (amount <= 0) continue;

    const lastPayment = transactions
      .filter((t) => t.liabilityId === l.id)
      .reduce<Date | null>((latest, t) => {
        const d = new Date(t.date);
        return !latest || d > latest ? d : latest;
      }, null);

    let dueDate: Date | null = null;
    if (lastPayment) {
      dueDate = addMonths(startOfDay(lastPayment), 1);
      let guard = 0;
      while (dueDate < t0 && guard++ < 240) dueDate = addMonths(dueDate, 1);
    }

    const account = l.accountId ? accounts.find((a) => a.id === l.accountId) : undefined;
    dues.push({
      id: l.id,
      liability: l,
      title: isCard ? `${l.name} bill` : /emi/i.test(l.name) ? l.name : `${l.name} EMI`,
      amount,
      minimumDue: isCard && l.monthlyPayment > 0 ? l.monthlyPayment : undefined,
      dueDate,
      daysUntil: dueDate ? Math.round((dueDate.getTime() - t0.getTime()) / 86_400_000) : null,
      accountName: account?.name,
    });
  }

  // Dated items first (soonest first), then undated by amount.
  return dues.sort((a, b) => {
    if (a.dueDate && b.dueDate) return a.dueDate.getTime() - b.dueDate.getTime();
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return b.amount - a.amount;
  });
}

export function dueInLabel(days: number): string {
  if (days <= 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

export function shortDate(d: Date): string {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

import type { Icon } from "@phosphor-icons/react";
import {
  SquaresFourIcon,
  ArrowsLeftRightIcon,
  WalletIcon,
  ChartLineUpIcon,
  BankIcon,
  CreditCardIcon,
  FireIcon,
  TargetIcon,
  ChartPieIcon,
  GearSixIcon,
  StackIcon,
  HouseIcon,
  ChartBarIcon,
  DotsThreeIcon,
} from "@phosphor-icons/react";

export interface NavItem {
  title: string;
  href: string;
  icon: Icon;
}

// Desktop sidebar.
export const primaryNav: NavItem[] = [
  { title: "Overview", href: "/overview", icon: SquaresFourIcon },
  { title: "Transactions", href: "/transactions", icon: ArrowsLeftRightIcon },
  { title: "Budget", href: "/budget", icon: WalletIcon },
  { title: "Investments", href: "/investments", icon: ChartLineUpIcon },
  { title: "Net Worth", href: "/net-worth", icon: BankIcon },
  { title: "Debts", href: "/debts", icon: CreditCardIcon },
  { title: "FIRE", href: "/fire", icon: FireIcon },
  { title: "Goals", href: "/goals", icon: TargetIcon },
  { title: "Reports", href: "/reports", icon: ChartPieIcon },
  { title: "Accounts", href: "/accounts", icon: StackIcon },
];

export interface MobileTab extends NavItem {
  /** Route prefixes that keep this tab highlighted (its pushed screens). */
  match: string[];
}

// Mobile floating tab bar (Figma "Tab bar") — the new IA: Home · Activity ·
// Wealth · Plan, plus a detached FAB that opens the Add sheet.
export const mobileTabs: MobileTab[] = [
  { title: "Home", href: "/overview", icon: HouseIcon, match: ["/overview", "/search", "/notifications"] },
  { title: "Activity", href: "/transactions", icon: ChartBarIcon, match: ["/transactions", "/budget", "/reports"] },
  {
    title: "Wealth",
    href: "/net-worth",
    icon: WalletIcon,
    match: ["/net-worth", "/accounts", "/investments", "/debts", "/other-assets"],
  },
  { title: "Plan", href: "/goals", icon: TargetIcon, match: ["/goals", "/fire", "/recurring"] },
];

/** @deprecated The mobile IA no longer has a More tab; kept for /more. */
export const mobileMoreTab: NavItem = { title: "More", href: "/more", icon: DotsThreeIcon };

// The /more page's list (still reachable by URL).
export const moreNav: NavItem[] = [
  { title: "Investments", href: "/investments", icon: ChartLineUpIcon },
  { title: "Net Worth", href: "/net-worth", icon: BankIcon },
  { title: "Debts", href: "/debts", icon: CreditCardIcon },
  { title: "Goals", href: "/goals", icon: TargetIcon },
  { title: "FIRE planner", href: "/fire", icon: FireIcon },
  { title: "Reports", href: "/reports", icon: ChartPieIcon },
  { title: "Accounts", href: "/accounts", icon: StackIcon },
  { title: "Settings", href: "/settings", icon: GearSixIcon },
];

export const bottomNav: NavItem[] = [{ title: "Settings", href: "/settings", icon: GearSixIcon }];

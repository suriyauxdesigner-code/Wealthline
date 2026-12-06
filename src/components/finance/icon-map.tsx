import {
  AirplaneTiltIcon,
  ArrowsLeftRightIcon,
  BriefcaseIcon,
  CarIcon,
  DotsThreeIcon,
  FilmStripIcon,
  ForkKnifeIcon,
  GiftIcon,
  HeartbeatIcon,
  HouseIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  TargetIcon,
  TrendUpIcon,
  WalletIcon,
  type Icon,
} from "@phosphor-icons/react";

import type { Tone } from "@/components/mobile/ui";

// Category / goal icons are stored by name (the original lucide names, so
// existing database rows keep resolving). Each maps to the Phosphor glyph
// used in the Figma design system.
export const ICONS: Record<string, Icon> = {
  Home: HouseIcon,
  UtensilsCrossed: ForkKnifeIcon,
  Car: CarIcon,
  ShoppingBag: ShoppingBagIcon,
  ShoppingCart: ShoppingCartIcon,
  Clapperboard: FilmStripIcon,
  Plane: AirplaneTiltIcon,
  Receipt: ReceiptIcon,
  HeartPulse: HeartbeatIcon,
  MoreHorizontal: DotsThreeIcon,
  Wallet: WalletIcon,
  Briefcase: BriefcaseIcon,
  ArrowLeftRight: ArrowsLeftRightIcon,
  TrendingUp: TrendUpIcon,
  ShieldCheck: ShieldCheckIcon,
  Target: TargetIcon,
  Gift: GiftIcon,
};

export function resolveIcon(name: string): Icon {
  return ICONS[name] ?? DotsThreeIcon;
}

// Category tone rule from the design system ("Category icon" component):
// Food=Amber, Shopping=Violet, Transport=Blue, Bills=Teal,
// Health/Fees=Pink, Income=Green, Accounts/neutral=Neutral.
const TONES: Record<string, Tone> = {
  UtensilsCrossed: "amber",
  ShoppingBag: "violet",
  ShoppingCart: "violet",
  Clapperboard: "violet",
  Car: "blue",
  Plane: "blue",
  Home: "blue",
  Receipt: "teal",
  HeartPulse: "pink",
  ShieldCheck: "pink",
  Briefcase: "green",
  TrendingUp: "violet",
  Gift: "pink",
  Target: "violet",
};

export function categoryTone(category: { icon: string; kind?: string } | undefined): Tone {
  if (!category) return "neutral";
  if (category.kind === "income") return "green";
  if (category.kind === "transfer") return "neutral";
  return TONES[category.icon] ?? "neutral";
}

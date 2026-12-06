"use client";

import * as React from "react";
import {
  BankIcon,
  ChartLineUpIcon,
  CreditCardIcon,
  PiggyBankIcon,
  WalletIcon,
  type Icon,
  type IconWeight,
} from "@phosphor-icons/react";

import { BrandLogo } from "./merchant-icon";
import { CategoryIcon, type Tone } from "@/components/mobile/ui";
import { getCachedBrand } from "@/lib/merchant-brand-cache";
import { resolveMerchantIcon } from "@/lib/merchant-icons";
import { cn } from "@/lib/utils";
import type { AccountGroup } from "@/lib/types";

// Figma glyphs per account group: bank, wallet (cash), credit-card, a
// rising chart for investment accounts, piggy-bank for anything else.
export const ACCOUNT_GROUP_ICON: Record<AccountGroup, Icon> = {
  cash: WalletIcon,
  bank: BankIcon,
  credit: CreditCardIcon,
  investment: ChartLineUpIcon,
  other: PiggyBankIcon,
};

// Category-icon tone per group (Figma "Category icon": accounts = Neutral,
// cash wallet = Green, cards = Pink, investments = Violet).
export const ACCOUNT_GROUP_TONE: Record<AccountGroup, Tone> = {
  cash: "green",
  bank: "neutral",
  credit: "pink",
  investment: "violet",
  other: "neutral",
};

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

interface AccountIconProps {
  name: string;
  institution?: string;
  group: AccountGroup;
  className?: string;
  style?: React.CSSProperties;
  /** Phosphor weight for the group-icon fallback. Defaults to "fill" (mobile). */
  weight?: IconWeight;
  /** @deprecated lucide-era prop — any value switches the fallback to the regular (outline) weight. */
  strokeWidth?: number;
}

// Same priority order as MerchantIcon, applied to accounts: a Brandfetch
// logo the user has matched to this institution (cached when they picked it
// from the bank/institution search), then a Simple Icons brand match, then
// the account group's own icon (bank/credit card/etc.) as fallback.
// Matches on the institution name first (e.g. "State Bank of India") since
// that's the actual brand, falling back to the account's own label (e.g.
// "Groww") when institution isn't set.
export function AccountIcon({ name, institution, group, className, style, weight, strokeWidth }: AccountIconProps) {
  const trimmedInstitution = institution?.trim();
  const matchName = trimmedInstitution && trimmedInstitution !== "—" ? trimmedInstitution : name;
  // Read the cached Brandfetch match from localStorage as an external store:
  // null on the server / first paint (so markup matches), the live value
  // after hydration — including right after the user picks a bank logo.
  const cachedDomain = React.useSyncExternalStore(
    subscribeToStorage,
    () => getCachedBrand(matchName)?.domain ?? null,
    () => null
  );

  const brand = resolveMerchantIcon(matchName);
  const GroupIcon = ACCOUNT_GROUP_ICON[group];
  const fallback = brand ? (
    <svg role="img" viewBox="0 0 24 24" className={className} style={{ ...style, color: `#${brand.hex}` }} fill="currentColor">
      <title>{brand.title}</title>
      <path d={brand.path} />
    </svg>
  ) : (
    <GroupIcon className={className} style={style} weight={weight ?? (strokeWidth ? "regular" : "fill")} />
  );

  return <BrandLogo domain={cachedDomain} fallback={fallback} className={className} style={style} />;
}

/**
 * Account avatar as a Figma "Category icon" tile: the bank/wallet brand
 * logo when one resolves, otherwise the group glyph on the group's tone.
 */
export function AccountTileIcon({
  name,
  institution,
  group,
  size = "m",
  className,
}: {
  name: string;
  institution?: string;
  group: AccountGroup;
  size?: "m" | "s";
  className?: string;
}) {
  return (
    <CategoryIcon tone={ACCOUNT_GROUP_TONE[group]} size={size} className={className}>
      <AccountIcon
        name={name}
        institution={institution}
        group={group}
        className={cn("shrink-0 rounded-wl-xs object-contain", size === "m" ? "size-5" : "size-[18px]")}
      />
    </CategoryIcon>
  );
}

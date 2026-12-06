"use client";

import { MerchantIcon } from "@/components/finance/merchant-icon";
import { MobileBrandSearchField } from "./brand-search-field";
import type { MerchantSuggestion } from "@/hooks/use-merchant-suggestions";

interface MobileMerchantFieldProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onSelectBrand?: (brand: MerchantSuggestion) => void;
  pastMerchantNames: string[];
  categoryIcon: string;
  invalid?: boolean;
}

// Merchant-specific instance of MobileBrandSearchField: the live preview
// icon (Brandfetch logo → Simple Icons → category glyph, via MerchantIcon)
// falls back to the transaction's category icon.
export function MobileMerchantField({
  label,
  placeholder,
  value,
  onChange,
  onSelectBrand,
  pastMerchantNames,
  categoryIcon,
  invalid,
}: MobileMerchantFieldProps) {
  return (
    <MobileBrandSearchField
      label={label}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      onSelectBrand={onSelectBrand}
      pastNames={pastMerchantNames}
      invalid={invalid}
      icon={<MerchantIcon merchant={value} categoryIcon={categoryIcon} className="size-5 shrink-0 rounded-wl-xs text-wl-fg-2" weight="fill" />}
    />
  );
}

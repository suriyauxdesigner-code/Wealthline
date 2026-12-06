"use client";

import * as React from "react";

import { Field, fieldBoxClass } from "./ui";
import { BrandLogo } from "@/components/finance/merchant-icon";
import { cn } from "@/lib/utils";
import { setCachedBrand } from "@/lib/merchant-brand-cache";
import { resolveMerchantIcon, merchantInitials } from "@/lib/merchant-icons";
import { useMerchantSuggestions, type MerchantSuggestion } from "@/hooks/use-merchant-suggestions";

function SuggestionIcon({ suggestion }: { suggestion: MerchantSuggestion }) {
  const brand = resolveMerchantIcon(suggestion.name);
  const fallback = brand ? (
    <svg role="img" viewBox="0 0 24 24" className="size-6 shrink-0" style={{ color: `#${brand.hex}` }} fill="currentColor">
      <path d={brand.path} />
    </svg>
  ) : (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-wl-xs bg-wl-surface-3 type-caption text-wl-fg-2">
      {merchantInitials(suggestion.name)}
    </span>
  );
  return <BrandLogo domain={suggestion.domain} fallback={fallback} className="size-6 shrink-0 rounded-wl-xs object-contain" />;
}

interface MobileBrandSearchFieldProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onSelectBrand?: (brand: MerchantSuggestion) => void;
  pastNames: string[];
  /** Already-resolved leading icon — callers decide their own fallback chain (category icon, account-group icon, etc.). Shown once there's a value. */
  icon: React.ReactNode;
  invalid?: boolean;
}

// Figma "Input" (9:74) shared by any free-text field that benefits
// from brand search (merchant, account institution, …): a live icon
// preview plus a suggestion dropdown (the caller's own past values first, a
// debounced Brandfetch search appended). Typing without picking a
// suggestion works exactly like a plain text field.
export function MobileBrandSearchField({
  label,
  placeholder,
  value,
  onChange,
  onSelectBrand,
  pastNames,
  icon,
  invalid,
}: MobileBrandSearchFieldProps) {
  const [open, setOpen] = React.useState(false);
  const { suggestions } = useMerchantSuggestions(value, pastNames);

  function select(s: MerchantSuggestion) {
    onChange(s.name);
    if (s.domain) {
      setCachedBrand(s.name, { name: s.name, domain: s.domain, icon: s.icon });
      onSelectBrand?.(s);
    }
    setOpen(false);
  }

  return (
    <Field label={label} className="relative">
      <div className={cn(fieldBoxClass, invalid && "border-[1.5px] border-wl-danger focus-within:border-wl-danger")}>
        {value.trim() && icon}
        <input
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          placeholder={placeholder}
          autoComplete="off"
          aria-label={label}
          aria-invalid={invalid || undefined}
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-wl-fg-3"
        />
      </div>
      {open && suggestions.length > 0 && (
        <div className="absolute inset-x-0 top-full z-10 mt-1 flex max-h-64 flex-col gap-0.5 overflow-y-auto rounded-wl-lg border border-wl-line bg-wl-surface p-1 shadow-wl-float animate-in fade-in-0 slide-in-from-top-1">
          {suggestions.map((s, i) => (
            <button
              key={`${s.domain ?? s.name}-${i}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(s)}
              className="flex items-center gap-2.5 rounded-wl-sm px-3 py-2.5 text-left transition-colors active:bg-wl-surface-2"
            >
              <SuggestionIcon suggestion={s} />
              <span className="truncate type-label-m text-wl-fg">{s.name}</span>
            </button>
          ))}
        </div>
      )}
    </Field>
  );
}

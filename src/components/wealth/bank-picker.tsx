"use client";

import * as React from "react";
import { CaretRightIcon, PlusIcon } from "@phosphor-icons/react";

import { AccountTileIcon } from "@/components/finance/account-icon";
import { SearchField } from "@/components/mobile/ui";
import { useMerchantSuggestions, type MerchantSuggestion } from "@/hooks/use-merchant-suggestions";
import { setCachedBrand } from "@/lib/merchant-brand-cache";
import { cn } from "@/lib/utils";

// Shown before the user types — the most common Indian banks / wallets.
// Brand logos still resolve through AccountIcon (cached Brandfetch match,
// then Simple Icons, then the group glyph).
const POPULAR: Record<"bank" | "wallet", string[]> = {
  bank: ["HDFC Bank", "State Bank of India", "ICICI Bank", "Axis Bank", "Kotak Mahindra Bank", "Indian Overseas Bank"],
  wallet: ["Cash", "Paytm", "Amazon Pay", "PhonePe", "Google Pay"],
};

/**
 * Figma "Sheet · Add account 2" body: search field + list of banks. Typing
 * runs the same suggestion source as every brand field (the user's past
 * institutions, cached brands, then a debounced Brandfetch search); picking
 * a Brandfetch result caches its logo so the account shows it everywhere.
 */
export function BankPicker({
  kind,
  pastNames,
  selected,
  onSelect,
}: {
  kind: "bank" | "wallet";
  pastNames: string[];
  selected?: string;
  onSelect: (name: string) => void;
}) {
  const [query, setQuery] = React.useState("");
  const { suggestions, loading } = useMerchantSuggestions(query, pastNames);
  const trimmed = query.trim();

  const rows: { name: string; suggestion?: MerchantSuggestion }[] = trimmed
    ? suggestions.map((s) => ({ name: s.name, suggestion: s }))
    : Array.from(new Set([...pastNames, ...POPULAR[kind]])).map((name) => ({ name }));
  const hasExact = rows.some((r) => r.name.toLowerCase() === trimmed.toLowerCase());

  function pick(name: string, suggestion?: MerchantSuggestion) {
    if (suggestion?.domain) {
      setCachedBrand(suggestion.name, { name: suggestion.name, domain: suggestion.domain, icon: suggestion.icon });
    }
    onSelect(name);
  }

  const group = kind === "bank" ? "bank" : "cash";

  return (
    <div className="flex flex-col gap-3.5">
      <SearchField
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={kind === "bank" ? "Search banks" : "Search wallets"}
        autoComplete="off"
        aria-label={kind === "bank" ? "Search banks" : "Search wallets"}
      />
      <div className="flex flex-col overflow-hidden rounded-wl-xl border border-wl-line-subtle bg-wl-surface-2 py-1">
        {rows.map((r) => (
          <button
            key={r.suggestion?.domain ?? r.name}
            type="button"
            onClick={() => pick(r.name, r.suggestion)}
            className={cn(
              "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-wl-surface-3",
              selected === r.name && "bg-wl-surface-3"
            )}
          >
            <AccountTileIcon name={r.name} group={group} />
            <span className="min-w-0 flex-1 truncate type-label-l text-wl-fg">{r.name}</span>
            <CaretRightIcon className="size-5 shrink-0 text-wl-fg-3" weight="bold" />
          </button>
        ))}
        {trimmed && !hasExact && (
          <button
            type="button"
            onClick={() => pick(trimmed)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-wl-surface-3"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-wl-md bg-wl-surface-3 text-wl-fg">
              <PlusIcon className="size-5" weight="bold" />
            </span>
            <span className="min-w-0 flex-1 truncate type-label-l text-wl-fg">Use “{trimmed}”</span>
            <CaretRightIcon className="size-5 shrink-0 text-wl-fg-3" weight="bold" />
          </button>
        )}
        {trimmed && loading && rows.length === 0 && <p className="px-4 py-3 type-body-s text-wl-fg-3">Searching…</p>}
      </div>
    </div>
  );
}

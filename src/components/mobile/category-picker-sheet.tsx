"use client";

import * as React from "react";

import { MobileBottomSheet } from "./bottom-sheet";
import { CategoryIcon, SearchField } from "./ui";
import { categoryTone, resolveIcon } from "@/components/finance/icon-map";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";

/** Figma "Category tile" (44:666) — tinted icon over its name; selected = brand-subtle card with a focus ring. */
function CategoryTile({ category, selected, onSelect }: { category: Category; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex min-w-0 flex-col items-center gap-2 rounded-wl-lg border-[1.5px] px-1 py-3 transition-[transform,background-color,border-color] duration-200 active:scale-95",
        selected ? "border-wl-focus bg-wl-brand-subtle" : "border-transparent"
      )}
    >
      <CategoryIcon icon={resolveIcon(category.icon)} tone={categoryTone(category)} />
      <span className={cn("w-full truncate text-center type-label-s", selected ? "text-wl-fg-brand" : "text-wl-fg")}>{category.name}</span>
    </button>
  );
}

/**
 * Figma "Sheet · Category picker" (45:5903) — stacked over the Add sheet:
 * a search field and a 4-column grid of category tiles. Picking one closes
 * the sheet.
 */
export function MobileCategoryPickerSheet({
  open,
  onOpenChange,
  categories,
  selectedId,
  onSelect,
  title = "Category",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  selectedId: string;
  onSelect: (id: string) => void;
  title?: string;
}) {
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const visible = q ? categories.filter((c) => c.name.toLowerCase().includes(q)) : categories;

  return (
    <MobileBottomSheet
      open={open}
      onOpenChange={(v) => {
        if (!v) setQuery("");
        onOpenChange(v);
      }}
      title={title}
      stacked
    >
      <div className="flex flex-col gap-4">
        <SearchField value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories" aria-label="Search categories" />
        {visible.length === 0 ? (
          <p className="py-6 text-center type-body-m text-wl-fg-2">No categories match “{query}”.</p>
        ) : (
          <div className="grid grid-cols-4 gap-x-2 gap-y-1">
            {visible.map((c) => (
              <CategoryTile
                key={c.id}
                category={c}
                selected={c.id === selectedId}
                onSelect={() => {
                  setQuery("");
                  onSelect(c.id);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </MobileBottomSheet>
  );
}

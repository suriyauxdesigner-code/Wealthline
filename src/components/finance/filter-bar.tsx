"use client";

import { FunnelSimpleIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "Search transactions…",
  activeCount = 0,
  onClearAll,
  filters,
  right,
}: {
  search: string;
  onSearchChange: (v: string) => void;
  searchPlaceholder?: string;
  activeCount?: number;
  onClearAll?: () => void;
  filters: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-72">
        <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-10 rounded-full pl-10 shadow-soft"
        />
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="h-10 shadow-soft data-[state=open]:bg-primary data-[state=open]:text-primary-foreground">
            <FunnelSimpleIcon /> Filters
            {activeCount > 0 && (
              <Badge className="ml-0.5 min-w-5 border-transparent bg-brand px-1.5 py-0 text-brand-foreground" variant="default">
                {activeCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 space-y-3 rounded-2xl p-4">
          {filters}
        </PopoverContent>
      </Popover>

      {activeCount > 0 && (
        <Button variant="ghost" onClick={onClearAll} className="h-10 text-muted-foreground">
          <XIcon /> Clear filters
        </Button>
      )}

      <div className="ml-auto flex items-center gap-2">{right}</div>
    </div>
  );
}

"use client";

import * as React from "react";
import { ChartPieIcon } from "@phosphor-icons/react";
import { Reveal } from "cube-motion/react";

import { CategoryIcon, ChipGroup, EmptyState, ListCard, ListRow } from "@/components/mobile/ui";
import { categoryTone, resolveIcon } from "@/components/finance/icon-map";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import { SettingsSubpage } from "../_lib/settings-ui";

type Kind = "expense" | "income";

// Figma "Settings · Categories" (66:11875 dark / 67:14916 light). Categories
// are read-only (no create/edit API yet); each row opens Budgets, where the
// category's monthly limit is managed.
export default function SettingsCategoriesPage() {
  const categories = useAppStore((s) => s.categories);
  const budgets = useAppStore((s) => s.budgets);
  const dataLoaded = useAppStore((s) => s.dataLoaded);
  const [kind, setKind] = React.useState<Kind>("expense");

  const counts = {
    expense: categories.filter((c) => c.kind === "expense").length,
    income: categories.filter((c) => c.kind === "income").length,
  };
  const visible = categories.filter((c) => c.kind === kind);

  return (
    <SettingsSubpage title="Categories" description="How your transactions are grouped.">
      <ChipGroup<Kind>
        value={kind}
        onChange={setKind}
        options={[
          { value: "expense", label: `Expense · ${counts.expense}` },
          { value: "income", label: `Income · ${counts.income}` },
        ]}
      />

      {dataLoaded && visible.length === 0 ? (
        <EmptyState icon={ChartPieIcon} title="No categories yet" description="Categories appear here once they’re set up." />
      ) : (
        <ListCard>
          <Reveal as="div" targets="children" className="flex flex-col">
            {visible.map((c) => {
              const budget = budgets.find((b) => b.categoryId === c.id);
              return (
                <ListRow
                  key={c.id}
                  leading={<CategoryIcon icon={resolveIcon(c.icon)} tone={categoryTone(c)} />}
                  title={c.name}
                  subtitle={kind === "expense" ? (budget ? `Budget ${formatINR(budget.limit)}` : "No budget") : "Income"}
                  href={kind === "expense" ? "/budget" : undefined}
                  trailing={kind === "expense" ? "chevron" : "none"}
                />
              );
            })}
          </Reveal>
        </ListCard>
      )}
    </SettingsSubpage>
  );
}

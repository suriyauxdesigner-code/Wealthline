"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";
import { CalendarBlankIcon, CaretDownIcon, CheckIcon, RepeatIcon } from "@phosphor-icons/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "./discard-guard";
import { Button, CategoryIcon, Field, ListCard, ListRow, fieldBoxClass, type IconComponent } from "./ui";
import { Menu, MenuDivider, MenuItem } from "@/components/activity/menu";
import { categoryTone, resolveIcon } from "@/components/finance/icon-map";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Budget } from "@/lib/types";

interface MobileAddBudgetSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, the sheet edits this budget's limit (and offers delete) instead of creating one. */
  editBudget?: Budget;
}

/** Select-style Input (Figma "Input" with trailing chevron) that can anchor a Menu. */
const SelectTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { leadingIcon?: IconComponent; active?: boolean }
>(function SelectTrigger({ leadingIcon: Leading, active, className, children, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(fieldBoxClass, "text-left", active && "border-[1.5px] border-wl-focus", className)}
      {...props}
    >
      {Leading && <Leading className="size-5 shrink-0 text-wl-fg" weight="fill" />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <CaretDownIcon className="size-5 shrink-0 text-wl-fg" weight="bold" />
    </button>
  );
});

/**
 * Figma "Sheet · Add budget" (+ "· Dropdown", 45:6675): Category select,
 * Monthly limit, Resets select opening a Menu, Create budget CTA. Budgets
 * are monthly in the data model, so the Resets menu only enables Monthly.
 */
export function MobileAddBudgetSheet({ open, onOpenChange, editBudget }: MobileAddBudgetSheetProps) {
  const isEdit = !!editBudget;
  const categories = useAppStore((s) => s.categories);
  const budgets = useAppStore((s) => s.budgets);
  const addBudget = useAppStore((s) => s.addBudget);
  const updateBudget = useAppStore((s) => s.updateBudget);
  const deleteBudget = useAppStore((s) => s.deleteBudget);

  const budgetedCategoryIds = new Set(budgets.map((b) => b.categoryId));
  const availableCategories = categories.filter((c) => c.kind === "expense" && !budgetedCategoryIds.has(c.id));

  const [categoryPickerOpen, setCategoryPickerOpen] = React.useState(false);
  const [resetsOpen, setResetsOpen] = React.useState(false);
  const [categoryId, setCategoryId] = React.useState(editBudget?.categoryId ?? "");
  const [limit, setLimit] = React.useState(editBudget ? String(editBudget.limit) : "");
  const [submitting, setSubmitting] = React.useState(false);

  const selectedCategoryId = categoryId || availableCategories[0]?.id || "";
  const selectedCategory = categories.find((c) => c.id === (isEdit ? editBudget!.categoryId : selectedCategoryId));

  const isDirty = useIsDirty({ categoryId, limit });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  const numericLimit = Number(limit);
  const canSubmit = numericLimit > 0 && (isEdit || !!selectedCategoryId) && !submitting;

  async function handleSubmit() {
    if (!numericLimit || numericLimit <= 0) return;
    setSubmitting(true);
    try {
      if (isEdit) {
        await updateBudget(editBudget!.id, { limit: numericLimit });
        toast.success("Budget updated", { description: selectedCategory?.name });
      } else {
        if (!selectedCategoryId) return;
        await addBudget({ categoryId: selectedCategoryId, limit: numericLimit });
        toast.success("Budget added", { description: selectedCategory?.name });
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editBudget) return;
    await deleteBudget(editBudget.id);
    toast.success("Budget removed");
    onOpenChange(false);
  }

  const noCategoriesLeft = !isEdit && availableCategories.length === 0;

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title={isEdit ? "Edit budget" : "Add budget"}
        footer={
          noCategoriesLeft ? undefined : (
            <div className="flex flex-col gap-2">
              <Button fullWidth disabled={!canSubmit} onClick={handleSubmit}>
                <Morph active={submitting} off={isEdit ? "Save changes" : "Create budget"} on="Saving…" />
              </Button>
              {isEdit && (
                <Button variant="ghost" fullWidth className="text-wl-fg-danger" onClick={handleDelete}>
                  Delete budget
                </Button>
              )}
            </div>
          )
        }
      >
        {noCategoriesLeft ? (
          <p className="pb-2 type-body-m text-wl-fg-2">Every expense category already has a budget.</p>
        ) : (
          <div className="flex flex-col gap-3.5">
            <Field label="Category">
              {isEdit ? (
                <div className={cn(fieldBoxClass, "text-wl-fg-2")}>
                  <span className="min-w-0 flex-1 truncate">{selectedCategory?.name}</span>
                </div>
              ) : (
                <SelectTrigger onClick={() => setCategoryPickerOpen(true)}>
                  {selectedCategory?.name ?? "Select"}
                </SelectTrigger>
              )}
            </Field>

            <Field label="Monthly limit">
              <label className={fieldBoxClass}>
                {limit && <span className="-mr-2.5">₹</span>}
                <input
                  value={limit ? Number(limit).toLocaleString("en-IN") : ""}
                  onChange={(e) => setLimit(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder="₹0"
                  inputMode="numeric"
                  aria-label="Monthly limit"
                  className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-wl-fg-3"
                />
              </label>
            </Field>

            <Field label="Resets">
              <Menu
                open={resetsOpen}
                onOpenChange={setResetsOpen}
                trigger={
                  <SelectTrigger leadingIcon={RepeatIcon} active={resetsOpen}>
                    Monthly
                  </SelectTrigger>
                }
              >
                <MenuItem disabled>Weekly</MenuItem>
                <MenuItem selected>Monthly</MenuItem>
                <MenuItem disabled>Yearly</MenuItem>
                <MenuDivider />
                <MenuItem icon={CalendarBlankIcon} disabled>
                  Custom period…
                </MenuItem>
              </Menu>
            </Field>
          </div>
        )}
      </MobileBottomSheet>

      {categoryPickerOpen && (
        <MobileBottomSheet
          open={categoryPickerOpen}
          onOpenChange={setCategoryPickerOpen}
          onRequestClose={() => setCategoryPickerOpen(false)}
          title="Budget category"
          stacked
        >
          <ListCard className="mb-1">
            {availableCategories.map((c) => (
              <ListRow
                key={c.id}
                leading={<CategoryIcon icon={resolveIcon(c.icon)} tone={categoryTone(c)} />}
                title={c.name}
                trailing={c.id === selectedCategoryId ? <CheckIcon className="size-5 shrink-0 text-wl-fg-brand" weight="bold" /> : "none"}
                onClick={() => {
                  setCategoryId(c.id);
                  setCategoryPickerOpen(false);
                }}
              />
            ))}
          </ListCard>
        </MobileBottomSheet>
      )}

      <MobileDiscardSheet open={confirmOpen} noun="budget" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "@/components/mobile/bottom-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "@/components/mobile/discard-guard";
import { AmountDisplay, Button, ChipGroup, Field, TextInput } from "@/components/mobile/ui";
import { OTHER_ASSET_ICON, OTHER_ASSET_LABEL } from "@/components/wealth-investments/shared";
import { useAppStore } from "@/lib/store";
import type { OtherAsset, OtherAssetCategory } from "@/lib/types";

const CATEGORIES: OtherAssetCategory[] = ["property", "vehicle", "other"];
const NAME_PLACEHOLDER: Record<OtherAssetCategory, string> = {
  property: "e.g. 2BHK · Velachery, Chennai",
  vehicle: "e.g. Honda Activa 6G",
  other: "e.g. Gold jewellery",
};

/** Figma "Sheet · Add asset" — property, vehicles and anything else counted in net worth. */
export function AddAssetSheet({
  open,
  onOpenChange,
  editAsset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editAsset?: OtherAsset;
}) {
  const isEdit = !!editAsset;
  const addOtherAsset = useAppStore((s) => s.addOtherAsset);
  const updateOtherAsset = useAppStore((s) => s.updateOtherAsset);
  const deleteOtherAsset = useAppStore((s) => s.deleteOtherAsset);

  const [category, setCategory] = React.useState<OtherAssetCategory>(editAsset?.category ?? "property");
  const [name, setName] = React.useState(editAsset?.name ?? "");
  const [value, setValue] = React.useState(editAsset ? String(Math.round(editAsset.value)) : "");
  const [submitting, setSubmitting] = React.useState(false);

  const isDirty = useIsDirty({ category, name, value });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  const numericValue = Number(value) || 0;
  const display = value ? numericValue.toLocaleString("en-IN") : "";

  async function handleSubmit() {
    // A blank value is rejected, but an explicit 0 is allowed (a fully
    // depreciated vehicle is still worth recording) — same rule as desktop.
    if (!name.trim() || value === "") return;
    setSubmitting(true);
    try {
      const payload = { name: name.trim(), category, value: numericValue };
      if (isEdit) {
        await updateOtherAsset(editAsset!.id, payload);
        toast.success("Asset updated", { description: payload.name });
      } else {
        await addOtherAsset(payload);
        toast.success("Asset added", { description: payload.name });
      }
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editAsset) return;
    await deleteOtherAsset(editAsset.id);
    toast.success("Asset removed");
    onOpenChange(false);
  }

  return (
    <>
      <MobileBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title={isEdit ? "Edit asset" : "Add asset"}
        footer={
          <Button fullWidth disabled={submitting || !name.trim() || value === ""} onClick={handleSubmit}>
            <Morph active={submitting} off={isEdit ? "Save changes" : "Add asset"} on="Saving…" />
          </Button>
        }
      >
        <div className="flex flex-col gap-3.5 pb-1">
          <ChipGroup
            className="-mx-5 px-5"
            options={CATEGORIES.map((c) => ({ value: c, label: OTHER_ASSET_LABEL[c], icon: OTHER_ASSET_ICON[c] }))}
            value={category}
            onChange={setCategory}
          />

          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder={NAME_PLACEHOLDER[category]} />
          </Field>

          <AmountDisplay meta="Current market value">
            <label className="inline-flex items-baseline justify-center">
              <span>₹</span>
              <input
                value={display}
                onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="0"
                inputMode="numeric"
                aria-label="Current market value"
                style={{ width: `${Math.max(1, display.length) + 0.5}ch` }}
                className="bg-transparent text-center outline-none placeholder:text-wl-fg-3"
              />
            </label>
          </AmountDisplay>

          <p className="text-center type-caption text-wl-fg-3">Counted in net worth — update the value once a year.</p>

          {isEdit && (
            <Button variant="ghost" size="m" fullWidth className="text-wl-fg-danger" onClick={handleDelete}>
              Delete asset
            </Button>
          )}
        </div>
      </MobileBottomSheet>

      <MobileDiscardSheet open={confirmOpen} noun="asset" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

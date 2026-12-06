"use client";

import * as React from "react";
import { CalendarBlankIcon } from "@phosphor-icons/react";

import { MobileFieldRow } from "./field-row";
import { MobileDatePickerSheet, formatFieldDate, toISODate } from "./date-picker-sheet";

// Figma "Input" with a calendar-blank leading icon — tapping opens the
// stacked "Select date" sheet. Value/onChange are plain "yyyy-mm-dd" strings.
export function MobileDateField({
  label,
  value,
  onChange,
  className,
  pickerTitle,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  pickerTitle?: string;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <MobileFieldRow
        label={label}
        value={value ? formatFieldDate(value) : ""}
        placeholder="Pick a date"
        leadingIcon={CalendarBlankIcon}
        onClick={() => setOpen(true)}
        className={className}
      />
      <MobileDatePickerSheet open={open} onOpenChange={setOpen} value={value || toISODate(new Date())} onChange={onChange} title={pickerTitle} />
    </>
  );
}

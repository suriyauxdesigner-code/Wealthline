"use client";

import * as React from "react";

import { Field, SelectField, type IconComponent } from "./ui";

// Figma "Input" (9:74) in its select form — label above a 52px field with a
// trailing caret-down. Tapping opens a picker sheet stacked on top.
export function MobileFieldRow({
  label,
  value,
  onClick,
  leading,
  leadingIcon,
  placeholder = "Select",
  invalid,
  helper,
  className,
}: {
  label: string;
  value: string;
  onClick: () => void;
  /** Custom leading node (e.g. an account's brand logo). */
  leading?: React.ReactNode;
  leadingIcon?: IconComponent;
  placeholder?: string;
  invalid?: boolean;
  helper?: React.ReactNode;
  className?: string;
}) {
  return (
    <Field label={label} helper={helper} className={className}>
      <SelectField value={value} placeholder={placeholder} onClick={onClick} leading={leading} leadingIcon={leadingIcon} invalid={invalid} />
    </Field>
  );
}

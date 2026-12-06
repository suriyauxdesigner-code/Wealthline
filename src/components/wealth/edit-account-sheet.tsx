"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { BankPicker } from "./bank-picker";
import { DeleteAccountSheet } from "./delete-account-sheet";
import { WealthSheet } from "./wealth-sheet";
import { ACCOUNT_TYPE_OPTIONS, typeOptionsFor } from "@/components/add-account-dialog";
import { AccountIcon } from "@/components/finance/account-icon";
import { MobileBottomSheet } from "@/components/mobile/bottom-sheet";
import { MobileDiscardSheet, useDiscardGuard, useIsDirty } from "@/components/mobile/discard-guard";
import { MobileListPicker } from "@/components/mobile/list-picker";
import { Button, Field, SelectField, TextInput } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import type { Account } from "@/lib/types";

/**
 * Figma "Sheet · Edit account" (57:8925): name, bank (Brandfetch-backed
 * picker), type + last 4, Save changes. The design's secondary action is
 * "Archive account"; the store has no archive, so that slot deletes the
 * account (after a confirmation) like the previous edit sheet did.
 */
export function EditAccountSheet({
  account,
  open,
  onOpenChange,
  onDeleted,
}: {
  account: Account;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const updateAccount = useAppStore((s) => s.updateAccount);
  const accounts = useAppStore((s) => s.accounts);

  const typeOptions = React.useMemo(() => typeOptionsFor(account), [account]);
  const [name, setName] = React.useState(account.name);
  const [institution, setInstitution] = React.useState(account.institution === "—" ? "" : account.institution);
  const [typeIndex, setTypeIndex] = React.useState(() => {
    const i = typeOptions.findIndex((o) => o.group === account.group && o.type === account.type);
    return i === -1 ? 0 : i;
  });
  const [last4, setLast4] = React.useState(account.last4 ?? "");
  const [bankPickerOpen, setBankPickerOpen] = React.useState(false);
  const [typePickerOpen, setTypePickerOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [showErrors, setShowErrors] = React.useState(false);

  const option = typeOptions[typeIndex] ?? ACCOUNT_TYPE_OPTIONS[0];
  const pastNames = React.useMemo(
    () => Array.from(new Set(accounts.map((a) => a.institution).filter((i): i is string => !!i && i !== "—"))),
    [accounts]
  );

  const isDirty = useIsDirty({ name, institution, typeIndex, last4 });
  const { confirmOpen, requestClose, keepEditing, discardChanges } = useDiscardGuard(isDirty, () => onOpenChange(false));

  async function save() {
    setShowErrors(true);
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await updateAccount(account.id, {
        name: name.trim(),
        institution: institution.trim(),
        group: option.group,
        type: option.type,
        isLiabilityAccount: option.group === "credit",
        // A cleared field clears the stored digits; a partial entry leaves them as they were.
        last4: last4.length === 4 ? last4 : last4 === "" && account.last4 ? "" : undefined,
      });
      toast.success("Account updated", { description: name.trim() });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <WealthSheet
        open={open && !deleteOpen}
        onOpenChange={onOpenChange}
        onRequestClose={requestClose}
        title="Edit account"
        footer={
          <>
            <Button fullWidth disabled={submitting} onClick={save}>
              <Morph active={submitting} off="Save changes" on="Saving…" />
            </Button>
            <Button fullWidth variant="tertiary" className="text-wl-fg-danger" onClick={() => setDeleteOpen(true)}>
              Delete account
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4 pb-1">
          <Field label="Account name" error={showErrors && !name.trim() ? "Give the account a name" : undefined}>
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. HDFC Savings" invalid={showErrors && !name.trim()} />
          </Field>
          <Field label={option.group === "cash" ? "Wallet" : "Bank"}>
            <SelectField
              value={institution}
              placeholder="Optional"
              onClick={() => setBankPickerOpen(true)}
              leading={
                <AccountIcon
                  name={name}
                  institution={institution}
                  group={option.group}
                  className="size-5 shrink-0 rounded-wl-xs object-contain text-wl-fg"
                />
              }
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <SelectField value={option.label} onClick={() => setTypePickerOpen(true)} />
            </Field>
            <Field label="Last 4 digits">
              <TextInput
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
                placeholder="Optional"
                inputMode="numeric"
              />
            </Field>
          </div>
        </div>
      </WealthSheet>

      {bankPickerOpen && (
        <WealthSheet
          open={bankPickerOpen}
          onOpenChange={setBankPickerOpen}
          title={option.group === "cash" ? "Choose your wallet" : "Choose your bank"}
          onBack={() => setBankPickerOpen(false)}
          stacked
        >
          <BankPicker
            kind={option.group === "cash" ? "wallet" : "bank"}
            pastNames={pastNames}
            selected={institution}
            onSelect={(picked) => {
              setInstitution(picked);
              setBankPickerOpen(false);
            }}
          />
        </WealthSheet>
      )}

      {typePickerOpen && (
        <MobileBottomSheet
          open={typePickerOpen}
          onOpenChange={setTypePickerOpen}
          onRequestClose={() => setTypePickerOpen(false)}
          title="Account type"
          stacked
        >
          <MobileListPicker
            options={typeOptions.map((o, i) => ({ id: String(i), label: o.label }))}
            selectedId={String(typeIndex)}
            onSelect={(id) => {
              setTypeIndex(Number(id));
              setTypePickerOpen(false);
            }}
          />
        </MobileBottomSheet>
      )}

      <DeleteAccountSheet
        account={account}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => {
          onOpenChange(false);
          onDeleted?.();
        }}
      />

      <MobileDiscardSheet open={confirmOpen} noun="changes" onKeepEditing={keepEditing} onDiscard={discardChanges} />
    </>
  );
}

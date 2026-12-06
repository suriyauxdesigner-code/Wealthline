"use client";

import * as React from "react";
import { toast } from "sonner";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "@/components/mobile/bottom-sheet";
import { Button } from "@/components/mobile/ui";
import { useAppStore } from "@/lib/store";
import type { Account } from "@/lib/types";

/** Destructive confirm for deleting an account (stacked over its opener). */
export function DeleteAccountSheet({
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
  const deleteAccount = useAppStore((s) => s.deleteAccount);
  const [deleting, setDeleting] = React.useState(false);

  async function confirm() {
    setDeleting(true);
    try {
      await deleteAccount(account.id);
      toast.success("Account deleted", { description: account.name });
      onOpenChange(false);
      onDeleted?.();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <MobileBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete ${account.name}?`}
      stacked
      footer={
        <div className="flex flex-col gap-3">
          <Button variant="danger" fullWidth disabled={deleting} onClick={confirm}>
            <Morph active={deleting} off="Delete account" on="Deleting…" />
          </Button>
          <Button variant="tertiary" fullWidth onClick={() => onOpenChange(false)}>
            Keep account
          </Button>
        </div>
      }
    >
      <p className="type-body-m text-wl-fg-2">
        This also permanently deletes every transaction recorded against this account. This can&apos;t be undone.
      </p>
    </MobileBottomSheet>
  );
}

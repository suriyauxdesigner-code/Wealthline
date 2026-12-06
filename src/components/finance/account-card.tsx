"use client";

import * as React from "react";
import Link from "next/link";
import { DotsThreeIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { AddAccountDialog } from "@/components/add-account-dialog";
import { AccountIcon, AccountTileIcon } from "@/components/finance/account-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppStore } from "@/lib/store";
import { formatINR } from "@/lib/calculations";
import { cn } from "@/lib/utils";
import type { Account, AccountGroup } from "@/lib/types";

const GROUP_LABEL: Record<AccountGroup, string> = {
  cash: "Cash",
  bank: "Bank",
  credit: "Credit",
  investment: "Investments",
  other: "Other",
};

export function AccountCard({ account }: { account: Account }) {
  const deleteAccount = useAppStore((s) => s.deleteAccount);
  const [editOpen, setEditOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  async function handleDelete() {
    await deleteAccount(account.id);
    toast.success("Account deleted", { description: account.name });
    setConfirmOpen(false);
  }

  return (
    <Card className="gap-5 py-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3 px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
            <AccountIcon
              name={account.name}
              institution={account.institution}
              group={account.group}
              className="size-5 text-foreground"
            />
          </div>
          <div className="min-w-0">
            <Link href={`/accounts/${account.id}`} className="block truncate text-[15px] font-semibold leading-tight hover:underline">
              {account.name}
            </Link>
            {account.institution && account.institution !== "—" && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{account.institution}</p>
            )}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8 shrink-0 text-muted-foreground" aria-label={`Actions for ${account.name}`}>
              <DotsThreeIcon className="size-4" weight="bold" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <PencilSimpleIcon /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
              <TrashIcon /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex items-end justify-between gap-3 px-5">
        <div className="min-w-0">
          <p
            className={`text-[26px] font-semibold leading-8 tracking-[-0.04em] tabular-nums ${account.isLiabilityAccount ? "text-negative" : ""}`}
          >
            {account.isLiabilityAccount ? "-" : ""}
            {formatINR(account.balance)}
          </p>
          {account.last4 && <p className="mt-0.5 text-xs text-muted-foreground">•••• {account.last4}</p>}
        </div>
        <Badge variant="outline" className="shrink-0 rounded-full">
          {GROUP_LABEL[account.group]}
        </Badge>
      </div>

      {editOpen && (
        <AddAccountDialog editAccount={account} trigger={null} open={editOpen} onOpenChange={setEditOpen} />
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete {account.name}?</DialogTitle>
            <DialogDescription>
              This also permanently deletes every transaction recorded against this account. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleDelete}>
              Delete account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/**
 * Figma "Account tile" (14:435) — compact 160px card for the horizontal
 * account strip on Wealth: brand/group icon tile, name, balance.
 */
export function AccountTile({ account, className }: { account: Account; className?: string }) {
  const owed = account.isLiabilityAccount && account.balance > 0;
  return (
    <Link
      href={`/accounts/${account.id}`}
      className={cn(
        "flex w-40 shrink-0 flex-col gap-3 rounded-wl-lg border border-wl-line-subtle bg-wl-surface p-4 text-left transition-transform active:scale-[0.98]",
        className
      )}
    >
      <AccountTileIcon name={account.name} institution={account.institution} group={account.group} size="s" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="truncate type-body-s text-wl-fg-2">{account.name}</p>
        <p className={cn("truncate type-num-m", owed ? "text-wl-fg-danger" : "text-wl-fg")}>
          {owed ? "−" : ""}
          {formatINR(account.balance)}
        </p>
      </div>
    </Link>
  );
}

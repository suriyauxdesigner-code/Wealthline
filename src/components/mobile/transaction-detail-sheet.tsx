"use client";

import { entryTime } from "@/lib/selectors";
import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { TrashIcon } from "@phosphor-icons/react";
import { Morph } from "cube-motion/react";

import { MobileBottomSheet } from "./bottom-sheet";
import { MobileAddTransactionSheet } from "./add-transaction-sheet";
import { Button, CategoryIcon } from "./ui";
import { categoryTone } from "@/components/finance/icon-map";
import { MerchantIcon } from "@/components/finance/merchant-icon";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Transaction, TransactionType } from "@/lib/types";

// Figma "Sheet · Transaction detail" (40:2337), "Transaction detail · Delete
// confirm" (57:8729) and "Sheet · Edit transaction" (57:8544). Interface is
// fixed: Activity/Home/Account rows open this with the tapped transaction.
export interface MobileTransactionDetailSheetProps {
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: "Expense",
  income: "Income",
  transfer: "Transfer",
  investment: "Investment",
};

/** "06 Dec 2026" or "06 Dec 2026 · 8:20 PM" when the value carries a time. */
function formatWhen(iso: string): string {
  const hasTime = iso.length > 10;
  const d = hasTime ? new Date(iso) : new Date(`${iso.slice(0, 10)}T00:00:00`);
  const day = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  return hasTime ? `${day} · ${d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : day;
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <p className="shrink-0 type-body-m text-wl-fg-2">{label}</p>
      <p className="min-w-0 text-right type-label-m break-words whitespace-pre-line text-wl-fg">{value}</p>
    </div>
  );
}

export function MobileTransactionDetailSheet({ transaction, open, onOpenChange }: MobileTransactionDetailSheetProps) {
  const categories = useAppStore((s) => s.categories);
  const accounts = useAppStore((s) => s.accounts);
  const liabilities = useAppStore((s) => s.liabilities);
  const investments = useAppStore((s) => s.investments);
  const deleteTransaction = useAppStore((s) => s.deleteTransaction);
  // Follow the store so a saved edit shows immediately; keep the last
  // snapshot while the sheet animates out after a delete.
  const live = useAppStore((s) => (transaction ? s.transactions.find((t) => t.id === transaction.id) : undefined));
  const tx = live ?? transaction;

  const [mode, setMode] = React.useState<"detail" | "edit">("detail");
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  // Every open starts on the detail view.
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setMode("detail");
      setConfirmOpen(false);
    }
  }

  if (!tx) return null;

  const category = categories.find((c) => c.id === tx.categoryId);
  const account = accounts.find((a) => a.id === tx.accountId);
  const toAccount = accounts.find((a) => a.id === tx.toAccountId);
  const liability = liabilities.find((l) => l.id === tx.liabilityId);
  const investment = investments.find((i) => i.id === tx.investmentId);

  const isIncome = tx.type === "income";
  const isTransfer = tx.type === "transfer";
  const sign = isIncome ? "+" : isTransfer ? "" : "−";
  const amountText = `${sign}${formatINR(tx.amount)}`;

  // What deleting does to the balance (store reverses the transaction's effects).
  const accountName = account?.name ?? "the account";
  const effect = isIncome
    ? `taken back out of ${accountName}`
    : isTransfer || tx.type === "investment"
      ? `moved back to ${accountName}`
      : `added back to ${accountName}`;

  async function handleDelete() {
    if (!tx) return;
    setDeleting(true);
    try {
      await deleteTransaction(tx.id);
      toast.success("Transaction deleted", { description: tx.merchant });
      setConfirmOpen(false);
      onOpenChange(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <MobileBottomSheet
        open={open && mode === "detail"}
        onOpenChange={onOpenChange}
        title="Transaction"
        footer={
          <div className="flex gap-3">
            <Button variant="tertiary" className="flex-1" onClick={() => setMode("edit")}>
              Edit
            </Button>
            <Button variant="tertiary" className="flex-1 text-wl-fg-danger" onClick={() => setConfirmOpen(true)}>
              Delete
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4 pb-1">
          <div className="flex flex-col items-center gap-2 text-center">
            <CategoryIcon tone={categoryTone(category)}>
              <MerchantIcon merchant={tx.merchant} categoryIcon={category?.icon ?? "MoreHorizontal"} className="size-5" weight="fill" />
            </CategoryIcon>
            <p className="max-w-full truncate type-label-l text-wl-fg">{tx.merchant}</p>
            <p className={cn("type-display-l tabular-nums", isIncome ? "text-wl-fg-success" : "text-wl-fg")}>{amountText}</p>
            <p className="type-body-s text-wl-fg-3">{formatWhen(tx.date)}{tx.createdAt ? ` · ${entryTime(tx)}` : ""}</p>
          </div>

          <div className="flex flex-col rounded-wl-xl border border-wl-line-subtle bg-wl-surface-2 px-5 py-1">
            <DetailRow label="Type" value={TYPE_LABEL[tx.type]} />
            {category && !isTransfer && <DetailRow label="Category" value={category.name} />}
            {investment && <DetailRow label="Investment" value={investment.name} />}
            <DetailRow label={isTransfer ? "From" : "Account"} value={account?.name ?? "—"} />
            {toAccount && <DetailRow label="To" value={toAccount.name} />}
            {liability && <DetailRow label="Debt payment" value={liability.name} />}
            {tx.notes && <DetailRow label="Note" value={tx.notes} />}
            {tx.tags && tx.tags.length > 0 && <DetailRow label="Tags" value={tx.tags.join(", ")} />}
          </div>
        </div>
      </MobileBottomSheet>

      {/* Edit — the Add sheet in edit mode; closing it closes the whole flow. */}
      <MobileAddTransactionSheet
        open={open && mode === "edit"}
        onOpenChange={(v) => {
          if (!v) onOpenChange(false);
        }}
        editTransaction={tx}
      />

      {/* Delete confirm — centred alert over the detail sheet. */}
      <Dialog.Root open={open && confirmOpen} onOpenChange={(v) => !deleting && setConfirmOpen(v)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-wl-scrim data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content
            className="wl-mobile fixed top-1/2 left-1/2 z-[70] flex w-[calc(100%-64px)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5 text-center shadow-wl-sheet outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            <CategoryIcon icon={TrashIcon} tone="pink" />
            <Dialog.Title className="type-h3 text-wl-fg">Delete this transaction?</Dialog.Title>
            <Dialog.Description className="type-body-m text-wl-fg-2">
              {amountText} at {tx.merchant} will be removed from Activity and {effect}. This can&apos;t be undone.
            </Dialog.Description>
            <div className="mt-1 flex w-full flex-col gap-3">
              <Button variant="danger" fullWidth disabled={deleting} onClick={handleDelete}>
                <Morph active={deleting} off="Delete transaction" on="Deleting…" />
              </Button>
              <Button variant="tertiary" fullWidth disabled={deleting} onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

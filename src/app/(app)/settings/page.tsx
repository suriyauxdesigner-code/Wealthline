"use client";

import { Bell, ChevronRight, Download, IndianRupee, ShieldCheck, Sun, type LucideIcon } from "lucide-react";
import { Reveal } from "cube-motion/react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ModeToggle } from "@/components/mode-toggle";
import { PageHeader } from "@/components/layout/page-header";
import { MobileCard, MobileIconBubble, MobilePage } from "@/components/mobile/ui";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";
import { useAppStore } from "@/lib/store";
import { user } from "@/lib/mock-data";
import type { Transaction } from "@/lib/types";

function exportAllTransactions(transactions: Transaction[]) {
  const header = ["Date", "Merchant", "Type", "Amount"];
  const lines = transactions.map((t) => [t.date, t.merchant, t.type, t.amount].join(","));
  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "wealthline-transactions.csv";
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Exported ${transactions.length} transaction${transactions.length === 1 ? "" : "s"}`);
}

function SettingsRow({
  icon,
  label,
  value,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <MobileIconBubble icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium leading-4 text-wl-muted">{label}</span>
        <span className="mt-0.5 block truncate text-[15px] font-semibold leading-5 text-wl-ink">{value}</span>
      </span>
      {onClick && <ChevronRight className="size-[18px] shrink-0 text-wl-muted" />}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="flex h-[68px] w-full items-center gap-3 text-left">
      {inner}
    </button>
  ) : (
    <div className="flex h-[68px] items-center gap-3">{inner}</div>
  );
}

export default function SettingsPage() {
  const transactions = useAppStore((s) => s.transactions);
  const authUser = useAuthUser();
  // Prefer the signed-in user's details; fall back to the local profile.
  const name = authUser ? displayName(authUser) : user.name;
  const email = authUser?.email ?? user.email;
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <MobilePage title="Settings" subtitle="Your profile and preferences">
        <MobileCard className="flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-wl-brand text-[18px] font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-semibold leading-6 text-wl-ink">{name}</p>
            <p className="truncate text-[13px] font-medium text-wl-muted">{email && email !== name ? email : "Personal account"}</p>
          </div>
        </MobileCard>

        <Reveal as="div" targets="children" className="flex flex-col gap-4">
          <section className="flex flex-col gap-2">
            <h2 className="px-1 text-[13px] font-semibold text-wl-muted">Preferences</h2>
            <MobileCard className="px-4 py-1">
              <div className="divide-y divide-wl-border">
                <SettingsRow icon={Sun} label="Appearance" value="Light" />
                <SettingsRow icon={IndianRupee} label="Currency" value="INR · Indian rupee" />
                <SettingsRow icon={Bell} label="Notifications" value="Manage reminders" onClick={() => toast.info("Coming soon")} />
              </div>
            </MobileCard>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="px-1 text-[13px] font-semibold text-wl-muted">Data &amp; account</h2>
            <MobileCard className="px-4 py-1">
              <div className="divide-y divide-wl-border">
                <SettingsRow
                  icon={Download}
                  label="Data"
                  value="Export transactions"
                  onClick={() => exportAllTransactions(transactions)}
                />
                <SettingsRow icon={ShieldCheck} label="Account" value="Profile & security" onClick={() => toast.info("Coming soon")} />
              </div>
            </MobileCard>
          </section>
        </Reveal>

        <p className="pt-2 text-center text-[12px] font-medium text-wl-muted">Wealthline · Your money, in perspective.</p>
      </MobilePage>

      <div className="hidden max-w-3xl space-y-6 lg:block">
        <PageHeader title="Settings" description="Manage your profile and preferences" />

        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>How you appear across Wealthline.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4 rounded-2xl bg-muted/60 p-4">
              <Avatar className="size-14">
                <AvatarFallback className="bg-brand text-base font-semibold text-white">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">{name}</p>
                <p className="truncate text-sm text-muted-foreground">{email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Name</Label>
                <Input key={name} defaultValue={name} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Email</Label>
                <Input key={email} defaultValue={email} type="email" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Currency</Label>
                <Input defaultValue="INR (₹)" disabled />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Country</Label>
                <Input defaultValue={user.country} disabled />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how Wealthline looks on this device.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-muted">
                  <Sun className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Theme</p>
                  <p className="text-xs text-muted-foreground">Switch between light and dark mode</p>
                </div>
              </div>
              <ModeToggle />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Pick what Wealthline nudges you about.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border/60 py-0">
            {[
              { label: "Budget alerts", desc: "Get notified when you're near or over a budget" },
              { label: "Weekly summary", desc: "A recap of your spending every Monday" },
              { label: "Goal milestones", desc: "Celebrate when you hit 25/50/75/100% of a goal" },
            ].map((item) => (
              <label key={item.label} className="flex cursor-pointer items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-semibold">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Switch defaultChecked aria-label={item.label} />
              </label>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your data</CardTitle>
            <CardDescription>Download every transaction as a CSV file.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => exportAllTransactions(transactions)}>
              <Download /> Export transactions
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

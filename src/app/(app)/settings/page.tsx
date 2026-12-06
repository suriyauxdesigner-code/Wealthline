"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import {
  BellIcon,
  CaretRightIcon,
  ChartPieIcon,
  DownloadSimpleIcon,
  EyeIcon,
  ReceiptIcon,
  SunIcon,
  UserIcon,
  WalletIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Reveal } from "cube-motion/react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ModeToggle } from "@/components/mode-toggle";
import { PageHeader } from "@/components/layout/page-header";
import {
  Avatar as WlAvatar,
  CategoryIcon,
  ListCard,
  ListRow,
  MobileScreen,
  SectionHeader,
  Toggle,
  TopBarTitle,
} from "@/components/mobile/ui";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";
import { useAppStore } from "@/lib/store";
import { user } from "@/lib/mock-data";
import { exportAllTransactions } from "./_lib/export";
import { initialsOf, useSignOut } from "./_lib/settings-ui";

// Figma "Settings" (36:712 dark / 67:12776 light) — reached from the Home avatar.
export default function SettingsPage() {
  const transactions = useAppStore((s) => s.transactions);
  const categories = useAppStore((s) => s.categories);
  const authUser = useAuthUser();
  const { resolvedTheme, setTheme } = useTheme();
  const signOut = useSignOut();
  // Prefer the signed-in user's details; fall back to the local profile.
  const name = authUser ? displayName(authUser) : user.name;
  const email = authUser?.email ?? user.email;
  const initials = initialsOf(name);
  const isDark = resolvedTheme === "dark";
  const categoryCount = categories.filter((c) => c.kind === "expense" || c.kind === "income").length;

  return (
    <>
      <MobileScreen>
        <TopBarTitle title="Settings" backHref="/overview" />

        <Link href="/settings/profile" className="block transition-transform active:scale-[0.99]">
          <span className="flex items-center gap-3.5 rounded-wl-xl border border-wl-line-subtle bg-wl-surface p-5">
            <WlAvatar initials={initials} size="l" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate type-h3 text-wl-fg">{name}</span>
              <span className="truncate type-body-s text-wl-fg-2">{email && email !== name ? email : "Personal account"}</span>
            </span>
          </span>
        </Link>

        <Reveal as="div" targets="children" className="flex flex-col gap-3">
          <SectionHeader title="Preferences" />
          <ListCard>
            <div className="flex w-full items-center gap-3 px-4 py-3">
              <Link href="/settings/appearance" className="flex min-w-0 flex-1 items-center gap-3 active:opacity-80">
                <CategoryIcon icon={EyeIcon} />
                <span className="min-w-0 flex-1 truncate type-label-l text-wl-fg">Dark mode</span>
              </Link>
              <Toggle checked={isDark} onCheckedChange={(v) => setTheme(v ? "dark" : "light")} label="Dark mode" />
            </div>
            <ListRow leading={<CategoryIcon icon={WalletIcon} />} title="Currency" value="INR · ₹" href="/settings/profile" />
            <ListRow
              leading={<CategoryIcon icon={BellIcon} />}
              title="Reminders"
              subtitle="Bills, budgets, weekly summary"
              href="/settings/reminders"
            />
          </ListCard>

          <SectionHeader title="Data & account" />
          <ListCard>
            <ListRow
              leading={<CategoryIcon icon={ChartPieIcon} />}
              title="Categories"
              value={categoryCount > 0 ? categoryCount : undefined}
              href="/settings/categories"
            />
            <ListRow leading={<CategoryIcon icon={ReceiptIcon} />} title="Export transactions" value="CSV" href="/settings/export" />
            <ListRow leading={<CategoryIcon icon={UserIcon} />} title="Profile & security" href="/settings/security" />
            <ListRow leading={<CategoryIcon icon={XIcon} />} title="Sign out" onClick={() => void signOut()} />
          </ListCard>
        </Reveal>
      </MobileScreen>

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
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold">{name}</p>
                <p className="truncate text-sm text-muted-foreground">{email}</p>
              </div>
              <Button variant="outline" asChild>
                <Link href="/settings/profile">
                  Edit profile <CaretRightIcon />
                </Link>
              </Button>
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
                  <SunIcon className="size-4" />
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
              <DownloadSimpleIcon /> Export transactions
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

"use client";

import * as React from "react";
import { BriefcaseIcon, UserIcon } from "@phosphor-icons/react";

import { CategoryIcon, ListCard, ListRow } from "@/components/mobile/ui";
import { useAuthUser } from "@/hooks/use-auth-user";
import { Overline, SettingsSubpage, useSignOut } from "../_lib/settings-ui";

// Figma "Settings · Security" (66:12231 dark / 67:14973 light). Only the
// account controls Supabase Auth actually supports are shown: change
// password (the reset-password screen) and signing out every session.
export default function SettingsSecurityPage() {
  const authUser = useAuthUser();
  const signOut = useSignOut();
  const [pending, setPending] = React.useState(false);

  async function signOutEverywhere() {
    if (!window.confirm("Sign out of Wealthline on every device, including this one?")) return;
    setPending(true);
    await signOut("global");
  }

  return (
    <SettingsSubpage title="Security" description="Keep your Wealthline account safe.">
      <Overline>Account</Overline>
      <ListCard>
        <ListRow
          leading={<CategoryIcon icon={UserIcon} />}
          title="Change password"
          subtitle={authUser?.email ? `Signed in as ${authUser.email}` : "Set a new sign-in password"}
          href="/reset-password"
        />
        <ListRow
          leading={<CategoryIcon icon={BriefcaseIcon} tone="blue" />}
          title="Signed-in devices"
          subtitle={pending ? "Signing out…" : "Sign out on every device"}
          onClick={pending ? undefined : () => void signOutEverywhere()}
        />
      </ListCard>
    </SettingsSubpage>
  );
}

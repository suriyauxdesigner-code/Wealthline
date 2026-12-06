"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Avatar, Button, TextInput, fieldBoxClass } from "@/components/mobile/ui";
import { displayName, useAuthUser } from "@/hooks/use-auth-user";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { SettingsField, SettingsSubpage, initialsOf, useSignOut } from "../_lib/settings-ui";

// Figma "Settings · Profile" (66:11768 dark / 67:14899 light).
export default function SettingsProfilePage() {
  const router = useRouter();
  const authUser = useAuthUser();
  const signOut = useSignOut();
  const [draft, setDraft] = React.useState<{ name: string; phone: string } | null>(null);
  const [saving, setSaving] = React.useState(false);

  const savedName = authUser ? displayName(authUser) : "";
  const savedPhone = (authUser?.user_metadata?.phone as string | undefined) ?? "";
  const name = draft?.name ?? savedName;
  const phone = draft?.phone ?? savedPhone;
  const email = authUser?.email ?? "";
  const verified = !!authUser?.email_confirmed_at;
  const dirty = draft !== null && (draft.name.trim() !== savedName || draft.phone.trim() !== savedPhone);

  async function save() {
    if (!authUser || !name.trim()) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ data: { name: name.trim(), phone: phone.trim() } });
    if (!error) {
      // Keep the profiles row (written by onboarding) in step with the auth name.
      await supabase.from("profiles").update({ name: name.trim() }).eq("user_id", authUser.id);
    }
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Profile updated");
    router.refresh();
  }

  return (
    <SettingsSubpage title="Profile" description="How you appear across Wealthline.">
      <div className="flex flex-col items-center gap-2 pt-2">
        <Avatar initials={initialsOf(name || email)} size="l" />
      </div>

      <SettingsField label="Full name">
        {(id) => (
          <TextInput
            id={id}
            value={name}
            onChange={(e) => setDraft({ name: e.target.value, phone })}
            autoComplete="name"
            placeholder="Your name"
          />
        )}
      </SettingsField>

      <SettingsField label="Email" helper={email ? (verified ? "Verified" : "Not verified yet") : undefined}>
        {(id) => <TextInput id={id} value={email} readOnly className="text-wl-fg-2" />}
      </SettingsField>

      <SettingsField label="Phone">
        {(id) => (
          <TextInput
            id={id}
            type="tel"
            value={phone}
            onChange={(e) => setDraft({ name, phone: e.target.value })}
            autoComplete="tel"
            placeholder="+91"
          />
        )}
      </SettingsField>

      <SettingsField label="Currency" helper="More currencies soon">
        {(id) => (
          <div id={id} className={cn(fieldBoxClass, "text-wl-fg")}>
            INR · ₹
          </div>
        )}
      </SettingsField>

      <Button fullWidth onClick={save} disabled={!dirty || saving || !name.trim()}>
        {saving ? "Saving…" : "Save changes"}
      </Button>
      <Button variant="tertiary" fullWidth onClick={() => void signOut()}>
        Sign out
      </Button>
    </SettingsSubpage>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/mobile/ui";
import { createClient } from "@/lib/supabase/client";
import { AuthError, AuthField, AuthHeader, PasswordInput } from "../_components/auth-ui";

// Not a Figma frame — restyled to match Sign up (64:11046). Also reached
// from Settings · Security → "Change password" (signed-in users are allowed
// here by proxy.ts).
export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setPending(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setPending(false);

    if (error) {
      setError(error.message);
      return;
    }
    toast.success("Password updated");
    router.push("/overview");
    router.refresh();
  }

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="flex flex-col gap-3.5">
      <AuthHeader title="Set a new password" description="Choose something strong — you’ll use it to sign in from now on." />
      {error && <AuthError>{error}</AuthError>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <AuthField
          id="password"
          label="New password"
          helper={<span id="password-hint">At least 8 characters</span>}
          error={tooShort ? <span id="password-hint">At least 8 characters</span> : undefined}
        >
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            invalid={tooShort}
            aria-describedby="password-hint"
            autoFocus
            required
          />
        </AuthField>
        <AuthField id="confirm-password" label="Confirm password" error={mismatch ? "Passwords don’t match yet." : undefined}>
          <PasswordInput
            id="confirm-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            invalid={mismatch}
            required
          />
        </AuthField>
        <Button type="submit" fullWidth disabled={pending} className="mt-1">
          {pending ? "Updating…" : "Update password"}
        </Button>
      </form>
    </div>
  );
}

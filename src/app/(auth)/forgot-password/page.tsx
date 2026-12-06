"use client";

import * as React from "react";
import Link from "next/link";
import { CaretLeftIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/mobile/ui";
import { createClient } from "@/lib/supabase/client";
import { AuthError, AuthField, AuthHeader, AuthInput, AuthSwitch, authLinkClass } from "../_components/auth-ui";

// Not a Figma frame — restyled to match Sign in (64:10976).
export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setPending(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3.5 pt-10 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-wl-brand-subtle text-wl-fg-brand">
          <EnvelopeSimpleIcon className="size-9" weight="fill" />
        </span>
        <h1 className="type-display-m text-wl-fg">Check your email</h1>
        <p className="type-body-m text-wl-fg-2">
          If an account exists for <span className="text-wl-fg">{email}</span>, we sent a password reset link.
        </p>
        <Button variant="tertiary" fullWidth href="/login" leadingIcon={CaretLeftIcon} className="mt-2">
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <AuthHeader title="Reset your password" description="Enter your email and we’ll send you a link to get back in." />
      {error && <AuthError>{error}</AuthError>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <AuthField id="email" label="Email">
          <AuthInput
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoFocus
            required
          />
        </AuthField>
        <Button type="submit" fullWidth disabled={pending} className="mt-1">
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <AuthSwitch prompt="Remembered it?">
        <Link href="/login" className={authLinkClass}>
          Back to sign in
        </Link>
      </AuthSwitch>
    </div>
  );
}

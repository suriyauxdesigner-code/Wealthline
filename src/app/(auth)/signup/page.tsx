"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/mobile/ui";
import { createClient } from "@/lib/supabase/client";
import {
  AuthError,
  AuthField,
  AuthHeader,
  AuthInput,
  AuthSwitch,
  PasswordInput,
  authLinkClass,
} from "../_components/auth-ui";

// Figma "Sign up" (64:11046 dark / 67:14660 light).
export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [checkEmail, setCheckEmail] = React.useState(false);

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
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setPending(false);

    if (error) {
      setError(error.message);
      return;
    }
    if (!data.session) {
      // Email confirmation is required (a Supabase project setting) — no
      // session is issued until the user clicks the link in their inbox.
      setCheckEmail(true);
      return;
    }
    router.push("/onboarding");
    router.refresh();
  }

  if (checkEmail) {
    return (
      <div className="flex flex-col items-center gap-3.5 pt-10 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-wl-brand-subtle text-wl-fg-brand">
          <EnvelopeSimpleIcon className="size-9" weight="fill" />
        </span>
        <h1 className="type-display-m text-wl-fg">Check your email</h1>
        <p className="type-body-m text-wl-fg-2">
          We sent a confirmation link to <span className="text-wl-fg">{email}</span>. Verify your email to finish
          creating your account.
        </p>
        <Button variant="tertiary" fullWidth href="/login" className="mt-2">
          Back to sign in
        </Button>
      </div>
    );
  }

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="flex flex-col gap-3.5">
      <AuthHeader title="Create your account" description="Track spending, wealth and your freedom age in one place." />
      {error && <AuthError>{error}</AuthError>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <AuthField id="name" label="Name">
          <AuthInput
            id="name"
            placeholder="What should we call you?"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            autoFocus
            required
          />
        </AuthField>
        <AuthField id="email" label="Email">
          <AuthInput
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </AuthField>
        <AuthField
          id="password"
          label="Password"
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
        <Button type="submit" fullWidth disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <AuthSwitch prompt="Already have an account?">
        <Link href="/login" className={authLinkClass}>
          Sign in
        </Link>
      </AuthSwitch>
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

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

// Figma "Sign in" (64:10976 dark / 67:14639 light).
export default function LoginPage() {
  return (
    <React.Suspense>
      <LoginForm />
    </React.Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(
    searchParams.get("error") ? "Something went wrong signing you in. Please try again." : null
  );
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push("/overview");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3.5">
      <AuthHeader title="Welcome back" description="Sign in to see where your money stands today." />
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
        <AuthField id="password" label="Password">
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </AuthField>
        <div className="flex justify-end">
          <Button variant="tertiary" size="s" href="/forgot-password">
            Forgot password?
          </Button>
        </div>
        <Button type="submit" fullWidth disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <AuthSwitch prompt="New to Wealthline?">
        <Link href="/signup" className={authLinkClass}>
          Create an account
        </Link>
      </AuthSwitch>
    </div>
  );
}

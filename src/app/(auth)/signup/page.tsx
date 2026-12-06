"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Eye, EyeOff, MailCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

const labelCls = "text-[13px] font-medium text-muted-foreground";

function PasswordInput(props: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className="h-12 pr-11" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-1 my-auto flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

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
      <Card className="items-center gap-5 px-6 py-10 text-center sm:px-9">
        <div className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
          <MailCheck className="size-6" />
        </div>
        <CardHeader className="gap-2 px-0">
          <CardTitle className="text-[24px] leading-tight font-semibold tracking-[-0.8px]">Check your email</CardTitle>
          <CardDescription className="text-[14px] leading-5">
            We sent a confirmation link to <span className="font-medium text-foreground">{email}</span>. Verify
            your email to finish creating your account.
          </CardDescription>
        </CardHeader>
        <Link href="/login" className="text-sm font-semibold text-foreground hover:underline">
          Back to sign in
        </Link>
      </Card>
    );
  }

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <Card className="gap-7 py-8 sm:py-10">
      <CardHeader className="gap-2 px-6 sm:px-9">
        <CardTitle className="text-[28px] leading-tight font-semibold tracking-[-0.9px]">Create your account</CardTitle>
        <CardDescription className="text-[14px] leading-5">
          Start tracking your money in minutes. It&apos;s free.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-6 sm:px-9">
        {error && (
          <Alert variant="destructive" className="rounded-2xl">
            <AlertCircle />
            <AlertDescription className="text-destructive/90">{error}</AlertDescription>
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name" className={labelCls}>
              Name
            </Label>
            <Input
              id="name"
              placeholder="What should we call you?"
              className="h-12"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email" className={labelCls}>
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              className="h-12"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className={labelCls}>
              Password
            </Label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              aria-invalid={tooShort || undefined}
              aria-describedby="password-hint"
              required
            />
            <p id="password-hint" className={tooShort ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              At least 8 characters.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password" className={labelCls}>
              Confirm password
            </Label>
            <PasswordInput
              id="confirm-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              aria-invalid={mismatch || undefined}
              required
            />
            {mismatch && <p className="text-xs text-destructive">Passwords don&apos;t match yet.</p>}
          </div>
          <Button type="submit" size="lg" className="mt-2 w-full" disabled={pending}>
            {pending ? "Creating account…" : (
              <>
                Create account <ArrowRight />
              </>
            )}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center px-6 text-sm text-muted-foreground sm:px-9">
        Already have an account?
        <Link href="/login" className="ml-1 font-semibold text-foreground hover:underline">
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}

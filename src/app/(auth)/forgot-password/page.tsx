"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, MailCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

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
      <Card className="items-center gap-5 px-6 py-10 text-center sm:px-9">
        <div className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
          <MailCheck className="size-6" />
        </div>
        <CardHeader className="gap-2 px-0">
          <CardTitle className="text-[24px] leading-tight font-semibold tracking-[-0.8px]">Check your email</CardTitle>
          <CardDescription className="text-[14px] leading-5">
            If an account exists for <span className="font-medium text-foreground">{email}</span>, we sent a
            password reset link.
          </CardDescription>
        </CardHeader>
        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href="/login">
            <ArrowLeft /> Back to sign in
          </Link>
        </Button>
      </Card>
    );
  }

  return (
    <Card className="gap-7 py-8 sm:py-10">
      <CardHeader className="gap-2 px-6 sm:px-9">
        <CardTitle className="text-[28px] leading-tight font-semibold tracking-[-0.9px]">Reset your password</CardTitle>
        <CardDescription className="text-[14px] leading-5">
          Enter your email and we&apos;ll send you a link to get back in.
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
            <Label htmlFor="email" className="text-[13px] font-medium text-muted-foreground">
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
              autoFocus
              required
            />
          </div>
          <Button type="submit" size="lg" className="mt-2 w-full" disabled={pending}>
            {pending ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center px-6 text-sm sm:px-9">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, Eye, EyeOff } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="gap-7 py-8 sm:py-10">
      <CardHeader className="gap-2 px-6 sm:px-9">
        <CardTitle className="text-[28px] leading-tight font-semibold tracking-[-0.9px]">Set a new password</CardTitle>
        <CardDescription className="text-[14px] leading-5">
          Choose something strong — you&apos;ll use it to sign in from now on.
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
            <Label htmlFor="password" className={labelCls}>
              New password
            </Label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              aria-invalid={tooShort || undefined}
              aria-describedby="password-hint"
              autoFocus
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
            {pending ? "Updating…" : "Update password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

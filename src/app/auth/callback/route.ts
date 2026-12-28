import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

// Handles email links (sign-up confirmation, password reset). Each arrives
// with a `code` to exchange for a session.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // Only ever go to a page on this site
    const to = new URL(next, origin);
    if (!error) return NextResponse.redirect(to.origin === origin ? to : new URL("/", origin));
  }
  return NextResponse.redirect(new URL("/", origin));
}

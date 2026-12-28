import { NextResponse } from "next/server";

// The service worker answers this before it reaches the server. This is only
// for the rare share that arrives before the worker is running.
export function POST(request: Request) {
  return NextResponse.redirect(new URL("/", request.url), 303);
}

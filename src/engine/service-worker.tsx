"use client";

import * as React from "react";

/** Makes Wealthline installable and lets other apps share to it. */
export function ServiceWorker() {
  React.useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") void navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

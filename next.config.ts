import type { NextConfig } from "next";

// Pages from the previous version. Everything now lives at "/".
const OLD = ["overview", "accounts", "budget", "debts", "fire", "goals", "investments", "more", "net-worth", "notifications", "other-assets", "recurring", "reports", "search", "settings", "transactions", "login", "signup", "forgot-password", "onboarding"];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/reset-password", destination: "/?reset=1", permanent: false },
      ...OLD.map((p) => ({ source: `/${p}/:rest*`, destination: "/", permanent: false })),
    ];
  },
  async headers() {
    return [
      {
        // Always revalidate the service worker so app updates reach installed users.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;

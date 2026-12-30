import type { Metadata, Viewport } from "next";

import { ServiceWorker } from "@/engine/service-worker";

export const metadata: Metadata = {
  title: "Wealthline",
  description: "Know what you can spend today, and where your money stands.",
  applicationName: "Wealthline",
  appleWebApp: { capable: true, title: "Wealthline", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0e0d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}

import type { MetadataRoute } from "next";

// Web app manifest — makes Wealthline installable to the home screen on
// Android (Chrome install prompt) and iOS (Share → Add to Home Screen).
// Colours match the light-only mobile canvas (--wl-canvas in globals.css).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Wealthline — Personal Finance & FIRE",
    short_name: "Wealthline",
    description: "Your complete financial operating system.",
    start_url: "/overview",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f2f3f5",
    theme_color: "#f2f3f5",
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Transactions", url: "/transactions", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Budget", url: "/budget", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}

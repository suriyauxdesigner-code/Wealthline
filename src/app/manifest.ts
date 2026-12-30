import type { MetadataRoute } from "next";

// Makes Wealthline installable, and puts it in Android's share menu so a
// payment screenshot or bank message can be sent straight to it. The service
// worker (public/sw.js) receives what is shared, so it never leaves the phone.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Wealthline",
    short_name: "Wealthline",
    description: "Know what you can spend today, and where your money stands.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    // No theme_color: Chrome on Android would paint the bar under the app with it in both modes.
    // Left out, that bar follows the phone's light or dark setting.
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    share_target: {
      action: "/share",
      method: "post",
      enctype: "multipart/form-data",
      params: { title: "title", text: "text", url: "url", files: [{ name: "file", accept: ["image/*"] }] },
    },
  };
}

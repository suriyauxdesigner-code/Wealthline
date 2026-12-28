/* Wealthline service worker.
 * - Never caches API responses, Supabase calls or signed-in HTML pages
 *   (financial data shouldn't sit in a device cache).
 * - Caches immutable build assets and icons for fast launches.
 * - Receives screenshots and messages shared from other apps, and hands them
 *   to the page without sending them anywhere.
 * - Shows /offline.html when a page can't be reached.
 */
const VERSION = "wl-v2";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION) && k !== "wl-share").map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function share(request) {
  const form = await request.formData();
  const cache = await caches.open("wl-share");
  const file = form.get("file");
  const text = [form.get("title"), form.get("text"), form.get("url")].filter(Boolean).join(" ");
  if (file && file.size) await cache.put("/shared-file", new Response(file, { headers: { "Content-Type": file.type } }));
  else if (text) await cache.put("/shared-text", new Response(text));
  return Response.redirect("/", 303);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method === "POST" && new URL(request.url).pathname === "/share") {
    event.respondWith(share(request).catch(() => Response.redirect("/", 303)));
    return;
  }
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase, Brandfetch, etc.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // Page navigations: always go to the network; fall back to the offline screen.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL, { ignoreSearch: true })),
    );
    return;
  }

  // Hashed build assets and icons never change: cache-first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});

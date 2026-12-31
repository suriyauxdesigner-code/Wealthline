"use client";

// Everything the screens need from the outside world: the account, the
// database, brand logos, screenshot reading, sharing and installing.
import { createClient } from "@/lib/supabase/client";
import { getBrandLogoUrl, searchBrands, brandfetchEnabled } from "@/lib/brandfetch";
import { getCachedBrand } from "@/lib/merchant-brand-cache";
import { resolveMerchantIcon } from "@/lib/merchant-icons";
import { getUsdInrRate } from "@/lib/repositories/exchange-rates";
import { read } from "@/lib/sms";
import { brandOf } from "./brands";
import { blank, diff, load, run, snapshot, type Op, type State } from "./data";

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let prompt: Prompt | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e as Prompt; });
  window.addEventListener("appinstalled", () => { prompt = null; });
}

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const BANK_SITES: Record<string, string> = {
  "State Bank of India": "sbi.co.in", "HDFC Bank": "hdfcbank.com", "ICICI Bank": "icicibank.com", "Axis Bank": "axisbank.com", "Kotak Mahindra Bank": "kotak.com", "Indian Overseas Bank": "iob.in",
  "IDFC FIRST Bank": "idfcfirstbank.com", "Canara Bank": "canarabank.com", "Punjab National Bank": "pnbindia.in", "Bank of Baroda": "bankofbaroda.in", "Union Bank of India": "unionbankofindia.co.in",
  "Indian Bank": "indianbank.in", "Yes Bank": "yesbank.in", "Federal Bank": "federalbank.co.in", "IndusInd Bank": "indusind.com", "AU Small Finance Bank": "aubank.in",
};
const PIN = "wl-pin";
const hash = async (salt: string, pin: string) => {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const b = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 200000 }, k, 256);
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };

export function createBridge(say: (text: string) => void) {
  const db = createClient();
  let uid = "", cloud = true, before: ReturnType<typeof snapshot>["o"] | null = null, latest: State | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined, busy: Promise<void> | null = null, loadedAt = 0, warned = false;

  // Writes are kept in this browser until the database has them, so closing
  // the app or losing signal doesn't lose a payment.
  const key = () => `wl-unsent:${uid}`;
  const flush = async (): Promise<void> => {
    clearTimeout(timer); timer = undefined;
    if (busy) { await busy; if (latest) return flush(); return; }
    if (!latest || !before || !uid) return;
    const { ops, after } = diff(before, latest, uid); latest = null;
    if (!ops.length) return;
    const old: Op[] = JSON.parse(get(key()) || "[]"), queue = [...old, ...ops];
    set(key(), JSON.stringify(queue)); before = after;
    busy = (async () => {
      try { await run(db, queue, uid, cloud); set(key(), null); warned = false; }
      catch (e) {
        console.error("Saving failed", e);
        if (!warned) say(navigator.onLine ? "That couldn’t be saved yet. We’ll keep trying" : "You’re offline. We’ll save this when you’re back");
        warned = true; timer = setTimeout(retry, 8000);
      }
    })();
    await busy; busy = null;
    if (latest) return flush();
  };
  const retry = async () => {
    clearTimeout(timer); timer = undefined;
    const q: Op[] = JSON.parse(get(key()) || "[]");
    if (!q.length || busy || !uid) return;
    busy = (async () => { try { await run(db, q, uid, cloud); set(key(), null); if (warned) say("Everything is saved"); warned = false; } catch { timer = setTimeout(retry, 15000); } })();
    await busy; busy = null;
    if (latest) await flush();
  };
  window.addEventListener("online", () => void retry());
  document.addEventListener("visibilitychange", () => { if (document.hidden) void flush(); });
  window.addEventListener("pagehide", () => void flush());

  const fetchAll = async () => {
    const { data } = await db.auth.getUser();
    if (!data.user) throw new Error("signed out");
    uid = data.user.id;
    if (get(key())) { await retry(); if (get(key())) throw new Error("Unsaved changes are waiting"); }
    const fx = await getUsdInrRate(), r = await load(db, data.user, fx);
    cloud = r.cloud; before = snapshot(r.S, uid).o; latest = null; loadedAt = Date.now();
    return r.S;
  };

  // If a logo can't be fetched, the built-in mark or the first letter takes its place
  const img = (domain: string, name = "") => {
    const u = getBrandLogoUrl(domain, 128);
    return u ? `<img class="bl" src="${esc(u)}" alt="" loading="lazy" data-l="${esc(mark(name) || `<span class="lt">${esc((name || domain)[0].toUpperCase())}</span>`)}" onerror="this.outerHTML=this.dataset.l">` : "";
  };
  const mark = (name: string) => {
    const i = resolveMerchantIcon(name);
    if (!i) return "";
    // Near-white marks would disappear on the light logo tile
    const n = parseInt(i.hex, 16), light = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 215;
    return `<svg class="bl" viewBox="0 0 24 24" fill="${light ? "#0a0a0a" : `#${i.hex}`}" aria-hidden="true"><path d="${i.path}"/></svg>`;
  };
  const logo = (name: string) => {
    const c = getCachedBrand(name);
    const b = brandOf(name);
    return (c?.domain && img(c.domain, name)) || (b && img(b.site, name)) || (BANK_SITES[name] && brandfetchEnabled() ? img(BANK_SITES[name], name) : "") || mark(name);
  };

  let shared: { text?: string; file?: File } | null = null;
  const pickShared = async () => {
    if (!("caches" in window)) return;
    const c = await caches.open("wl-share"), t = await c.match("/shared-text"), f = await c.match("/shared-file");
    if (f) { const b = await f.blob(); shared = { file: new File([b], "shared", { type: b.type }) }; } else if (t) shared = { text: await t.text() };
    await Promise.all([c.delete("/shared-text"), c.delete("/shared-file")]);
  };
  const standalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

  return {
    blank,
    ready: async () => { await pickShared(); const { data } = await db.auth.getSession(); return data.session?.user ?? null; },
    load: fetchAll,
    /** New data from another device, if there is nothing of our own waiting to be saved */
    fresh: async () => { if (latest || busy || !uid || get(key()) || Date.now() - loadedAt < 60000) return null; try { return await fetchAll(); } catch { return null; } },
    save: (S: State) => { if (!uid || !before) return; latest = S; clearTimeout(timer); timer = setTimeout(() => void flush(), 350); },
    cloud: () => cloud,
    wantsReset: () => new URLSearchParams(location.search).has("reset"),
    signIn: async (email: string, password: string) => { const { error } = await db.auth.signInWithPassword({ email, password }); return error?.message; },
    signUp: async (name: string, email: string, password: string) => {
      const { data, error } = await db.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: `${location.origin}/auth/callback` } });
      return { error: error?.message, session: !!data.session };
    },
    forgot: async (email: string) => { const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/?reset=1` }); return error?.message; },
    setPassword: async (password: string) => { const { error } = await db.auth.updateUser({ password }); if (!error) history.replaceState(null, "", "/"); return error?.message; },
    signOut: async () => { await flush(); await db.auth.signOut(); set(PIN, null); uid = ""; before = null; latest = null; },
    hasPin: () => !!get(PIN),
    pinSet: async (pin: string) => { const salt = crypto.randomUUID(); set(PIN, `${salt}:${await hash(salt, pin)}`); },
    pinOk: async (pin: string) => { const [salt, h] = (get(PIN) || ":").split(":"); return !h || (await hash(salt, pin)) === h; },
    wipe: async () => {
      await flush();
      for (const t of ["investment_transactions", "transactions", "budgets", "goals", "investments", "liabilities", "other_assets", "accounts", "categories", "fire_profiles", ...(cloud ? ["app_state"] : [])]) {
        const { error } = await db.from(t).delete().eq("user_id", uid);
        if (error) throw new Error(error.message);
      }
      set(`wl-extra:${uid}`, null);
    },
    logo, img, bank: (n: string) => logo(n), has: (n: string) => !!n && !!logo(n),
    brands: searchBrands,
    sms: (text: string) => read({ id: "", sender: "", body: text, time: Date.now() }),
    ocr: async (f: File, step: (n: number) => void) => {
      const [{ extractReceiptText }, { parseReceiptText }, { looksLikeOrder, parseOrder }] = await Promise.all([import("@/lib/receipt-scan"), import("@/lib/receipt-parser"), import("@/lib/order-parser")]);
      const { text, amount, rupees, big } = await extractReceiptText(f, step, looksLikeOrder), r = parseReceiptText(text, amount);
      return { ...r, amount: amount ?? r.amount, order: parseOrder(text, rupees, big) };
    },
    shared: async (peek?: boolean) => { if (peek) { await pickShared(); return !!shared; } const s = shared; shared = null; return s; },
    download: (name: string, text: string) => { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
    canInstall: () => !standalone(),
    install: async () => { if (prompt) { await prompt.prompt(); await prompt.userChoice; prompt = null; return "done"; } return /iphone|ipad/i.test(navigator.userAgent) ? "ios" : "menu"; },
    bar: (c: string) => document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", c)),
    theme: (t: string) => {
      const d = document.documentElement; if (t === "auto") delete d.dataset.theme; else d.dataset.theme = t;
      const dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme:dark)").matches);
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? "#0c0e0d" : "#ffffff"));
    },
  };
}

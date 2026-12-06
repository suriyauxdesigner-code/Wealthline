"use client";

import * as React from "react";

// ── Online / offline ──────────────────────────────────────────────────────

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

/** navigator.onLine, kept live by the online/offline events. SSR = online. */
export function useOnlineStatus(): boolean {
  return React.useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
}

// ── Small localStorage-backed values ──────────────────────────────────────
// useSyncExternalStore over localStorage, with a same-tab change event so
// every hook instance updates together (the native "storage" event only
// fires in other tabs).

const LOCAL_EVENT = "wl:local-storage";

function subscribeLocal(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_EVENT, callback);
  };
}

function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Private mode / quota — the preference just won't persist.
  }
  window.dispatchEvent(new Event(LOCAL_EVENT));
}

/** Raw string value of a localStorage key (null on the server / when unset). */
export function useLocalString(key: string): string | null {
  return React.useSyncExternalStore(
    subscribeLocal,
    () => readLocal(key),
    () => null
  );
}

/** JSON string-array stored in localStorage (recent searches, dismissed ids). */
export function useLocalList(key: string): [string[], (next: string[]) => void] {
  const raw = useLocalString(key);
  const list = React.useMemo<string[]>(() => {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
    } catch {
      return [];
    }
  }, [raw]);
  const set = React.useCallback((next: string[]) => writeLocal(key, JSON.stringify(next)), [key]);
  return [list, set];
}

// ── Hidden amounts (Balance hero eye toggle) ──────────────────────────────

const HIDDEN_KEY = "wl:hide-amounts";

/** Persisted "Hidden" state of the Home balance hero. */
export function useHiddenAmounts(): [boolean, () => void] {
  const hidden = useLocalString(HIDDEN_KEY) === "1";
  const toggle = React.useCallback(() => writeLocal(HIDDEN_KEY, hidden ? null : "1"), [hidden]);
  return [hidden, toggle];
}

/** Mask used for any amount while the balance is hidden. */
export const HIDDEN_MASK = "₹ ••••••";

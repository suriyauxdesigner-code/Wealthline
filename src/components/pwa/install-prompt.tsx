"use client";

import { useSyncExternalStore } from "react";
import { Plus, Share, X } from "lucide-react";

// Mobile-only "Install Wealthline" card that floats above the tab bar.
// Android/Chrome: uses the captured `beforeinstallprompt` event for a one-tap
// install. iOS Safari has no such API, so it explains Share → Add to Home
// Screen instead. Hidden once installed (standalone) or dismissed.

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "wl-install-dismissed";

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let dismissed = readDismissed();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function readDismissed() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

type Mode = "hidden" | "android" | "ios";

function getMode(): Mode {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone || dismissed) return "hidden";
  if (deferredPrompt) return "android";
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIOS && isSafari ? "ios" : "hidden";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function InstallPrompt() {
  const mode = useSyncExternalStore(subscribe, getMode, () => "hidden" as Mode);
  if (mode === "hidden") return null;

  const dismiss = () => {
    dismissed = true;
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* storage unavailable — dismiss for this session only */
    }
    notify();
  };

  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    notify();
  };

  return (
    <div className="wl-mobile fixed inset-x-0 z-40 px-4 bottom-[calc(max(12px,env(safe-area-inset-bottom))+80px)] lg:hidden">
      <div
        role="dialog"
        aria-label="Install Wealthline"
        className="shadow-soft mx-auto flex max-w-md items-center gap-3 rounded-[24px] border border-wl-border bg-wl-surface p-3 pr-2"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="size-11 shrink-0 rounded-[12px]" />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-5 text-wl-ink">Install Wealthline</p>
          {mode === "ios" ? (
            <p className="text-[12px] leading-4 text-wl-muted">
              Tap <Share className="inline size-3.5 -translate-y-px" aria-label="Share" /> then{" "}
              <span className="whitespace-nowrap">
                Add to Home Screen <Plus className="inline size-3.5 -translate-y-px" aria-hidden />
              </span>
            </p>
          ) : (
            <p className="text-[12px] leading-4 text-wl-muted">Add it to your home screen for one-tap access</p>
          )}
        </div>
        {mode === "android" && (
          <button
            type="button"
            onClick={install}
            className="h-9 shrink-0 rounded-full bg-wl-ink px-4 text-[13px] font-semibold text-white active:scale-95"
          >
            Install
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-wl-muted active:scale-95"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

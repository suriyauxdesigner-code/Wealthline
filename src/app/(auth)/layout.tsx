import Link from "next/link";
import { FireIcon, TargetIcon, TrendUpIcon } from "@phosphor-icons/react/ssr";

import { ScreenBackdrop } from "@/components/mobile/ui";

function Mark({ light }: { light?: boolean }) {
  return (
    <Link href="/login" className="flex items-center gap-2.5">
      <div
        className={
          light
            ? "flex size-10 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 backdrop-blur"
            : "flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"
        }
      >
        <FireIcon className="size-5" weight="regular" />
      </div>
      <span className="text-lg font-semibold tracking-[-0.4px]">Wealthline</span>
    </Link>
  );
}

const BARS = [38, 52, 44, 63, 58, 74, 69, 88];

function HeroPanel() {
  return (
    <aside className="bg-hero relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
      {/* Soft light blooms for depth */}
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-white/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-white/10 blur-3xl" />

      <div className="relative">
        <Mark light />
      </div>

      <div className="relative">
        <h2 className="max-w-md text-[40px] font-semibold leading-[1.05] tracking-[-1.6px] xl:text-[46px]">
          Your money.
          <br />
          One clear picture.
        </h2>
        <p className="mt-4 max-w-sm text-[15px] leading-6 text-white/75">
          Track spending, grow your investments, and see your path to financial independence — all in one calm place.
        </p>

        {/* Floating sample cards to evoke the product */}
        <div aria-hidden className="relative mt-12 h-[260px] max-w-md">
          <div className="absolute top-0 left-0 w-[280px] -rotate-2 rounded-2xl bg-white/12 p-5 ring-1 ring-white/20 backdrop-blur-md">
            <p className="text-[12px] font-medium text-white/70">Net worth</p>
            <p className="mt-1 text-[28px] font-semibold leading-none tracking-[-1px]">₹24,80,500</p>
            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold">
              <TrendUpIcon className="size-3" weight="regular" /> +4.2% this month
            </p>
            <div className="mt-4 flex h-12 items-end gap-1.5">
              {BARS.map((h, i) => (
                <div
                  key={i}
                  className={i === BARS.length - 1 ? "flex-1 rounded-full bg-white" : "flex-1 rounded-full bg-white/35"}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>

          <div className="absolute top-28 right-0 w-[230px] rotate-3 rounded-2xl bg-white/12 p-4 ring-1 ring-white/20 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-full bg-white/20">
                <TargetIcon className="size-4" weight="regular" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold">Emergency fund</p>
                <p className="text-[11px] text-white/70">₹3.6L of ₹5L</p>
              </div>
            </div>
            <div className="mt-3 h-2 rounded-full bg-white/20">
              <div className="h-full w-[72%] rounded-full bg-white" />
            </div>
          </div>

          <div className="absolute bottom-0 left-10 rounded-full bg-white/12 px-4 py-2 text-[12px] font-semibold ring-1 ring-white/20 backdrop-blur-md">
            FIRE in 14 years at this pace
          </div>
        </div>
      </div>

      <p className="relative text-[12px] text-white/60">Private by design. Your data stays yours.</p>
    </aside>
  );
}

// Mobile follows Figma "1 · Onboarding" (Sign in 64:10976 / Sign up
// 64:11046): bg/canvas + Screen backdrop, content in a 24px gutter from the
// top. Desktop keeps the split hero panel beside the same form.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-wl-canvas lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <HeroPanel />
      <main className="wl-mobile relative flex min-h-svh flex-col items-center overflow-x-clip bg-wl-canvas px-6 pt-[calc(max(8px,env(safe-area-inset-top))+52px)] pb-[calc(32px+env(safe-area-inset-bottom))] lg:justify-center lg:py-10">
        <ScreenBackdrop className="lg:hidden" />
        <div className="relative w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}

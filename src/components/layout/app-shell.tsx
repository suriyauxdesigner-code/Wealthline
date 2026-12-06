import type { ReactNode } from "react";

import { AppSidebar } from "./app-sidebar";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { MobileNav } from "./mobile-nav";
import { StoreInitializer } from "./store-initializer";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh">
      <StoreInitializer />
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-4 pb-28 pt-5 lg:px-10 lg:pb-12 lg:pt-4">
          <div className="mx-auto w-full max-w-[1320px]">{children}</div>
        </main>
      </div>
      <InstallPrompt />
      <MobileNav />
    </div>
  );
}

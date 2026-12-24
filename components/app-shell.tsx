"use client";

import { MobileNav } from "@/components/mobile-nav";
import { useState } from "react";
import { Suspense } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { TopBar } from "@/components/top-bar";
import { ClockTzProvider } from "@/components/market-clock/clock-tz-context";
import { NotificationScheduler } from "@/components/notification-scheduler";
import { Toaster } from "@/components/ui/sonner";

export function AppShell({ isAdmin, children }: { isAdmin: boolean; children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <ClockTzProvider>
      <NotificationScheduler />
      <div className="flex h-dvh overflow-hidden" style={{ background: "var(--color-bg-base)" }}>
        <AppSidebar isAdmin={isAdmin} mobileOpen={mobileOpen} onMobileOpenChange={setMobileOpen} />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <TopBar onMenuClick={() => setMobileOpen(true)} />
          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <Suspense>{children}</Suspense>
          </main>
          <MobileNav onMore={() => setMobileOpen(true)} />
        </div>
      </div>
      <Toaster position="bottom-right" />
    </ClockTzProvider>
  );
}

"use client";

import AppSidebar from "./AppSidebar";
import MobileTopBar from "./MobileTopBar";
import MobileBottomNav from "./MobileBottomNav";
import { ProfitProvider } from "./ProfitGate";
import { SidebarProvider } from "./layout/SidebarContext";
import { AlertsProvider } from "./alerts/AlertsProvider";
import FeedbackHost from "./ui/FeedbackHost";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ProfitProvider>
      <SidebarProvider>
        <AlertsProvider>
          <div className="min-h-dvh flex bg-page">
            <AppSidebar />

            <div className="flex-1 min-w-0 flex flex-col">
              <MobileTopBar />
              <main
                className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 md:pt-7
                  pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-12"
              >
                {children}
              </main>
            </div>
          </div>
          <MobileBottomNav />
          <FeedbackHost />
        </AlertsProvider>
      </SidebarProvider>
    </ProfitProvider>
  );
}

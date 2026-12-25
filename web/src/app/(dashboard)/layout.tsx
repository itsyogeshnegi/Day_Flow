"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ToastProvider } from "@/components/ui/toast";
import { UserProvider } from "@/components/layout/user-provider";
import { OfflineStatusBanner } from "@/components/pwa/OfflineStatusBanner";

const CommandPalette = dynamic(
  () => import("@/components/layout/command-palette").then((m) => m.CommandPalette),
  { ssr: false }
);
const QuickAddTaskDialog = dynamic(
  () => import("@/components/dashboard/quick-add-task-dialog").then((m) => m.QuickAddTaskDialog),
  { ssr: false }
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <ToastProvider>
      <UserProvider>
        <div className="flex min-h-screen bg-background">
        {/* Desktop Collapsible Sidebar */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
        />

        {/* Mobile Navigation Drawer */}
        <MobileNav
          open={mobileNavOpen}
          onOpenChange={setMobileNavOpen}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <Header
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onToggleMobileNav={() => setMobileNavOpen(true)}
          />

          <OfflineStatusBanner />

          <main className="flex-1 px-4 sm:px-7 py-5 sm:py-6 max-w-[1440px] w-full mx-auto min-w-0 animate-in fade-in duration-150">
            {children}
          </main>
        </div>

        {/* Quick Add Task Dialog Modal */}
        <QuickAddTaskDialog
          open={quickAddOpen}
          onOpenChange={setQuickAddOpen}
          onTaskCreated={() => {
            window.dispatchEvent(new CustomEvent("task-created"));
          }}
        />

        {/* Global Command Palette (⌘K) */}
        <CommandPalette
          open={searchOpen}
          onOpenChange={setSearchOpen}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
        />
        </div>
      </UserProvider>
    </ToastProvider>
  );
}

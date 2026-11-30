"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Search,
  Plus,
  Menu,
  Moon,
  Sun,
  Laptop,
  CheckCircle2,
  Clock,
  LogOut,
  User,
  Settings,
  ChevronRight,
} from "lucide-react";
import { Button } from "../ui/button";
import { Dropdown, DropdownItem, DropdownSeparator } from "../ui/dropdown";
import { Avatar } from "../ui/avatar";
import { useTheme } from "./theme-provider";
import { useUserProfile } from "./user-provider";
import { NotificationCenter } from "@/features/reminders";

interface HeaderProps {
  title?: string;
  description?: string;
  onOpenQuickAdd?: () => void;
  onOpenSearch?: () => void;
  onToggleMobileNav?: () => void;
  children?: React.ReactNode;
}

export function Header({
  title,
  description,
  onOpenQuickAdd,
  onOpenSearch,
  onToggleMobileNav,
  children,
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { user, initials } = useUserProfile();

  // Compute breadcrumbs
  const pathSegments = pathname.split("/").filter(Boolean);
  const currentSegment = pathSegments[0] || "today";
  const displayTitle =
    title ||
    currentSegment.charAt(0).toUpperCase() + currentSegment.slice(1).replace("-", " ");

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      if (
        typeof window !== "undefined" &&
        (window as unknown as { Clerk?: { signOut: () => Promise<void> } }).Clerk
      ) {
        await (
          window as unknown as { Clerk: { signOut: () => Promise<void> } }
        ).Clerk.signOut();
      }
    } catch {
      // Fallback redirect
    }
    router.replace("/sign-in");
    router.refresh();
  };

  return (
    <header className="h-16 border-b border-border/70 bg-card/40 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Left section: Mobile Hamburger + Breadcrumbs / Page Title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="p-1.5 sm:p-2 -ml-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted md:hidden shrink-0"
          title="Open Navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex flex-col min-w-0">
          {/* Breadcrumb line */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span>Workspace</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
            <span className="text-foreground capitalize">{currentSegment}</span>
          </div>

          <h1 className="text-sm sm:text-lg font-bold tracking-tight text-foreground truncate">
            {displayTitle}
          </h1>
        </div>
      </div>

      {/* Right section: Search bar, Notifications, Theme, User dropdown */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Global Search trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center justify-center sm:justify-start gap-2 h-9 w-9 sm:w-56 p-0 sm:px-3 rounded-lg border border-input bg-background/60 hover:bg-background text-xs text-muted-foreground hover:text-foreground shadow-sm transition-colors shrink-0"
          title="Search or jump to... (⌘K)"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline truncate">Search or jump to...</span>
          <kbd className="ml-auto pointer-events-none hidden sm:inline-flex h-4 select-none items-center rounded border border-border bg-muted px-1 font-mono text-[9px]">
            ⌘K
          </kbd>
        </button>

        {/* Quick Add Button */}
        {onOpenQuickAdd && (
          <Button
            size="sm"
            onClick={onOpenQuickAdd}
            className="gap-1.5 h-9 shadow-sm hidden sm:inline-flex shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>New Task</span>
          </Button>
        )}

        {/* Notification Bell with indicator */}
        <div className="shrink-0">
          <NotificationCenter />
        </div>

        {/* Theme Switcher Dropdown */}
        <div className="shrink-0">
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Toggle Theme"
              >
                {theme === "dark" ? (
                  <Moon className="h-4 w-4" />
                ) : theme === "light" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Laptop className="h-4 w-4" />
                )}
              </button>
            }
          >
            <DropdownItem onClick={() => setTheme("light")}>
              <Sun className="h-4 w-4" />
              <span>Light</span>
            </DropdownItem>
            <DropdownItem onClick={() => setTheme("dark")}>
              <Moon className="h-4 w-4" />
              <span>Dark</span>
            </DropdownItem>
            <DropdownItem onClick={() => setTheme("system")}>
              <Laptop className="h-4 w-4" />
              <span>System</span>
            </DropdownItem>
          </Dropdown>
        </div>

        {/* User Profile Dropdown */}
        <div className="shrink-0">
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                className="rounded-full ring-offset-background transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 block"
              >
                <Avatar
                  fallback={initials}
                  size="sm"
                  src={user?.avatarUrl || undefined}
                />
              </button>
            }
          >
            <div className="px-3 py-2 border-b border-border/60">
              <p className="text-xs font-bold text-foreground">
                {user?.name || "DayFlow User"}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {user?.email || "user@dayflow.dev"}
              </p>
            </div>
            <div className="p-1">
              <DropdownItem onClick={() => router.push("/settings")}>
                <Settings className="h-3.5 w-3.5" />
                <span>Settings</span>
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem onClick={handleSignOut} destructive>
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </DropdownItem>
            </div>
          </Dropdown>
        </div>
      </div>
    </header>
  );
}

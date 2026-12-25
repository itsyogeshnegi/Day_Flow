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
  const segmentLabels: Record<string, string> = {
    today: "Today Command Center",
    cashflow: "Money Plan",
    fitness: "Food & Fitness",
    shopping: "Shopping & Groceries",
    wishlist: "Wish List",
    subscriptions: "Subscriptions & EMIs",
  };
  const displayTitle =
    title ||
    segmentLabels[currentSegment] ||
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
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur-md px-3.5 sm:px-7 flex items-center justify-between gap-3 sticky top-0 z-20">
      {/* Left section: Mobile Hamburger + Breadcrumbs / Page Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-secondary md:hidden shrink-0"
          title="Open Navigation"
          aria-label="Open navigation menu"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>

        <div className="flex flex-col min-w-0">
          {/* Breadcrumb line */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span>Workspace</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
            <span className="text-sky-600 dark:text-sky-400 capitalize">{currentSegment}</span>
          </div>

          <h1 className="font-display text-sm sm:text-base font-semibold tracking-tight text-foreground truncate leading-tight">
            {displayTitle}
          </h1>
        </div>
      </div>

      {/* Center/Right: Global Search + Actions */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Global Search trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center justify-center sm:justify-between gap-2 h-9 w-9 sm:w-56 md:w-64 lg:w-72 p-0 sm:px-3.5 rounded-xl border border-border bg-card hover:border-sky-400/60 text-xs text-muted-foreground hover:text-foreground transition-colors shrink-0"
          title="Search or jump to... (⌘K)"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline truncate">Search or jump to...</span>
          </span>
          <kbd className="pointer-events-none hidden sm:inline-flex items-center rounded bg-secondary border border-border/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground/80 shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Quick Add Button */}
        {onOpenQuickAdd && (
          <Button
            size="sm"
            onClick={onOpenQuickAdd}
            className="gap-1.5 h-9 rounded-full px-3.5 shadow-sm hidden sm:inline-flex shrink-0"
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
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                title="Toggle Theme"
                aria-label="Toggle theme"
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

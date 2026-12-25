"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  CheckSquare2,
  Calendar,
  Flame,
  Briefcase,
  BarChart3,
  Settings,
  Repeat,
  CreditCard,
  KeyRound,
  Wallet,
  Activity,
  ShoppingCart,
  Gift,
  Layers,
  ChevronLeft,
  Plus,
  PanelLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Tooltip } from "../ui/tooltip";
import { Avatar } from "../ui/avatar";
import { useUserProfile } from "./user-provider";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { title: "Today", href: "/today", icon: CalendarCheck2 },
  { title: "Tasks", href: "/tasks", icon: CheckSquare2 },
  { title: "Calendar", href: "/calendar", icon: Calendar },
  { title: "Habits", href: "/habits", icon: Flame },
  { title: "Interviews", href: "/interviews", icon: Briefcase },
  { title: "Subscriptions & EMIs", href: "/subscriptions", icon: Repeat },
  { title: "Money Plan", href: "/cashflow", icon: Wallet },
  { title: "Food & Fitness", href: "/fitness", icon: Activity },
  { title: "Shopping", href: "/shopping", icon: ShoppingCart },
  { title: "Wish List", href: "/wishlist", icon: Gift },
  { title: "Cards", href: "/cards", icon: CreditCard },
  { title: "Credentials", href: "/credentials", icon: KeyRound },
  { title: "Analytics", href: "/analytics", icon: BarChart3 },
  { title: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenQuickAdd?: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  onOpenQuickAdd,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, initials } = useUserProfile();

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col h-screen sticky top-0 select-none z-30 border-r border-border bg-card transition-all duration-300 ease-in-out shrink-0",
        collapsed ? "w-16" : "w-60 lg:w-64"
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-3.5 border-b border-border/70">
        <Link
          href="/today"
          className={cn(
            "flex items-center gap-2.5 group overflow-hidden",
            collapsed && "justify-center w-full"
          )}
        >
          <div className="h-9 w-9 rounded-lg overflow-hidden shadow-md shadow-blue-900/40 border border-blue-500/30 transition-transform group-hover:scale-105 shrink-0 bg-[#050B1E]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png?v=5" alt="DayFlow" className="h-full w-full object-cover" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-display font-semibold tracking-tight text-foreground text-sm flex items-center gap-1.5">
                DayFlow
                <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 bg-primary/15 text-blue-600 dark:text-blue-300 rounded">
                  v1.0
                </span>
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                Productivity Suite
              </span>
            </div>
          )}
        </Link>

        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="w-7 h-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            title="Collapse Sidebar"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Primary Pill CTA */}
      <div className="p-3.5 pb-2">
        {collapsed ? (
          <Tooltip content="Quick Add Task (⌘K)" position="right">
            <Button
              size="icon"
              onClick={onOpenQuickAdd}
              className="h-9 w-9 rounded-full mx-auto shadow-sm"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </Tooltip>
        ) : (
          <Button
            onClick={onOpenQuickAdd}
            className="w-full h-9 rounded-full justify-between px-4 shadow-sm hover:shadow"
          >
            <span className="inline-flex items-center gap-2 text-[13px] font-medium">
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </span>
            <kbd className="pointer-events-none inline-flex items-center rounded-full bg-background/25 px-2 py-0.5 font-mono text-[10px] font-medium text-primary-foreground">
              ⌘K
            </kbd>
          </Button>
        )}
      </div>

      {/* Main Navigation */}
      <nav aria-label="Workspace Sections" className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/today" && pathname?.startsWith(item.href));
          const Icon = item.icon;

          const content = (
            <Link
              href={item.href}
              prefetch={false}
              className={cn(
                "flex items-center rounded-lg text-[13px] font-medium transition-all group relative",
                collapsed
                  ? "justify-center h-10 w-10 mx-auto"
                  : "justify-between gap-3 px-3 py-2",
                isActive
                  ? "bg-primary/15 text-blue-700 dark:text-blue-300 border border-primary/30 nav-active-glow"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/80 border border-transparent"
              )}
            >
              <span className={cn("inline-flex items-center min-w-0", collapsed ? "" : "gap-3")}>
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform group-hover:scale-105",
                    isActive
                      ? "text-blue-600 dark:text-sky-400"
                      : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                {!collapsed && <span className="truncate">{item.title}</span>}
              </span>
              {!collapsed && item.badge && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-500 tabular-nums">
                  {item.badge}
                </span>
              )}
              {!collapsed && isActive && !item.badge && (
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" aria-hidden="true" />
              )}
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.href} content={item.title} position="right">
                {content}
              </Tooltip>
            );
          }

          return <div key={item.href}>{content}</div>;
        })}
      </nav>

      {/* Expand Button When Collapsed */}
      {collapsed && (
        <div className="p-3 border-t border-border/70 flex justify-center">
          <Tooltip content="Expand Sidebar" position="right">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              aria-label="Expand sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      )}

      {/* Bottom Pinned User Profile Card */}
      <div className="p-3 border-t border-border">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-xl bg-secondary/75 border border-border hover:border-border/90 hover:bg-secondary p-2.5 transition-colors",
            collapsed && "justify-center p-1.5 bg-transparent border-transparent"
          )}
        >
          <Avatar
            fallback={initials}
            size={collapsed ? "sm" : "md"}
            src={user?.avatarUrl || undefined}
          />
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] font-semibold text-foreground truncate">
                {user?.name || "DayFlow User"}
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                {user?.email || "user@dayflow.dev"}
              </span>
            </div>
          )}
        </Link>
      </div>
    </aside>
  );
}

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
  Layers,
  ChevronRight,
  Plus,
  PanelLeftClose,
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
        "hidden md:flex flex-col h-screen sticky top-0 select-none z-30 border-r border-border/80 bg-card/70 backdrop-blur-md transition-all duration-300 ease-in-out",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-3.5 border-b border-border/50">
        <Link
          href="/today"
          className={cn(
            "flex items-center gap-2.5 group overflow-hidden",
            collapsed && "justify-center w-full"
          )}
        >
          <div className="h-8 w-8 rounded-lg overflow-hidden shadow-md shadow-blue-500/25 border border-blue-500/30 transition-transform group-hover:scale-105 shrink-0 bg-[#0055cc]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="DayFlow" className="h-full w-full object-cover" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-semibold tracking-tight text-foreground text-sm flex items-center gap-1.5">
                DayFlow
                <span className="text-[10px] font-medium px-1.5 py-0.2 bg-primary/10 text-primary rounded-full">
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
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Collapse Sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Quick Action Button */}
      <div className="p-3">
        {collapsed ? (
          <Tooltip content="Quick Add Task (⌘K)" position="right">
            <Button
              size="icon"
              onClick={onOpenQuickAdd}
              className="h-10 w-10 mx-auto shadow-sm"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </Tooltip>
        ) : (
          <Button
            onClick={onOpenQuickAdd}
            className="w-full justify-start gap-2 h-9 shadow-sm hover:shadow"
          >
            <Plus className="h-4 w-4" />
            <span className="text-xs font-semibold">New Task</span>
            <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-primary-foreground/20 bg-primary-foreground/10 px-1.5 font-mono text-[10px] font-medium text-primary-foreground">
              ⌘K
            </kbd>
          </Button>
        )}
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-1">
        {!collapsed && (
          <div className="px-3 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            Workspace
          </div>
        )}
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
                "flex items-center rounded-lg text-xs font-medium transition-all group relative",
                collapsed
                  ? "justify-center h-10 w-10 mx-auto"
                  : "gap-3 px-3 py-2",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-transform group-hover:scale-105",
                  isActive
                    ? "text-primary-foreground"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate">{item.title}</span>
                  {item.badge && (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-semibold",
                        isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <ChevronRight className="h-3.5 w-3.5 ml-auto text-primary-foreground/70" />
                  )}
                </>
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
      </div>

      {/* Expand Button When Collapsed */}
      {collapsed && (
        <div className="p-3 border-t border-border/50 flex justify-center">
          <Tooltip content="Expand Sidebar" position="right">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      )}

      {/* Footer User Profile */}
      <div className="p-3 border-t border-border/50 bg-background/40">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-muted/60 transition-colors",
            collapsed && "justify-center p-0"
          )}
        >
          <Avatar
            fallback={initials}
            size={collapsed ? "sm" : "md"}
            src={user?.avatarUrl || undefined}
          />
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="text-xs font-semibold text-foreground truncate">
                {user?.name || "DayFlow User"}
              </span>
              <span className="text-[10px] text-muted-foreground truncate">
                {user?.email || "user@dayflow.dev"}
              </span>
            </div>
          )}
        </Link>
      </div>
    </aside>
  );
}

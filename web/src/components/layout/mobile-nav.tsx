"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, Layers, Plus } from "lucide-react";
import { NAV_ITEMS } from "./sidebar";
import { Button } from "../ui/button";
import { Avatar } from "../ui/avatar";
import { cn } from "@/lib/utils";
import { useUserProfile } from "./user-provider";

interface MobileNavProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenQuickAdd?: () => void;
}

export function MobileNav({
  open,
  onOpenChange,
  onOpenQuickAdd,
}: MobileNavProps) {
  const pathname = usePathname();
  const { user, initials } = useUserProfile();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity"
        onClick={() => onOpenChange(false)}
      />

      {/* Slide-over Drawer */}
      <div className="fixed inset-y-0 left-0 w-[82vw] max-w-[300px] bg-card border-r border-border p-4 shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border/70">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg overflow-hidden shadow-md shadow-blue-900/40 border border-blue-500/30 bg-[#050B1E]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/icon-192.png?v=5" alt="DayFlow" className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col">
              <span className="font-display font-semibold text-sm tracking-tight text-foreground flex items-center gap-1.5">
                DayFlow
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/15 text-blue-600 dark:text-blue-300">
                  v1.0
                </span>
              </span>
              <span className="text-[11px] text-muted-foreground">Productivity Suite</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Action */}
        <div className="py-3.5">
          <Button
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onOpenQuickAdd?.();
            }}
            className="w-full h-9 rounded-full justify-between px-4 text-xs"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </span>
            <kbd className="rounded-full bg-background/25 px-2 py-0.5 font-mono text-[10px]">⌘K</kbd>
          </Button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto space-y-1 py-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/today" && pathname?.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={() => onOpenChange(false)}
                className={cn(
                  "flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors min-h-[42px]",
                  isActive
                    ? "bg-primary/15 text-blue-700 dark:text-blue-300 border border-primary/30 nav-active-glow"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/80 border border-transparent"
                )}
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-blue-600 dark:text-sky-400" : "text-muted-foreground"
                    )}
                  />
                  <span className="truncate">{item.title}</span>
                </span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" aria-hidden="true" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Footer Profile */}
        <div className="pt-3 border-t border-border">
          <Link
            href="/settings"
            onClick={() => onOpenChange(false)}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-secondary/75 border border-border hover:bg-secondary"
          >
            <Avatar
              fallback={initials}
              size="sm"
              src={user?.avatarUrl || undefined}
            />
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] font-semibold text-foreground truncate">
                {user?.name || "DayFlow User"}
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                {user?.email || "user@dayflow.dev"}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

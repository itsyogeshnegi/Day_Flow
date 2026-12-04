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
      <div className="fixed inset-y-0 left-0 w-3/4 max-w-xs bg-card border-r border-border p-4 shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg overflow-hidden shadow-md shadow-blue-500/25 border border-blue-500/30 bg-[#0055cc]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/icon-192.png" alt="DayFlow" className="h-full w-full object-cover" />
            </div>
            <span className="font-bold text-sm tracking-tight text-foreground">
              DayFlow
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Action */}
        <div className="py-3">
          <Button
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onOpenQuickAdd?.();
            }}
            className="w-full gap-2 text-xs"
          >
            <Plus className="h-4 w-4" />
            <span>New Task</span>
          </Button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto space-y-1 py-2">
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
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </div>

        {/* Footer Profile */}
        <div className="pt-3 border-t border-border/60">
          <Link
            href="/settings"
            onClick={() => onOpenChange(false)}
            className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-muted"
          >
            <Avatar
              fallback={initials}
              size="sm"
              src={user?.avatarUrl || undefined}
            />
            <div className="flex flex-col truncate">
              <span className="text-xs font-semibold text-foreground truncate">
                {user?.name || "DayFlow User"}
              </span>
              <span className="text-[10px] text-muted-foreground truncate">
                {user?.email || "user@dayflow.dev"}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
  Plus,
  Search,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Dialog } from "../ui/dialog";
import { cn } from "@/lib/utils";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenQuickAdd: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  onOpenQuickAdd,
}: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  const navigationItems = [
    { title: "Today's Command Center", href: "/today", icon: CalendarCheck2, category: "Navigation" },
    { title: "Tasks & Deliverables", href: "/tasks", icon: CheckSquare2, category: "Navigation" },
    { title: "Calendar & Schedule", href: "/calendar", icon: Calendar, category: "Navigation" },
    { title: "Daily Habits & Streaks", href: "/habits", icon: Flame, category: "Navigation" },
    { title: "Interviews & Schedule Tracker", href: "/interviews", icon: Briefcase, category: "Navigation" },
    { title: "Subscriptions & EMIs", href: "/subscriptions", icon: Repeat, category: "Navigation" },
    { title: "Money Plan & Cashflow Gauge", href: "/cashflow", icon: Wallet, category: "Navigation" },
    { title: "Food & Fitness Tracker", href: "/fitness", icon: Activity, category: "Navigation" },
    { title: "Shopping & Groceries List", href: "/shopping", icon: ShoppingCart, category: "Navigation" },
    { title: "Wish List (Big & Small Wishes)", href: "/wishlist", icon: Gift, category: "Navigation" },
    { title: "Saved Cards Vault", href: "/cards", icon: CreditCard, category: "Navigation" },
    { title: "Credentials & Password Vault", href: "/credentials", icon: KeyRound, category: "Navigation" },
    { title: "Productivity Analytics", href: "/analytics", icon: BarChart3, category: "Navigation" },
    { title: "Settings & Preferences", href: "/settings", icon: Settings, category: "Navigation" },
  ];

  const filteredItems = navigationItems.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="-m-4 sm:-m-6">
        <div className="flex items-center px-4 border-b border-border/80">
          <Search className="h-4 w-4 text-muted-foreground mr-2.5 shrink-0" />
          <input
            type="text"
            placeholder="Type a command or jump to page..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            autoFocus
          />
          <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {/* Quick Action */}
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenQuickAdd();
            }}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
          >
            <div className="h-6 w-6 rounded-md bg-primary/20 flex items-center justify-center">
              <Plus className="h-3.5 w-3.5 text-primary" />
            </div>
            <span>Create New Task</span>
            <span className="ml-auto text-[10px] text-muted-foreground">Action</span>
          </button>

          <div className="px-3 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Jump to
          </div>

          {filteredItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => handleSelect(item.href)}
                className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-xs text-foreground hover:bg-muted transition-colors text-left group"
              >
                <Icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                <span className="flex-1 font-medium">{item.title}</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
              </button>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="p-6 text-center text-xs text-muted-foreground">
              No results found for &quot;{query}&quot;
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}

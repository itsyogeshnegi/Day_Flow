"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  Plus,
  Bell,
  Calendar,
  RefreshCw,
  Pencil,
  Trash2,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  PauseCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { ISubscription, ISubscriptionSummary, ISavedCard } from "@/types";
import { SubscriptionApiClient } from "../services/subscription.api";
import { CardApiClient } from "@/features/cards/services/card.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

const SubscriptionDialog = dynamic(
  () => import("./SubscriptionDialog").then((m) => m.SubscriptionDialog),
  { ssr: false }
);

function getDaysUntil(dateKey: string): number {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [y, m, d] = dateKey.split("-").map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

function formatCurrency(amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
  };
  const symbol = symbols[currency] || `${currency} `;
  return `${symbol}${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function SubscriptionsDashboard() {
  const { toast } = useToast();

  const [subscriptions, setSubscriptions] = useState<ISubscription[]>([]);
  const [summary, setSummary] = useState<ISubscriptionSummary | null>(null);
  const [savedCards, setSavedCards] = useState<ISavedCard[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<ISubscription | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ISubscription | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [subPayload, cardsList] = await Promise.all([
        SubscriptionApiClient.list({
          status: statusFilter,
          search: debouncedSearch.trim() || undefined,
        }),
        CardApiClient.list().catch(() => [] as ISavedCard[]),
      ]);
      setSubscriptions(subPayload.subscriptions);
      setSummary(subPayload.summary);
      setSavedCards(cardsList);
    } catch (err: any) {
      toast({
        title: "Error loading subscriptions",
        description: err.message,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (payload: Partial<ISubscription>) => {
    if (editingSub) {
      await SubscriptionApiClient.update(editingSub._id, payload);
      toast({
        title: "Subscription updated",
        description: "Dates and renewal reminders have been synchronized.",
        type: "success",
      });
    } else {
      await SubscriptionApiClient.create(payload);
      toast({
        title: "Subscription added",
        description: "Renewal reminder scheduled in your Notification Center.",
        type: "success",
      });
    }
    setEditingSub(null);
    await loadData();
  };

  const handleRenewCycle = async (sub: ISubscription) => {
    try {
      const updated = await SubscriptionApiClient.renew(sub._id);
      toast({
        title: "Renewal recorded",
        description: `${sub.name} next billing date moved to ${updated.nextBillingDateKey}.`,
        type: "success",
      });
      await loadData();
    } catch (err: any) {
      toast({ title: "Failed to renew", description: err.message, type: "error" });
    }
  };

  const handleTogglePause = async (sub: ISubscription) => {
    const nextStatus = sub.status === "paused" ? "active" : "paused";
    try {
      await SubscriptionApiClient.update(sub._id, { status: nextStatus });
      toast({
        title: nextStatus === "paused" ? "Subscription paused" : "Subscription resumed",
        type: "info",
      });
      await loadData();
    } catch (err: any) {
      toast({ title: "Update failed", description: err.message, type: "error" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await SubscriptionApiClient.remove(deleteTarget._id);
      toast({ title: "Subscription deleted", type: "info" });
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  // Upcoming renewals within reminder window or 7 days
  const upcomingReminders = subscriptions.filter((s) => {
    if (s.status !== "active" && s.status !== "trial") return false;
    const days = getDaysUntil(s.nextBillingDateKey);
    const maxReminder = Math.max(7, ...(s.reminderDaysBefore || [3]));
    return days <= maxReminder;
  });

  const primaryCurrency = summary?.primaryCurrency || "INR";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscriptions & Renewal Reminders"
        description="Set subscription start, renewal, and expiry dates with automated advance reminders."
        actions={
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setEditingSub(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Subscription</span>
          </Button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
            Monthly Spend
          </p>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {formatCurrency(summary?.monthlyNormalizedSpend || 0, primaryCurrency)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">Normalized across cycles</p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
            Yearly Projection
          </p>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {formatCurrency(summary?.yearlyProjectedSpend || 0, primaryCurrency)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">Estimated annual cost</p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
            Active Plans
          </p>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {summary?.totalActive || 0}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {summary?.totalPaused || 0} paused • {summary?.totalCancelled || 0} cancelled
          </p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 border-amber-500/30 bg-amber-500/5 overflow-hidden min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold text-amber-500 uppercase tracking-wider flex items-center gap-1 truncate">
            <Bell className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Due Within 7 Days</span>
          </p>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {summary?.upcomingWithin7Days || 0}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">Upcoming renewal alerts</p>
        </Card>
      </div>

      {/* Upcoming Renewal Reminder Banner */}
      {upcomingReminders.length > 0 && (
        <Card className="p-4 border-primary/30 bg-primary/5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-foreground">
                  Upcoming Renewal Reminders
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Subscriptions approaching their billing date based on your reminder settings
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {upcomingReminders.slice(0, 6).map((sub) => {
              const days = getDaysUntil(sub.nextBillingDateKey);
              const isOverdue = days < 0;
              const isToday = days === 0;
              return (
                <div
                  key={sub._id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-background/80 border border-border/70"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {sub.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatCurrency(sub.amount, sub.currency)} •{" "}
                      <span
                        className={
                          isOverdue
                            ? "text-destructive font-semibold"
                            : isToday
                            ? "text-amber-500 font-semibold"
                            : "text-primary font-semibold"
                        }
                      >
                        {isOverdue
                          ? `Overdue by ${Math.abs(days)}d`
                          : isToday
                          ? "Renews Today"
                          : `In ${days} day${days > 1 ? "s" : ""}`}
                      </span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[11px] shrink-0"
                    onClick={() => handleRenewCycle(sub)}
                    title="Mark paid and advance to next billing cycle"
                  >
                    Renewed
                  </Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search subscriptions by name, provider, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1">
          {(["all", "active", "trial", "paused", "cancelled"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors border shrink-0 ${
                statusFilter === st
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Subscriptions Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-44 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : subscriptions.length === 0 ? (
        <EmptyState
          icon={RefreshCw}
          title="No subscriptions found"
          description="Add your recurring subscriptions to track billing dates and receive advance reminders."
          actionLabel="Add Subscription"
          onAction={() => {
            setEditingSub(null);
            setDialogOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subscriptions.map((sub) => {
            const days = getDaysUntil(sub.nextBillingDateKey);
            const isDueSoon = (sub.status === "active" || sub.status === "trial") && days <= 3;

            return (
              <Card
                key={sub._id}
                className="p-4 flex flex-col justify-between gap-4 border-l-4 hover:shadow-md transition-shadow"
                style={{ borderLeftColor: sub.color || "#6366f1" }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground truncate">
                          {sub.name}
                        </h3>
                        <Badge
                          variant={
                            sub.status === "active"
                              ? "default"
                              : sub.status === "trial"
                              ? "secondary"
                              : "outline"
                          }
                          className="text-[10px] capitalize"
                        >
                          {sub.status}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {sub.category}
                        {sub.provider ? ` • ${sub.provider}` : ""}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-base font-extrabold text-foreground">
                        {formatCurrency(sub.amount, sub.currency)}
                      </p>
                      <p className="text-[10px] text-muted-foreground capitalize">
                        / {sub.billingCycle}
                      </p>
                    </div>
                  </div>

                  {/* Dates & Countdown */}
                  <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        Next Billing
                      </span>
                      <span
                        className={`font-semibold ${
                          isDueSoon ? "text-amber-500" : "text-foreground"
                        }`}
                      >
                        {sub.nextBillingDateKey}{" "}
                        {days === 0
                          ? "(Today)"
                          : days > 0
                          ? `(${days}d left)`
                          : `(${Math.abs(days)}d ago)`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">Started</span>
                      <span className="text-foreground/80">{sub.startDateKey}</span>
                    </div>

                    {sub.endDateKey && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Expires</span>
                        <span className="text-foreground/80">{sub.endDateKey}</span>
                      </div>
                    )}
                  </div>

                  {/* Reminders & Linked Card */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {sub.reminderEnabled ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                        <Bell className="h-3 w-3" />
                        Reminds:{" "}
                        {(sub.reminderDaysBefore || []).length > 0
                          ? sub.reminderDaysBefore
                              .map((d) => (d === 0 ? "Same day" : `${d}d`))
                              .join(", ")
                          : "On"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        Reminders off
                      </span>
                    )}

                    {sub.paymentMethodLabel && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-foreground/80">
                        <CreditCard className="h-3 w-3" />
                        {sub.paymentMethodLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs gap-1 text-primary"
                      onClick={() => handleRenewCycle(sub)}
                      title="Mark paid and advance to next billing date"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Renew</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs gap-1"
                      onClick={() => handleTogglePause(sub)}
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      <span>{sub.status === "paused" ? "Resume" : "Pause"}</span>
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSub(sub);
                        setDialogOpen(true);
                      }}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      title="Edit subscription"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sub)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Delete subscription"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <SubscriptionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingSub}
        savedCards={savedCards}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Subscription"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Associated renewal reminders will be cancelled.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}

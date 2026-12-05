"use client";

import React, { useState, useMemo } from "react";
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
  Landmark,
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
import { useVersionedData } from "@/hooks/useVersionedData";
import { stableClientKey } from "@/lib/swr-cache";

const SubscriptionDialog = dynamic(
  () => import("./SubscriptionDialog").then((m) => m.SubscriptionDialog),
  { ssr: false }
);

const EmiDialog = dynamic(
  () => import("./EmiDialog").then((m) => m.EmiDialog),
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

  const [kindFilter, setKindFilter] = useState<"all" | "subscription" | "emi">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [emiDialogOpen, setEmiDialogOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<ISubscription | null>(null);
  const [editingEmi, setEditingEmi] = useState<ISubscription | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ISubscription | null>(null);

  const queryParams = {
    kind: kindFilter,
    status: statusFilter,
    search: debouncedSearch.trim() || undefined,
  };
  const subCacheKey = stableClientKey("subscriptions:list", queryParams);

  const {
    data: subPayload,
    isLoading: loading,
    refresh: refreshSubscriptions,
  } = useVersionedData<{ subscriptions: ISubscription[]; summary: ISubscriptionSummary }>({
    domain: "subscriptions",
    cacheKey: subCacheKey,
    fetcher: () => SubscriptionApiClient.list(queryParams),
    onError: (err) => {
      toast({
        title: "Error loading subscriptions",
        description: err.message,
        type: "error",
      });
    },
  });

  const { data: savedCardsList } = useVersionedData<ISavedCard[]>({
    domain: "cards",
    cacheKey: "cards:list:all",
    fetcher: () => CardApiClient.list().catch(() => [] as ISavedCard[]),
  });

  const subscriptions = subPayload?.subscriptions ?? [];
  const summary = subPayload?.summary ?? null;
  const savedCards = savedCardsList ?? [];

  const loadData = async () => {
    await refreshSubscriptions();
  };

  const handleSave = async (payload: Partial<ISubscription>) => {
    const isEmi = payload.kind === "emi";
    if (editingSub || editingEmi) {
      const targetId = (editingSub || editingEmi)!._id;
      await SubscriptionApiClient.update(targetId, payload);
      toast({
        title: isEmi ? "EMI updated" : "Subscription updated",
        description: "Dates and payment reminders have been synchronized.",
        type: "success",
      });
    } else {
      await SubscriptionApiClient.create(payload);
      toast({
        title: isEmi ? "EMI added" : "Subscription added",
        description: "Payment reminder scheduled in your Notification Center.",
        type: "success",
      });
    }
    setEditingSub(null);
    setEditingEmi(null);
    await loadData();
  };

  const handleRenewCycle = async (sub: ISubscription) => {
    try {
      const updated = await SubscriptionApiClient.renew(sub._id);
      if (sub.kind === "emi") {
        toast({
          title: updated.status === "completed" ? "Final EMI completed!" : "EMI installment recorded",
          description:
            updated.status === "completed"
              ? `${sub.name} has been marked as completed.`
              : `${sub.name} next due date moved to ${updated.nextBillingDateKey}.`,
          type: "success",
        });
      } else {
        toast({
          title: "Renewal recorded",
          description: `${sub.name} next billing date moved to ${updated.nextBillingDateKey}.`,
          type: "success",
        });
      }
      await loadData();
    } catch (err: any) {
      toast({ title: "Failed to update payment", description: err.message, type: "error" });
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
        title="Subscriptions, EMIs & Reminders"
        description="Track recurring subscriptions and monthly EMIs with start, due, and end dates plus advance alerts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => {
                setEditingEmi(null);
                setEmiDialogOpen(true);
              }}
            >
              <Landmark className="h-4 w-4 text-cyan-500" />
              <span>Add EMI</span>
            </Button>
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
          </div>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
            Monthly Outflow
          </p>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {formatCurrency(summary?.monthlyNormalizedSpend || 0, primaryCurrency)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            Subs {formatCurrency(summary?.monthlySubscriptionSpend || 0, primaryCurrency)} • EMIs{" "}
            {formatCurrency(summary?.monthlyEmiSpend || 0, primaryCurrency)}
          </p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
            {(summary?.activeEmisCount || 0) > 0 ? "Remaining EMI Balance" : "Yearly Projection"}
          </p>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {(summary?.activeEmisCount || 0) > 0
              ? formatCurrency(summary?.remainingEmiCommitment || 0, primaryCurrency)
              : formatCurrency(summary?.yearlyProjectedSpend || 0, primaryCurrency)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {(summary?.activeEmisCount || 0) > 0
              ? `${summary?.activeEmisCount || 0} active EMI${summary?.activeEmisCount === 1 ? "" : "s"}`
              : "Estimated annual cost"}
          </p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
            Active Commitments
          </p>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {summary?.totalActive || 0}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {summary?.activeSubscriptionsCount || 0} subs • {summary?.activeEmisCount || 0} EMIs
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
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">Upcoming payment alerts</p>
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
                          ? sub.kind === "emi"
                            ? "EMI Due Today"
                            : "Renews Today"
                          : `In ${days} day${days > 1 ? "s" : ""}`}
                      </span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[11px] shrink-0"
                    onClick={() => handleRenewCycle(sub)}
                    title={
                      sub.kind === "emi"
                        ? "Mark EMI installment paid and advance to next month"
                        : "Mark paid and advance to next billing cycle"
                    }
                  >
                    {sub.kind === "emi" ? "Paid" : "Renewed"}
                  </Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Search & Filter Bar */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search subscriptions or EMIs by name, bank, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1">
            {(
              [
                { value: "all", label: "All" },
                { value: "subscription", label: "Subscriptions" },
                { value: "emi", label: "EMIs" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setKindFilter(tab.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border shrink-0 ${
                  kindFilter === tab.value
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1">
          {(["all", "active", "trial", "paused", "completed", "cancelled"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition-colors border shrink-0 ${
                statusFilter === st
                  ? "bg-secondary text-foreground border-border shadow-xs"
                  : "bg-transparent text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/50"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Subscriptions & EMIs Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-44 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : subscriptions.length === 0 ? (
        <EmptyState
          icon={kindFilter === "emi" ? Landmark : RefreshCw}
          title={kindFilter === "emi" ? "No EMIs found" : "No subscriptions or EMIs found"}
          description={
            kindFilter === "emi"
              ? "Add your monthly EMIs to track remaining tenure, due dates, and advance payment reminders."
              : "Add your recurring subscriptions or EMIs to track due dates and receive advance reminders."
          }
          actionLabel={kindFilter === "emi" ? "Add EMI" : "Add Subscription"}
          onAction={() => {
            if (kindFilter === "emi") {
              setEditingEmi(null);
              setEmiDialogOpen(true);
            } else {
              setEditingSub(null);
              setDialogOpen(true);
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subscriptions.map((sub) => {
            const isEmi = sub.kind === "emi";
            const days = getDaysUntil(sub.nextBillingDateKey);
            const isDueSoon = (sub.status === "active" || sub.status === "trial") && days <= 3;
            const totalEmis = sub.emiTotalInstallments ?? 0;
            const paidEmis = sub.emiPaidInstallments ?? 0;
            const remainingEmis = Math.max(0, totalEmis - paidEmis);
            const emiProgressPct =
              totalEmis > 0 ? Math.min(100, Math.round((paidEmis / totalEmis) * 100)) : 0;

            return (
              <Card
                key={sub._id}
                className="p-4 flex flex-col justify-between gap-4 border-l-4 hover:shadow-md transition-shadow"
                style={{ borderLeftColor: sub.color || (isEmi ? "#06b6d4" : "#6366f1") }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground truncate">
                          {sub.name}
                        </h3>
                        {isEmi && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-cyan-500/40 bg-cyan-500/10 text-cyan-500"
                          >
                            EMI
                          </Badge>
                        )}
                        <Badge
                          variant={
                            sub.status === "active"
                              ? "default"
                              : sub.status === "trial" || sub.status === "completed"
                              ? "secondary"
                              : "outline"
                          }
                          className="text-[10px] capitalize"
                        >
                          {sub.status}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                        {sub.category}
                        {sub.provider ? ` • ${sub.provider}` : ""}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-base font-extrabold text-foreground">
                        {formatCurrency(sub.amount, sub.currency)}
                      </p>
                      <p className="text-[10px] text-muted-foreground capitalize">
                        / {isEmi ? "month" : sub.billingCycle}
                      </p>
                    </div>
                  </div>

                  {/* EMI Progress Bar */}
                  {isEmi && totalEmis > 0 && (
                    <div className="p-2.5 rounded-lg bg-cyan-500/5 border border-cyan-500/20 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-foreground">
                          {paidEmis}/{totalEmis} EMIs paid
                        </span>
                        <span className="text-cyan-500 font-semibold">
                          {remainingEmis} left ({formatCurrency(remainingEmis * sub.amount, sub.currency)})
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-cyan-500 transition-all"
                          style={{ width: `${emiProgressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Dates & Countdown */}
                  <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {isEmi ? "Next EMI Due" : "Next Billing"}
                      </span>
                      <span
                        className={`font-semibold ${
                          isDueSoon ? "text-amber-500" : "text-foreground"
                        }`}
                      >
                        {sub.status === "completed"
                          ? "Completed"
                          : `${sub.nextBillingDateKey} ${
                              days === 0
                                ? "(Today)"
                                : days > 0
                                ? `(${days}d left)`
                                : `(${Math.abs(days)}d ago)`
                            }`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">Started</span>
                      <span className="text-foreground/80">{sub.startDateKey}</span>
                    </div>

                    {sub.endDateKey && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">
                          {isEmi ? "Last EMI" : "Expires"}
                        </span>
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
                    {sub.status !== "completed" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs gap-1 text-primary"
                        onClick={() => handleRenewCycle(sub)}
                        title={
                          isEmi
                            ? "Mark EMI installment paid and advance to next month"
                            : "Mark paid and advance to next billing date"
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isEmi ? "Mark Paid" : "Renew"}</span>
                      </Button>
                    )}
                    {sub.status !== "completed" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs gap-1"
                        onClick={() => handleTogglePause(sub)}
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        <span>{sub.status === "paused" ? "Resume" : "Pause"}</span>
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isEmi) {
                          setEditingEmi(sub);
                          setEmiDialogOpen(true);
                        } else {
                          setEditingSub(sub);
                          setDialogOpen(true);
                        }
                      }}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      title={isEmi ? "Edit EMI" : "Edit subscription"}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sub)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title={isEmi ? "Delete EMI" : "Delete subscription"}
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

      <EmiDialog
        open={emiDialogOpen}
        onOpenChange={setEmiDialogOpen}
        initialData={editingEmi}
        savedCards={savedCards}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={deleteTarget?.kind === "emi" ? "Delete EMI" : "Delete Subscription"}
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Associated payment reminders will be cancelled.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}

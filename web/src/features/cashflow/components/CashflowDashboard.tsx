"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Wallet,
  Plus,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  PiggyBank,
  Pencil,
  Trash2,
  CopyCheck,
  Landmark,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  CashflowEntryType,
  ICashflowDashboard,
  ICashflowEntry,
} from "@/types";
import { CashflowApiClient } from "../services/cashflow.api";
import { useVersionedData } from "@/hooks/useVersionedData";
import { stableClientKey } from "@/lib/swr-cache";

const CashflowEntryDialog = dynamic(
  () => import("./CashflowEntryDialog").then((m) => m.CashflowEntryDialog),
  { ssr: false }
);

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatMoney(amount: number, currency = "INR"): string {
  const symbols: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
  const sym = symbols[currency] || `${currency} `;
  const sign = amount < 0 ? "-" : "";
  return `${sign}${sym}${Math.abs(amount).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export function CashflowDashboard() {
  const { toast } = useToast();

  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);

  // Plan inputs
  const [salaryTarget, setSalaryTarget] = useState("");
  const [savingsTarget, setSavingsTarget] = useState("");
  const [savingPlan, setSavingPlan] = useState(false);

  // Dialogs
  const [dialogOpen, setDialogOpen] = useState(false);
  const [defaultType, setDefaultType] = useState<CashflowEntryType>("freelance");
  const [editingEntry, setEditingEntry] = useState<ICashflowEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ICashflowEntry | null>(null);

  const {
    data: dashboardData,
    isLoading: loading,
    refresh: loadDashboard,
  } = useVersionedData<ICashflowDashboard>({
    domain: "cashflow",
    cacheKey: stableClientKey("cashflow:dashboard", { monthKey }),
    fetcher: () => CashflowApiClient.getDashboard(monthKey),
    onData: (data) => {
      setSalaryTarget(
        data.plan.monthlySalaryTarget ? String(data.plan.monthlySalaryTarget) : ""
      );
      setSavingsTarget(data.plan.savingsTarget ? String(data.plan.savingsTarget) : "");
    },
    onError: (err) => {
      toast({
        title: "Failed to load money plan",
        description: err.message,
        type: "error",
      });
    },
  });

  const dashboard = dashboardData ?? null;

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      await CashflowApiClient.savePlan({
        monthKey,
        monthlySalaryTarget: Number(salaryTarget || 0),
        savingsTarget: Number(savingsTarget || 0),
        currency: dashboard?.plan.currency || "INR",
      });
      toast({
        title: "Monthly targets updated",
        description: "Cashflow gauge recalculated.",
        type: "success",
      });
      await loadDashboard();
    } catch (err: any) {
      toast({ title: "Save failed", description: err.message, type: "error" });
    } finally {
      setSavingPlan(false);
    }
  };

  const handleSaveEntry = async (payload: Partial<ICashflowEntry>) => {
    if (editingEntry) {
      await CashflowApiClient.updateEntry(editingEntry._id, payload);
      toast({ title: "Entry updated", type: "success" });
    } else {
      await CashflowApiClient.createEntry(payload);
      toast({ title: "Entry added to Money Plan", type: "success" });
    }
    setEditingEntry(null);
    await loadDashboard();
  };

  const handleToggleStatus = async (entry: ICashflowEntry) => {
    const isIncome =
      entry.type === "salary" || entry.type === "freelance" || entry.type === "extra_income";
    const nextStatus = isIncome
      ? entry.status === "received"
        ? "expected"
        : "received"
      : entry.status === "paid"
      ? "planned"
      : "paid";

    try {
      await CashflowApiClient.updateEntry(entry._id, { status: nextStatus });
      await loadDashboard();
    } catch (err: any) {
      toast({ title: "Update failed", description: err.message, type: "error" });
    }
  };

  const handleDeleteEntry = async () => {
    if (!deleteTarget) return;
    try {
      await CashflowApiClient.deleteEntry(deleteTarget._id);
      toast({ title: "Entry removed", type: "info" });
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  const handleCopyRecurring = async () => {
    try {
      const res = await CashflowApiClient.copyRecurring(monthKey);
      toast({
        title: res.copied > 0 ? `Copied ${res.copied} recurring item(s)` : "Nothing new to copy",
        description:
          res.copied > 0
            ? "Synced recurring salary, SIPs, and expenses from previous month."
            : "Mark entries as recurring in a previous month to carry them forward.",
        type: res.copied > 0 ? "success" : "info",
      });
      if (res.copied > 0) await loadDashboard();
    } catch (err: any) {
      toast({ title: "Copy failed", description: err.message, type: "error" });
    }
  };

  const currency = dashboard?.plan.currency || "INR";
  const summary = dashboard?.summary;
  const entries = dashboard?.entries || [];

  const incomeEntries = entries.filter(
    (e) => e.type === "salary" || e.type === "freelance" || e.type === "extra_income"
  );
  const outflowEntries = entries.filter(
    (e) => e.type === "expense" || e.type === "investment" || e.type === "saving"
  );

  // Gauge percentages
  const baseTotal = Math.max(
    1,
    summary?.totalIncome || 0,
    (summary?.fixedCommitmentsTotal || 0) +
      (summary?.expensesTotal || 0) +
      (summary?.investmentsTotal || 0) +
      (summary?.savingsTotal || 0)
  );
  const fixedPct = Math.round(((summary?.fixedCommitmentsTotal || 0) / baseTotal) * 100);
  const expensePct = Math.round(((summary?.expensesTotal || 0) / baseTotal) * 100);
  const investSavePct = Math.round(
    (((summary?.investmentsTotal || 0) + (summary?.savingsTotal || 0)) / baseTotal) * 100
  );
  const freePct = Math.max(0, 100 - fixedPct - expensePct - investSavePct);

  const healthBadge =
    (summary?.freeCashflow || 0) < 0
      ? { label: "Over-Allocated", cls: "border-destructive/40 bg-destructive/10 text-destructive" }
      : (summary?.commitmentRatioPct || 0) > 55
      ? { label: "Heavy EMI Load", cls: "border-amber-500/40 bg-amber-500/10 text-amber-500" }
      : { label: "Healthy Cashflow", cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-500" };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personal Monthly Cashflow & Money Plan"
        description="Plan your monthly salary, track freelance & extra income, and balance EMIs, SIPs, and free cash."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={handleCopyRecurring}
              title="Copy recurring items from previous month"
            >
              <CopyCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Copy Recurring</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => {
                setEditingEntry(null);
                setDefaultType("expense");
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4 text-amber-500" />
              <span>Add Plan / Expense</span>
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setEditingEntry(null);
                setDefaultType("freelance");
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Add Income</span>
            </Button>
          </div>
        }
      />

      {/* Month Switcher + Salary/Savings Quick Baseline */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 w-9 p-0"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="px-4 h-9 rounded-lg border border-border bg-card flex items-center justify-center text-xs sm:text-sm font-bold text-foreground min-w-[160px]">
            {formatMonthLabel(monthKey)}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 w-9 p-0"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <form
          onSubmit={handleSavePlan}
          className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-border/80 bg-card/60"
        >
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground whitespace-nowrap">
              Base Salary ({currency}):
            </span>
            <Input
              type="number"
              min="0"
              placeholder="e.g. 60000"
              value={salaryTarget}
              onChange={(e) => setSalaryTarget(e.target.value)}
              className="h-8 w-28 text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground whitespace-nowrap">
              Savings Goal:
            </span>
            <Input
              type="number"
              min="0"
              placeholder="e.g. 20000"
              value={savingsTarget}
              onChange={(e) => setSavingsTarget(e.target.value)}
              className="h-8 w-28 text-xs"
            />
          </div>
          <Button type="submit" size="sm" variant="outline" className="h-8 text-xs" disabled={savingPlan}>
            {savingPlan ? "Saving..." : "Set Targets"}
          </Button>
        </form>
      </div>

      {/* Personal Monthly Cashflow Gauge Card */}
      <Card className="p-4 sm:p-5 space-y-4 border-primary/25 bg-gradient-to-br from-primary/5 via-card to-cyan-500/5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Monthly Cashflow Gauge</h2>
              <p className="text-[11px] text-muted-foreground">
                Real-time balance of Salary + Freelance minus auto-synced EMIs, Subscriptions & Planned Spends
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className={`text-[11px] ${healthBadge.cls}`}>
              {healthBadge.label}
            </Badge>
            {(summary?.totalIncome || 0) > 0 && (
              <Badge variant="secondary" className="text-[11px]">
                Savings Rate: {summary?.savingsRatePct || 0}%
              </Badge>
            )}
          </div>
        </div>

        {/* Segmented Cashflow Allocation Bar */}
        <div className="space-y-2">
          <div className="h-4 w-full rounded-full bg-muted overflow-hidden flex">
            {fixedPct > 0 && (
              <div
                className="h-full bg-cyan-500 transition-all"
                style={{ width: `${fixedPct}%` }}
                title={`Fixed EMIs & Subscriptions: ${fixedPct}%`}
              />
            )}
            {expensePct > 0 && (
              <div
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${expensePct}%` }}
                title={`Planned & Paid Expenses: ${expensePct}%`}
              />
            )}
            {investSavePct > 0 && (
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${investSavePct}%` }}
                title={`Investments & Savings: ${investSavePct}%`}
              />
            )}
            {freePct > 0 && (
              <div
                className="h-full bg-primary/40 transition-all"
                style={{ width: `${freePct}%` }}
                title={`Free Unallocated Cash: ${freePct}%`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
              EMIs & Subs ({fixedPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Expenses ({expensePct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              SIP & Savings ({investSavePct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary/50" />
              Free Cash ({freePct}%)
            </span>
          </div>
        </div>

        {/* 4 Summary KPI Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="p-3 rounded-xl bg-background/80 border border-border/70 min-w-0">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Monthly Income
            </p>
            <p className="text-lg sm:text-xl font-bold text-emerald-500 truncate mt-0.5">
              {formatMoney(summary?.totalIncome || 0, currency)}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">
              Salary {formatMoney(summary?.salaryTotal || 0, currency)} • Freelance/Extra{" "}
              {formatMoney((summary?.freelanceTotal || 0) + (summary?.extraIncomeTotal || 0), currency)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-background/80 border border-border/70 min-w-0">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Fixed EMIs & Subs
            </p>
            <p className="text-lg sm:text-xl font-bold text-cyan-500 truncate mt-0.5">
              {formatMoney(summary?.fixedCommitmentsTotal || 0, currency)}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">
              EMIs {formatMoney(summary?.emiTotal || 0, currency)} • Subs{" "}
              {formatMoney(summary?.subscriptionsTotal || 0, currency)} ({summary?.commitmentRatioPct || 0}%)
            </p>
          </div>

          <div className="p-3 rounded-xl bg-background/80 border border-border/70 min-w-0">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Expenses & SIPs
            </p>
            <p className="text-lg sm:text-xl font-bold text-foreground truncate mt-0.5">
              {formatMoney(
                (summary?.expensesTotal || 0) +
                  (summary?.investmentsTotal || 0) +
                  (summary?.savingsTotal || 0),
                currency
              )}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">
              Spend {formatMoney(summary?.expensesTotal || 0, currency)} • Invest/Save{" "}
              {formatMoney((summary?.investmentsTotal || 0) + (summary?.savingsTotal || 0), currency)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-background/80 border border-border/70 min-w-0">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Free Disposable Cash
            </p>
            <p
              className={`text-lg sm:text-xl font-bold truncate mt-0.5 ${
                (summary?.freeCashflow || 0) >= 0 ? "text-primary" : "text-destructive"
              }`}
            >
              {formatMoney(summary?.freeCashflow || 0, currency)}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">
              {dashboard?.plan.savingsTarget
                ? `Goal: ${formatMoney(dashboard.plan.savingsTarget, currency)}`
                : "Available after all bills & plan"}
            </p>
          </div>
        </div>
      </Card>

      {/* Main Content Split: Income & Money Plan Entries vs Synced EMIs & Relief Timeline */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="h-64 lg:col-span-2 animate-pulse bg-muted/40" />
          <Card className="h-64 animate-pulse bg-muted/40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 Columns: Income Streams + Money Plan Items */}
          <div className="lg:col-span-2 space-y-5">
            {/* Income Streams: Salary & Freelance / Extra */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                  <h3 className="text-sm font-bold text-foreground">
                    Salary, Freelance & Extra Income
                  </h3>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs gap-1 text-emerald-500"
                  onClick={() => {
                    setEditingEntry(null);
                    setDefaultType("freelance");
                    setDialogOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Income
                </Button>
              </div>

              {incomeEntries.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-center space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {dashboard?.plan.monthlySalaryTarget
                      ? `Using Base Salary Target (${formatMoney(dashboard.plan.monthlySalaryTarget, currency)}). Add individual salary or freelance payments to track exact receipts.`
                      : "No salary or freelance income logged for this month yet."}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {incomeEntries.map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-3 rounded-xl border border-border/70 bg-muted/20"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-foreground truncate">
                            {item.title}
                          </span>
                          <Badge variant="secondary" className="text-[10px] capitalize">
                            {item.type.replace("_", " ")}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              item.status === "received"
                                ? "bg-emerald-500/15 text-emerald-500"
                                : "bg-amber-500/15 text-amber-500"
                            }`}
                            title="Click to toggle Received / Expected"
                          >
                            {item.status === "received" ? (
                              <CheckCircle2 className="h-2.5 w-2.5" />
                            ) : (
                              <Clock className="h-2.5 w-2.5" />
                            )}
                            {item.status}
                          </button>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {item.dateKey}
                          {item.sourceOrClient ? ` • ${item.sourceOrClient}` : ""}
                          {item.notes ? ` • ${item.notes}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-extrabold text-emerald-500">
                          +{formatMoney(item.amount, item.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEntry(item);
                            setDialogOpen(true);
                          }}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Money Plan Outflows: Expenses, SIPs & Savings */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PiggyBank className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-bold text-foreground">
                    Monthly Expenses, SIPs & Savings Plan
                  </h3>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs gap-1 text-primary"
                  onClick={() => {
                    setEditingEntry(null);
                    setDefaultType("expense");
                    setDialogOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Item
                </Button>
              </div>

              {outflowEntries.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-center">
                  <p className="text-xs text-muted-foreground">
                    Add rent, groceries, SIPs, or savings targets to allocate your monthly cashflow.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {outflowEntries.map((item) => {
                    const isInvestmentOrSave =
                      item.type === "investment" || item.type === "saving";
                    return (
                      <div
                        key={item._id}
                        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-3 rounded-xl border border-border/70 bg-muted/20"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-foreground truncate">
                              {item.title}
                            </span>
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {item.category}
                            </Badge>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(item)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                item.status === "paid"
                                  ? "bg-emerald-500/15 text-emerald-500"
                                  : "bg-muted text-muted-foreground"
                              }`}
                              title="Click to toggle Paid / Planned"
                            >
                              {item.status}
                            </button>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {item.dateKey}
                            {item.sourceOrClient ? ` • ${item.sourceOrClient}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-sm font-extrabold ${
                              isInvestmentOrSave ? "text-emerald-500" : "text-amber-500"
                            }`}
                          >
                            -{formatMoney(item.amount, item.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntry(item);
                              setDialogOpen(true);
                            }}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Right Column: Auto-Synced EMIs/Subscriptions + Payoff Relief Timeline */}
          <div className="space-y-5">
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-cyan-500" />
                  <h3 className="text-sm font-bold text-foreground">
                    Synced EMIs & Subs
                  </h3>
                </div>
                <Link
                  href="/subscriptions"
                  className="text-[11px] font-semibold text-primary hover:underline"
                >
                  Manage →
                </Link>
              </div>

              {(dashboard?.syncedCommitments || []).length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No active EMIs or subscriptions found.
                </p>
              ) : (
                <div className="space-y-2">
                  {dashboard!.syncedCommitments.map((c) => (
                    <div
                      key={c._id}
                      className="p-2.5 rounded-lg border border-border/70 bg-muted/20 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-foreground truncate">
                            {c.name}
                          </span>
                          {c.kind === "emi" && (
                            <Badge
                              variant="outline"
                              className="text-[9px] px-1.5 py-0 border-cyan-500/40 text-cyan-500"
                            >
                              EMI
                            </Badge>
                          )}
                        </div>
                        <p className="text-[10px] text-muted-foreground truncate">
                          Due {c.nextBillingDateKey}
                          {c.kind === "emi" && c.remainingMonths != null
                            ? ` • ${c.remainingMonths} mo left`
                            : ""}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-foreground shrink-0">
                        {formatMoney(c.amount, c.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* EMI Payoff Relief Timeline */}
            {(dashboard?.emiReliefTimeline || []).length > 0 && (
              <Card className="p-4 space-y-3 border-emerald-500/25 bg-emerald-500/5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  <h3 className="text-sm font-bold text-foreground">
                    EMI Freedom Timeline
                  </h3>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Monthly cashflow that unlocks automatically as each EMI finishes:
                </p>
                <div className="space-y-2">
                  {dashboard!.emiReliefTimeline.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-background/80 border border-border/70 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Ends ~{item.payoffMonthLabel} ({item.remainingMonths} mo)
                        </p>
                      </div>
                      <span className="text-xs font-bold text-emerald-500 shrink-0">
                        +{formatMoney(item.monthlyAmount, item.currency)}/mo
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      <CashflowEntryDialog
        open={dialogOpen}
        onOpenChange={(val: boolean) => {
          setDialogOpen(val);
          if (!val) setEditingEntry(null);
        }}
        monthKey={monthKey}
        defaultType={defaultType}
        initialData={editingEntry}
        onSave={handleSaveEntry}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Cashflow Entry"
        description={`Remove "${deleteTarget?.title}" (${formatMoney(deleteTarget?.amount || 0, deleteTarget?.currency)}) from ${formatMonthLabel(monthKey)}?`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDeleteEntry}
      />
    </div>
  );
}

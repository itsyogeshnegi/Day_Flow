"use client";

import React, { useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  BarChart3,
  CheckSquare,
  Clock,
  Flame,
  TrendingUp,
  FileText,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import {
  useAnalyticsSummary,
  useAnalyticsReports,
  useExportAnalyticsCsv,
} from "../hooks/useAnalytics";
import { AnalyticsPeriod, AnalyticsExportType } from "../types/analytics.types";
import { MetricCard } from "./MetricCard";
import { ProductivityScore } from "./ProductivityScore";
import { PeriodComparison } from "./PeriodComparison";
import { AnalyticsFilters } from "./AnalyticsFilters";
import { Skeleton } from "@/components/ui/skeleton";

const ChartSkeleton = () => <Skeleton className="h-80 w-full rounded-2xl" />;

const TaskAnalytics = dynamic(
  () => import("./TaskAnalytics").then((m) => m.TaskAnalytics),
  { ssr: false, loading: ChartSkeleton }
);
const HabitAnalytics = dynamic(
  () => import("./HabitAnalytics").then((m) => m.HabitAnalytics),
  { ssr: false, loading: ChartSkeleton }
);
const FocusAnalytics = dynamic(
  () => import("./FocusAnalytics").then((m) => m.FocusAnalytics),
  { ssr: false, loading: ChartSkeleton }
);
const ProductivityTrends = dynamic(
  () => import("./ProductivityTrends").then((m) => m.ProductivityTrends),
  { ssr: false, loading: ChartSkeleton }
);
const ReportsSection = dynamic(
  () => import("./ReportsSection").then((m) => m.ReportsSection),
  { ssr: false, loading: ChartSkeleton }
);

type TabId = "overview" | "tasks" | "habits" | "focus" | "trends" | "reports";

interface TabItem {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabItem[] = [
  { id: "overview", label: "Executive Overview", icon: Sparkles },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "habits", label: "Habits", icon: Flame },
  { id: "focus", label: "Focus & Deep Work", icon: Clock },
  { id: "trends", label: "Trends", icon: TrendingUp },
  { id: "reports", label: "Reports", icon: FileText },
];

export const AnalyticsDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [period, setPeriod] = useState<AnalyticsPeriod>("last_7_days");
  const [customStart, setCustomStart] = useState<string>("");
  const [customEnd, setCustomEnd] = useState<string>("");

  const filterParams = useMemo(
    () => ({
      period,
      startDate: period === "custom" ? customStart : undefined,
      endDate: period === "custom" ? customEnd : undefined,
    }),
    [period, customStart, customEnd]
  );

  const {
    data: summary,
    isLoading: summaryLoading,
    isRefetching,
    error,
    refetch,
  } = useAnalyticsSummary(filterParams);

  const {
    data: reportData,
    isLoading: reportLoading,
  } = useAnalyticsReports(
    filterParams,
    activeTab === "overview" || activeTab === "reports"
  );

  const exportMutation = useExportAnalyticsCsv();

  const handleCustomDateChange = useCallback((start: string, end: string) => {
    setCustomStart(start);
    setCustomEnd(end);
  }, []);

  const handleExportCsv = useCallback(
    async (type: AnalyticsExportType) => {
      await exportMutation.mutateAsync({
        type,
        params: filterParams,
      });
    },
    [exportMutation, filterParams]
  );

  const currentLabel = summary?.dateRange
    ? `${summary.dateRange.startDateKey} – ${summary.dateRange.endDateKey}`
    : "Current Period";

  const prevLabel = summary?.previousDateRange
    ? `${summary.previousDateRange.startDateKey} – ${summary.previousDateRange.endDateKey}`
    : "Previous Period";

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Productivity Analytics
              </h1>
              <p className="text-xs text-muted-foreground">
                Real-time performance metrics, trend correlation, and actionable reports
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Global Filter Bar */}
      <AnalyticsFilters
        period={period}
        onPeriodChange={setPeriod}
        customStartDate={customStart}
        customEndDate={customEnd}
        onCustomDateChange={handleCustomDateChange}
        onRefresh={() => refetch()}
        onExportCsv={handleExportCsv}
        isRefreshing={isRefetching}
      />

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto pb-px scrollbar-none -mx-1 px-1 max-w-full">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-destructive flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <div className="text-xs">
            <p className="font-semibold">Failed to load analytics</p>
            <p className="mt-0.5 opacity-90">{error.message || "An unexpected error occurred."}</p>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {summaryLoading && !summary && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="lg:col-span-2 h-64 rounded-2xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      )}

      {/* Tab 1: Executive Overview */}
      {activeTab === "overview" && summary && (
        <div className="space-y-6">
          {/* Productivity Score & Period Comparison Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <ProductivityScore scoreData={summary.productivityScore} />
            </div>
            <div className="lg:col-span-2">
              <PeriodComparison
                comparison={summary.comparison}
                currentRangeLabel={currentLabel}
                previousRangeLabel={prevLabel}
              />
            </div>
          </div>

          {/* Core Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Task Completion Rate"
              value={`${summary.tasks.completionRate}%`}
              subtitle={`${summary.tasks.completedCount} of ${
                summary.tasks.completedCount + summary.tasks.remainingCount
              } active tasks`}
              comparison={summary.comparison?.taskCompletionRate}
              icon={CheckSquare}
              iconColor="text-indigo-500"
            />
            <MetricCard
              title="Deep Work Focus"
              value={`${Math.round((summary.focus.totalFocusMinutes / 60) * 10) / 10} hrs`}
              subtitle={`${summary.focus.totalFocusMinutes} productive mins`}
              comparison={summary.comparison?.focusMinutes}
              icon={Clock}
              iconColor="text-cyan-500"
            />
            <MetricCard
              title="Habit Consistency"
              value={`${summary.habits.consistencyPercentage}%`}
              subtitle={`${summary.habits.completedDaysCount} completions across ${summary.habits.activeHabitsCount} habits`}
              comparison={summary.comparison?.habitConsistency}
              icon={Flame}
              iconColor="text-emerald-500"
            />
            <MetricCard
              title="Overdue Tasks"
              value={summary.tasks.overdueCount}
              subtitle={
                summary.tasks.overdueCount > 0
                  ? "Requires attention"
                  : "All deliverables clear"
              }
              comparison={summary.comparison?.overdueTasks}
              icon={AlertCircle}
              iconColor={summary.tasks.overdueCount > 0 ? "text-rose-500" : "text-amber-500"}
            />
          </div>

          {/* Productivity Trends Chart */}
          <ProductivityTrends
            data={summary.trends || []}
            isLoading={summaryLoading}
          />

          {/* Executive Report Card */}
          <ReportsSection
            report={reportData || summary.report || null}
            isLoading={reportLoading}
            onExportCsv={() => handleExportCsv("combined_summary")}
          />
        </div>
      )}

      {/* Tab 2: Tasks Detailed Analytics */}
      {activeTab === "tasks" && summary && (
        <TaskAnalytics tasks={summary.tasks} />
      )}

      {/* Tab 3: Habits Detailed Analytics */}
      {activeTab === "habits" && summary && (
        <HabitAnalytics habits={summary.habits} />
      )}

      {/* Tab 4: Focus Detailed Analytics */}
      {activeTab === "focus" && summary && (
        <FocusAnalytics focus={summary.focus} />
      )}

      {/* Tab 5: Trends Detailed View */}
      {activeTab === "trends" && summary && (
        <div className="space-y-6">
          <ProductivityTrends
            data={summary.trends || []}
            isLoading={summaryLoading}
          />
        </div>
      )}

      {/* Tab 6: Executive Reports View */}
      {activeTab === "reports" && (
        <div className="space-y-6">
          <ReportsSection
            report={reportData || summary?.report || null}
            isLoading={reportLoading}
            onExportCsv={() => handleExportCsv("combined_summary")}
          />
        </div>
      )}
    </div>
  );
};

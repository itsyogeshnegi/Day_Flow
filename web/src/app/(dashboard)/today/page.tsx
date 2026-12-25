"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Check,
  Flame,
  Clock,
  Plus,
  TrendingUp,
  ListTodo,
  CalendarDays,
  ArrowRight,
  Gift,
  Sparkles,
  Star,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { IEvent, IInterview, ISubscription, IWish } from "@/types";
import { formatTime } from "@/lib/utils";
import { useTaskMutations } from "@/features/tasks";
import { useHabitMutations } from "@/features/habits";
import { useUserProfile } from "@/components/layout/user-provider";
import { getTodayDashboardAction } from "@/app/actions/today.actions";
import { checkAndFetchVersioned, readClientSnapshot } from "@/lib/swr-cache";

const TaskDialog = dynamic(
  () => import("@/features/tasks/components/TaskDialog").then((m) => m.TaskDialog),
  { ssr: false }
);
const AiAssistantBar = dynamic(
  () => import("@/features/ai/components/AiAssistantBar").then((m) => m.AiAssistantBar),
  { ssr: false }
);

function getDaysUntil(dateKey: string): number {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return 0;
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

function formatCountdownLabel(dateKey: string, duePrefix = false): string {
  const days = getDaysUntil(dateKey);
  if (days < 0) return duePrefix ? "Overdue" : `${Math.abs(days)}d ago`;
  if (days === 0) return duePrefix ? "Due Today" : "Today";
  if (days === 1) return duePrefix ? "Due Tomorrow" : "Tomorrow";
  return `In ${days} days`;
}

function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatTime24to12(time?: string): string {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return "";
  const [hh, mm] = time.split(":").map(Number);
  const period = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 || 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${period}`;
}

function formatCurrency(amount: number, currency = "INR"): string {
  const symbols: Record<string, string> = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
  };
  const sym = symbols[currency] || `${currency} `;
  const sign = amount < 0 ? "-" : "";
  return `${sign}${sym}${Math.abs(amount).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

const TIMELINE_ACCENT_BARS = [
  "bg-emerald-500",
  "bg-sky-400",
  "bg-amber-500",
  "bg-blue-600",
];

type TaskFilterTab = "all" | "remaining" | "done";

export default function TodayDashboardPage() {
  const router = useRouter();
  const { firstName } = useUserProfile();
  const { completeTask, reopenTask } = useTaskMutations();
  const { logHabit, undoLog, isLogging, isUndoing } = useHabitMutations();

  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [taskFilter, setTaskFilter] = useState<TaskFilterTab>("all");

  // Single batched Server Action for the entire Today dashboard with Redis SWR version check
  const { data: dashboard, isLoading: dashboardLoading } = useQuery({
    queryKey: ["today", "dashboard"],
    initialData: () =>
      readClientSnapshot<Awaited<ReturnType<typeof getTodayDashboardAction>>>(
        "today:dashboard"
      )?.data,
    queryFn: async () =>
      (
        await checkAndFetchVersioned("today", "today:dashboard", () =>
          getTodayDashboardAction()
        )
      ).data,
    staleTime: 2000,
  });

  const tasksData = dashboard?.tasksData;
  const summary = dashboard?.taskSummary;
  const todayHabitsData = dashboard?.todayHabits;
  const upcomingInterviews: IInterview[] = dashboard?.upcomingInterviews || [];
  const events: IEvent[] = dashboard?.events || [];
  const upcomingSubscriptions: ISubscription[] = dashboard?.upcomingSubscriptions || [];
  const upcomingRenewalsTotal = dashboard?.upcomingRenewalsTotal ?? 0;
  const fitnessSummary = dashboard?.fitnessSummary;
  const cashflowSummary = dashboard?.cashflowSummary;
  const recentWishes: IWish[] = dashboard?.recentWishes || [];
  const wishSummary = dashboard?.wishSummary;

  const todayTasks = useMemo(() => {
    const rawTodayTasks = tasksData?.tasks || [];
    return [...rawTodayTasks].sort((a, b) => {
      const aDone = a.status === "completed" || a.status === "cancelled" ? 1 : 0;
      const bDone = b.status === "completed" || b.status === "cancelled" ? 1 : 0;
      return aDone - bDone;
    });
  }, [tasksData]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === "remaining") {
      return todayTasks.filter((t) => t.status !== "completed" && t.status !== "cancelled");
    }
    if (taskFilter === "done") {
      return todayTasks.filter((t) => t.status === "completed");
    }
    return todayTasks;
  }, [todayTasks, taskFilter]);

  const completedToday =
    summary?.todayCompleted ?? todayTasks.filter((t) => t.status === "completed").length;
  const totalToday = summary?.todayTasks ?? todayTasks.length;
  const remainingTodayCount = Math.max(0, totalToday - completedToday);
  const pendingActions =
    summary?.totalActive ??
    todayTasks.filter((t) => t.status !== "completed" && t.status !== "cancelled").length;
  const progressPercent = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

  const habits = todayHabitsData?.habits || [];
  const habitCompleted = todayHabitsData?.totalCompleted ?? 0;
  const habitTotal = todayHabitsData?.totalScheduled ?? 0;
  const habitPercent = todayHabitsData?.progressPercentage ?? 0;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak || 0), 0);

  const nextInterview = upcomingInterviews[0] || null;
  const primaryRenewalCurrency = upcomingSubscriptions[0]?.currency || cashflowSummary?.currency || "INR";

  const toggleTask = async (taskId: string, isCompleted: boolean) => {
    if (isCompleted) {
      await reopenTask(taskId);
    } else {
      await completeTask(taskId);
    }
  };

  // Greeting by hour
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const isLoading = dashboardLoading && !dashboard;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="h-96 lg:col-span-8 rounded-2xl" />
          <Skeleton className="h-96 lg:col-span-4 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Hero Greeting Banner */}
      <section
        aria-label="Daily Overview"
        className="rounded-2xl border border-border hero-ambient p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm"
      >
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-foreground leading-tight">
              {greeting}, {firstName}
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 text-blue-600 dark:text-blue-300 px-3 py-1 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" aria-hidden="true" />
              <span>Daily Flow</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <span className="font-medium text-sky-600 dark:text-sky-400 tabular-nums">
              {todayFormatted}
            </span>
            <span aria-hidden="true">·</span>
            <p className="text-muted-foreground">
              Organize your deliverables, habits, and upcoming interviews
            </p>
          </div>
        </div>

        {/* Quick Task CTA + Circular Progress Ring Widget */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 shrink-0 w-full lg:w-auto">
          <Button
            onClick={() => setCreateTaskOpen(true)}
            className="h-10 rounded-full px-5 gap-2 text-[13px] font-medium shadow-sm w-full sm:w-auto justify-center"
          >
            <Plus className="h-4 w-4" />
            <span>Quick Task</span>
          </Button>

          <div className="flex items-center justify-between sm:justify-start gap-3.5 rounded-xl bg-card/85 backdrop-blur border border-border px-4 py-2.5 w-full sm:w-auto">
            <ProgressRing
              value={progressPercent}
              size={46}
              strokeWidth={4}
              indicatorClassName="text-emerald-500"
              trackClassName="text-muted"
              className="shrink-0"
            >
              <span className="text-[11px] font-bold font-display text-foreground tabular-nums">
                {completedToday}/{totalToday}
              </span>
            </ProgressRing>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground">
                Daily Completion
              </span>
              <span className="text-sm sm:text-base font-bold font-display text-emerald-500 tabular-nums">
                {totalToday > 0 ? `${progressPercent}% Completed` : "Ready to plan"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Gemini AI Command Bar */}
      <AiAssistantBar />

      {/* 3. 4-Column KPI Summary Row */}
      <section
        aria-label="Key Performance Indicators"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch"
      >
        {/* KPI 1: Tasks Completed */}
        <Link
          href="/tasks"
          className="h-full rounded-2xl bg-card border border-border hover:border-primary/40 p-5 flex flex-col justify-between gap-3 transition-colors group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Tasks Completed
            </span>
            <CheckCircle2 className="h-[18px] w-[18px] text-emerald-500 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-bold text-foreground tabular-nums">
              {completedToday} / {totalToday}
            </span>
            <span className="inline-flex items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
              {pendingActions} active
            </span>
          </div>
        </Link>

        {/* KPI 2: Habit Consistency */}
        <Link
          href="/habits"
          className="h-full rounded-2xl bg-card border border-border hover:border-primary/40 p-5 flex flex-col justify-between gap-3 transition-colors group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Habit Consistency
            </span>
            <Flame className="h-[18px] w-[18px] text-amber-500 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-bold text-foreground tabular-nums">
              {habitPercent}%
            </span>
            <span className="inline-flex items-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
              {bestStreak > 0 ? `${bestStreak}-day streak` : `${habitCompleted}/${habitTotal} today`}
            </span>
          </div>
        </Link>

        {/* KPI 3: Next Interview */}
        <Link
          href="/interviews"
          className="h-full rounded-2xl bg-card border border-border hover:border-primary/40 p-5 flex flex-col justify-between gap-3 transition-colors group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Next Interview
            </span>
            {nextInterview ? (
              <span className="inline-flex items-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 text-[11px] font-semibold">
                {formatCountdownLabel(nextInterview.interviewDateKey)}
              </span>
            ) : (
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
            )}
          </div>
          {nextInterview ? (
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-display text-base font-semibold text-foreground truncate">
                {nextInterview.companyName} · {nextInterview.currentRound}
              </span>
              <span className="text-xs text-muted-foreground truncate tabular-nums">
                {nextInterview.position}
                {nextInterview.interviewTime
                  ? ` · ${formatTime24to12(nextInterview.interviewTime)}`
                  : ` · ${formatShortDate(nextInterview.interviewDateKey)}`}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              <span className="font-display text-base font-semibold text-foreground">
                No interviews soon
              </span>
              <span className="text-xs text-muted-foreground">
                Click to schedule a round
              </span>
            </div>
          )}
        </Link>

        {/* KPI 4: Calories & Cashflow */}
        <div className="h-full rounded-2xl bg-card border border-border hover:border-primary/40 p-5 flex flex-col justify-between gap-3 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Calories &amp; Cashflow
            </span>
            <TrendingUp className="h-[18px] w-[18px] text-sky-500 dark:text-sky-400 shrink-0" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/fitness"
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors"
            >
              {(fitnessSummary?.caloriesBurned ?? 0).toLocaleString()} kcal burned
            </Link>
            <Link
              href="/cashflow"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                (cashflowSummary?.freeCashflow ?? 0) >= 0
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25"
                  : "bg-rose-500/15 text-rose-500 hover:bg-rose-500/25"
              }`}
            >
              {(cashflowSummary?.freeCashflow ?? 0) >= 0 ? "+" : ""}
              {formatCurrency(
                cashflowSummary?.freeCashflow ?? 0,
                cashflowSummary?.currency || "INR"
              )}{" "}
              net
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Asymmetric 2-Column Bento Grid (Left ~66% / Right ~34%) */}
      <section
        aria-label="Today Execution Grid"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Column (8 of 12 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          {/* a) Today's Priority Tasks Card */}
          <article className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col gap-4">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <h2 className="font-display text-base font-semibold text-foreground">
                  Today&apos;s Priority Tasks
                </h2>
                <span className="rounded-full bg-secondary border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                  {remainingTodayCount} remaining
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
                {/* Filter Tabs: All / Remaining / Done */}
                <div
                  role="tablist"
                  aria-label="Filter priority tasks"
                  className="inline-flex items-center gap-1 p-1 rounded-full bg-background border border-border"
                >
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "remaining", label: "Remaining" },
                      { key: "done", label: "Done" },
                    ] as const
                  ).map((tab) => {
                    const active = taskFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTaskFilter(tab.key)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                          active
                            ? "bg-secondary text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <Link
                  href="/tasks"
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                >
                  View all
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </header>

            {todayTasks.length === 0 ? (
              <EmptyState
                icon={ListTodo}
                title="No deliverables due today"
                description="You are caught up on all scheduled tasks. Add a deliverable or organize upcoming milestones."
                actionLabel="Add Task for Today"
                onAction={() => setCreateTaskOpen(true)}
              />
            ) : filteredTasks.length === 0 ? (
              <div className="py-8 text-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                No tasks match the &ldquo;{taskFilter}&rdquo; filter.
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {filteredTasks.slice(0, 8).map((task) => {
                  const isCompleted = task.status === "completed";
                  const priorityBadgeClass =
                    task.priority === "urgent" || task.priority === "high"
                      ? "bg-rose-500/15 text-rose-500 dark:text-rose-300"
                      : task.priority === "medium"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      : "bg-primary/15 text-blue-600 dark:text-blue-300";

                  return (
                    <li
                      key={task._id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-3 rounded-xl border transition-colors ${
                        isCompleted
                          ? "bg-background/60 border-border/50"
                          : "bg-secondary/55 border-border hover:border-border/90"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleTask(task._id, isCompleted)}
                          aria-label={isCompleted ? "Mark task incomplete" : "Mark task complete"}
                          aria-pressed={isCompleted}
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            isCompleted
                              ? "bg-emerald-500 border-emerald-500 text-slate-950"
                              : "border-slate-500/60 hover:border-sky-400"
                          }`}
                        >
                          {isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13px] sm:text-sm truncate ${
                              isCompleted
                                ? "line-through text-muted-foreground"
                                : "text-foreground font-medium"
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 sm:pl-0">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${priorityBadgeClass}`}
                        >
                          {task.priority}
                        </span>
                        <span className="rounded-full bg-background border border-border text-muted-foreground px-2.5 py-0.5 text-[11px] font-medium capitalize">
                          {task.category}
                        </span>
                        {task.dueAt && (
                          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {formatTime(task.dueAt)}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>

          {/* b) Daily Habits Checklist Card */}
          <article className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-base font-semibold text-foreground">
                  Daily Habits Checklist
                </h2>
                <span className="text-xs font-medium text-emerald-500 tabular-nums">
                  {habitCompleted} of {habitTotal} completed
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {habitPercent}% daily target
                </span>
                <Link
                  href="/habits"
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                >
                  Manage
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </header>

            {/* Daily Completion Bar */}
            <div
              className="w-full h-2 rounded-full bg-muted overflow-hidden"
              role="progressbar"
              aria-valuenow={habitPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily habits completion"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, habitPercent))}%` }}
              />
            </div>

            {habits.length === 0 ? (
              <EmptyState
                icon={Flame}
                title="No active habits scheduled for today"
                description="Build daily discipline by tracking coding practice, system design reading, or fitness."
                actionLabel="Establish Habit"
                onAction={() => router.push("/habits")}
              />
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {habits.map((h) => {
                  const isCompleted = h.todayStatus === "completed";
                  return (
                    <button
                      key={h._id}
                      type="button"
                      disabled={isLogging || isUndoing}
                      aria-pressed={isCompleted}
                      onClick={() => {
                        if (isCompleted) {
                          undoLog({ id: h._id, dateKey: todayHabitsData?.dateKey || "" });
                        } else {
                          logHabit({
                            id: h._id,
                            input: {
                              dateKey: todayHabitsData?.dateKey || "",
                              status: "completed",
                            },
                          });
                        }
                      }}
                      className={`inline-flex items-center gap-2.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors border max-w-full ${
                        isCompleted
                          ? "bg-emerald-500/15 border-emerald-500/40 text-foreground"
                          : "bg-secondary/75 border-border hover:border-border/90 text-foreground"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                          isCompleted
                            ? "bg-emerald-500 text-slate-950"
                            : "border border-slate-500/60"
                        }`}
                      >
                        {isCompleted && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="truncate">{h.name}</span>
                      <span
                        className={`rounded-full bg-background/70 px-2 py-0.5 font-mono text-[11px] tabular-nums shrink-0 ${
                          isCompleted ? "text-amber-500" : "text-muted-foreground"
                        }`}
                      >
                        {h.currentStreak || 0}d
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </article>
        </div>

        {/* Right Column (4 of 12 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6 min-w-0">
          {/* a) Today's Timeline & Events Card */}
          <article className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-foreground">
                Today&apos;s Timeline &amp; Events
              </h2>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs text-muted-foreground tabular-nums">
                  {events.length} {events.length === 1 ? "block" : "blocks"}
                </span>
                <Link
                  href="/calendar"
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  Calendar
                </Link>
              </div>
            </header>

            {events.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No scheduled events"
                description="Your calendar is open for today."
                className="min-h-[140px] p-4"
              />
            ) : (
              <ul className="flex flex-col gap-2.5">
                {events.slice(0, 5).map((event, idx) => {
                  const accentClass = TIMELINE_ACCENT_BARS[idx % TIMELINE_ACCENT_BARS.length];
                  return (
                    <li
                      key={event._id}
                      className="flex items-stretch gap-3 p-3 rounded-xl bg-secondary/55 border border-border"
                    >
                      <span
                        className={`w-1 rounded-full shrink-0 ${accentClass}`}
                        aria-hidden="true"
                      />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {formatTime(event.startAt)}
                          {event.endAt ? ` – ${formatTime(event.endAt)}` : ""}
                        </span>
                        <span className="text-[13px] font-semibold text-foreground truncate">
                          {event.title}
                        </span>
                        {event.description && (
                          <span className="text-[11px] text-muted-foreground line-clamp-1">
                            {event.description}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>

          {/* b) Upcoming Interviews Card */}
          <article className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-foreground">
                Upcoming Interviews
              </h2>
              <Link
                href="/interviews"
                className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline tabular-nums shrink-0"
              >
                {upcomingInterviews.length} scheduled
              </Link>
            </header>

            {upcomingInterviews.length === 0 ? (
              <div className="py-5 text-center rounded-xl border border-dashed border-border space-y-2">
                <p className="text-xs text-muted-foreground">
                  No upcoming interviews scheduled yet.
                </p>
                <Link
                  href="/interviews"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  Open Interview Tracker <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {upcomingInterviews.slice(0, 3).map((item) => {
                  const daysUntil = getDaysUntil(item.interviewDateKey);
                  const isUrgentCountdown = daysUntil >= 0 && daysUntil <= 1;
                  return (
                    <li
                      key={item._id}
                      className="p-3.5 rounded-xl bg-secondary/55 border border-border flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[13px] font-semibold text-foreground truncate">
                            {item.companyName}
                          </span>
                          <span className="rounded-full bg-primary/15 text-blue-600 dark:text-blue-300 px-2 py-0.5 text-[10px] font-semibold shrink-0">
                            {item.currentRound}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold shrink-0 ${
                            isUrgentCountdown
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                              : "bg-background border border-border text-muted-foreground"
                          }`}
                        >
                          {formatCountdownLabel(item.interviewDateKey)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="truncate">{item.position}</span>
                        <span className="font-mono text-[11px] tabular-nums shrink-0">
                          {formatShortDate(item.interviewDateKey)}
                          {item.interviewTime ? ` · ${formatTime24to12(item.interviewTime)}` : ""}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>

          {/* c) Upcoming Renewals & EMIs Card */}
          <article className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-foreground">
                Upcoming Renewals &amp; EMIs
              </h2>
              <Link
                href="/subscriptions"
                className="font-mono text-xs font-medium text-muted-foreground hover:text-foreground tabular-nums shrink-0"
              >
                {formatCurrency(upcomingRenewalsTotal, primaryRenewalCurrency)}
              </Link>
            </header>

            {upcomingSubscriptions.length === 0 ? (
              <div className="py-5 text-center rounded-xl border border-dashed border-border space-y-2">
                <p className="text-xs text-muted-foreground">
                  No active subscriptions or EMIs tracked yet.
                </p>
                <Link
                  href="/subscriptions"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  Manage Subscriptions &amp; EMIs <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {upcomingSubscriptions.slice(0, 3).map((sub) => {
                  const daysUntil = getDaysUntil(sub.nextBillingDateKey);
                  const isDueSoon = daysUntil <= 2;
                  return (
                    <li
                      key={sub._id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/55 border border-border"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-[13px] font-semibold text-foreground truncate">
                          {sub.name}
                        </span>
                        {isDueSoon ? (
                          <span className="rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 px-2 py-0.5 text-[10px] font-semibold w-fit mt-1">
                            {formatCountdownLabel(sub.nextBillingDateKey, true)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted-foreground mt-0.5">
                            {formatShortDate(sub.nextBillingDateKey)}
                          </span>
                        )}
                      </div>
                      <span className="font-display text-sm font-semibold text-foreground tabular-nums shrink-0">
                        {formatCurrency(sub.amount, sub.currency)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>

          {/* d) Wish List Preview Card (Big & Small Wishes) */}
          <article className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Gift className="h-4 w-4 text-primary shrink-0" />
                <h2 className="font-display text-base font-semibold text-foreground truncate">
                  Wish List
                </h2>
              </div>
              <Link
                href="/wishlist"
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Manage
                <ArrowRight className="h-3 w-3" />
              </Link>
            </header>

            <div className="flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-500 px-2.5 py-0.5 font-semibold tabular-nums">
                <Sparkles className="h-3 w-3" />
                {wishSummary?.activeBigWishes ?? 0} Big
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 text-sky-400 px-2.5 py-0.5 font-semibold tabular-nums">
                <Star className="h-3 w-3" />
                {wishSummary?.activeSmallWishes ?? 0} Small
              </span>
            </div>

            {recentWishes.length === 0 ? (
              <div className="py-5 text-center rounded-xl border border-dashed border-border space-y-2">
                <p className="text-xs text-muted-foreground">
                  No wishes saved yet. Add a Big or Small Wish!
                </p>
                <Link
                  href="/wishlist"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                >
                  Open Wish List <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {recentWishes.slice(0, 3).map((wish) => {
                  let safeUrl = "";
                  if (wish.url) {
                    try {
                      const u = new URL(wish.url);
                      if (u.protocol === "http:" || u.protocol === "https:") safeUrl = wish.url;
                    } catch {
                      safeUrl = "";
                    }
                  }
                  return (
                    <li
                      key={wish._id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/55 border border-border"
                    >
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[13px] font-semibold text-foreground truncate">
                            {wish.title}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase shrink-0 ${
                              wish.type === "big"
                                ? "bg-amber-500/15 text-amber-500"
                                : "bg-sky-500/15 text-sky-400"
                            }`}
                          >
                            {wish.type}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground mt-0.5">
                          Started {formatShortDate(wish.startedDateKey)}
                        </span>
                      </div>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-sky-500 dark:text-sky-400 hover:bg-background/70 shrink-0"
                          aria-label={`Open link for ${wish.title}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        </div>
      </section>

      {/* Quick Add Task Dialog */}
      <TaskDialog open={createTaskOpen} onOpenChange={setCreateTaskOpen} />
    </div>
  );
}

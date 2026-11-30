"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Calendar,
  Plus,
  ArrowRight,
  Sparkles,
  Target,
  Zap,
  ListTodo,
  CalendarDays,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { IHabit, IEvent, IAnalyticsSummary } from "@/types";
import { formatTime } from "@/lib/utils";
import {
  useTasks,
  useTaskSummary,
  useTaskMutations,
} from "@/features/tasks";
import { useTodayHabits, useHabitMutations } from "@/features/habits";
import { useActiveFocusSession, useFocusStats } from "@/features/focus";
import { useRevisionSummary } from "@/features/notes";
import { useUserProfile } from "@/components/layout/user-provider";
import { CalendarApiClient } from "@/features/calendar/services/calendar.api";
import { AnalyticsApi } from "@/features/analytics/services/analytics.api";

const TaskDialog = dynamic(
  () => import("@/features/tasks/components/TaskDialog").then((m) => m.TaskDialog),
  { ssr: false }
);

export default function TodayDashboardPage() {
  const { firstName } = useUserProfile();
  // TanStack Query task state
  const { data: tasksData, isLoading: tasksLoading } = useTasks({ view: "today" });
  const { data: summary, isLoading: summaryLoading } = useTaskSummary();
  const { completeTask, reopenTask } = useTaskMutations();

  // TanStack Query habits state
  const { data: todayHabitsData, isLoading: habitsLoading } = useTodayHabits();
  const { logHabit, undoLog, isLogging, isUndoing } = useHabitMutations();

  // TanStack Query focus state
  const { data: activeFocusData } = useActiveFocusSession();
  const { data: focusStats } = useFocusStats();
  const activeFocusSession = activeFocusData?.session || null;

  // TanStack Query knowledge & revision state
  const { data: revisionSummary, isLoading: revisionLoading } = useRevisionSummary();

  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  // Cached secondary modules via TanStack Query (avoids waterfall & repeated refetches)
  const { data: events = [], isLoading: eventsLoading } = useQuery<IEvent[]>({
    queryKey: ["today", "events"],
    queryFn: () => CalendarApiClient.getEvents(),
    staleTime: 60_000,
  });

  const { data: analytics = null, isLoading: analyticsLoading } = useQuery<any>({
    queryKey: ["today", "analytics-summary"],
    queryFn: () => AnalyticsApi.getSummary(),
    staleTime: 60_000,
  });

  const secondaryLoading = eventsLoading || analyticsLoading;

  const rawTodayTasks = tasksData?.tasks || [];
  const todayTasks = [...rawTodayTasks].sort((a, b) => {
    const aDone = a.status === "completed" || a.status === "cancelled" ? 1 : 0;
    const bDone = b.status === "completed" || b.status === "cancelled" ? 1 : 0;
    return aDone - bDone;
  });
  const completedToday = summary?.todayCompleted ?? todayTasks.filter((t) => t.status === "completed").length;
  const totalToday = summary?.todayTasks ?? todayTasks.length;
  const pendingActions =
    summary?.totalActive ??
    todayTasks.filter((t) => t.status !== "completed" && t.status !== "cancelled").length;
  const progressPercent = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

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
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const isLoading = (tasksLoading || summaryLoading) && todayTasks.length === 0 && !summary;

  if (isLoading && secondaryLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96 lg:col-span-2 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header Section */}
      <div className="rounded-2xl border border-border/80 bg-gradient-to-r from-primary/10 via-background to-secondary/30 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {greeting}, {firstName}
              </span>
              <span className="inline-flex items-center rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <Sparkles className="h-3 w-3 mr-1" /> Peak Focus
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              {todayFormatted} • Focus on high-leverage engineering decisions today.
            </p>
          </div>

          {/* Daily Completion Meter & Quick Add */}
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setCreateTaskOpen(true)}
              size="sm"
              className="gap-1.5 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Quick Task</span>
            </Button>

            <div className="flex items-center gap-4 bg-card/90 backdrop-blur px-5 py-2.5 rounded-xl border border-border/80 shadow-sm">
              <div className="text-right">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Daily Completion
                </span>
                <span className="text-sm font-bold text-foreground">
                  {totalToday > 0 ? `${progressPercent}% Completed` : "Ready to plan"}
                </span>
              </div>
              <ProgressRing value={progressPercent} size={42} strokeWidth={4}>
                <span className="text-[10px] font-bold text-foreground">
                  {completedToday}/{totalToday}
                </span>
              </ProgressRing>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Daily Overview Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Tasks Completed */}
        <Card className="hover:border-primary/40 transition-colors">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Tasks Completed
              </p>
              <p className="text-2xl font-extrabold text-foreground mt-1 tracking-tight">
                {completedToday}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  / {totalToday}
                </span>
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Pending Actions */}
        <Card className="hover:border-primary/40 transition-colors">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Pending Tasks
              </p>
              <p className="text-2xl font-extrabold text-foreground mt-1 tracking-tight">
                {pendingActions}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Habit Streaks */}
        <Card className="hover:border-primary/40 transition-colors">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Daily Habits
              </p>
              <p className="text-2xl font-extrabold text-foreground mt-1 tracking-tight">
                {todayHabitsData?.totalCompleted ?? 0}/{todayHabitsData?.totalScheduled ?? 0}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  completed ({todayHabitsData?.progressPercentage ?? 0}%)
                </span>
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center">
              <Flame className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Overdue Alert or Focus Duration */}
        <Card className="hover:border-primary/40 transition-colors">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                {summary && summary.overdueTasks > 0 ? "Overdue Tasks" : "Focus Duration"}
              </p>
              <p className="text-2xl font-extrabold text-foreground mt-1 tracking-tight">
                {summary && summary.overdueTasks > 0 ? (
                  <span className="text-destructive">{summary.overdueTasks}</span>
                ) : (
                  <>
                    {focusStats?.totalFocusTimeTodayMinutes ?? analytics?.todayStats.focusMinutes ?? 0}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      mins
                    </span>
                  </>
                )}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {focusStats?.completedFocusSessionsToday ?? 0} sessions completed today
              </p>
            </div>
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                summary && summary.overdueTasks > 0
                  ? "bg-destructive/10 text-destructive"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {summary && summary.overdueTasks > 0 ? (
                <AlertCircle className="h-5 w-5" />
              ) : (
                <Target className="h-5 w-5" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Primary Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column (2 / 3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Priorities */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  Today&apos;s Priority Deliverables
                </CardTitle>
                <CardDescription className="text-xs">
                  High-leverage tasks requiring focus today
                </CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCreateTaskOpen(true)}
                  className="h-8 text-xs text-primary gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
                <Link
                  href="/tasks"
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  View all tasks
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {todayTasks.length === 0 ? (
                <EmptyState
                  icon={ListTodo}
                  title="No deliverables due today"
                  description="You are caught up on all scheduled tasks. Add a deliverable or organize upcoming milestones."
                  actionLabel="Add Task for Today"
                  onAction={() => setCreateTaskOpen(true)}
                />
              ) : (
                <div className="space-y-2">
                  {todayTasks.slice(0, 8).map((task) => {
                    const isCompleted = task.status === "completed";
                    return (
                      <div
                        key={task._id}
                        className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                          isCompleted
                            ? "bg-muted/30 border-transparent opacity-60"
                            : "bg-card border-border hover:border-primary/40 hover:shadow-sm"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleTask(task._id, isCompleted)}
                          className="mt-0.5 text-muted-foreground hover:text-primary transition-colors shrink-0"
                          aria-label={isCompleted ? "Reopen task" : "Complete task"}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500 fill-emerald-500/15" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-xs font-semibold leading-snug truncate ${
                              isCompleted
                                ? "line-through text-muted-foreground"
                                : "text-foreground"
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {task.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Badge
                              variant={
                                task.priority === "urgent"
                                  ? "urgent"
                                  : task.priority === "high"
                                  ? "warning"
                                  : "secondary"
                              }
                              className="text-[9px] py-0 uppercase"
                            >
                              {task.priority}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground capitalize font-medium">
                              {task.category}
                            </span>
                            {task.dueAt && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-1 ml-auto font-mono">
                                <Clock className="h-3 w-3" />
                                {formatTime(task.dueAt)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Habit Overview */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  Today&apos;s Habit Disciplines
                </CardTitle>
                <CardDescription className="text-xs">
                  Daily habits: {todayHabitsData?.totalScheduled ?? 0} • Completed: {todayHabitsData?.totalCompleted ?? 0} • Pending: {todayHabitsData?.totalPending ?? 0} • Progress: {todayHabitsData?.progressPercentage ?? 0}%
                </CardDescription>
              </div>
              <Link
                href="/habits"
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                Manage habits
                <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {(todayHabitsData?.habits || []).length === 0 ? (
                <EmptyState
                  icon={Flame}
                  title="No active habits scheduled for today"
                  description="Build daily discipline by tracking coding practice, system design reading, or fitness."
                  actionLabel="Establish Habit"
                  onAction={() => window.location.href = "/habits"}
                />
              ) : (
                <div className="space-y-2.5">
                  {(todayHabitsData?.habits || []).map((h) => {
                    const isCompleted = h.todayStatus === "completed";
                    const isSkipped = h.todayStatus === "skipped";

                    return (
                      <div
                        key={h._id}
                        className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                          isCompleted
                            ? "bg-emerald-500/5 border-emerald-500/30"
                            : isSkipped
                            ? "bg-amber-500/5 border-amber-500/30"
                            : "border-border/80 bg-card hover:border-primary/40"
                        }`}
                        style={{ borderLeft: `3.5px solid ${h.color || "#3b82f6"}` }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isCompleted) {
                                undoLog({ id: h._id, dateKey: todayHabitsData?.dateKey || "" });
                              } else {
                                logHabit({ id: h._id, input: { dateKey: todayHabitsData?.dateKey || "", status: "completed" } });
                              }
                            }}
                            disabled={isLogging || isUndoing}
                            className="text-muted-foreground hover:text-emerald-500 transition-colors shrink-0"
                            title={isCompleted ? "Click to undo" : "Click to complete"}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-500 fill-emerald-500/15" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <p
                              className={`text-xs font-bold leading-snug truncate ${
                                isCompleted ? "line-through text-muted-foreground" : "text-foreground"
                              }`}
                            >
                              {h.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {h.description || h.category}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1 text-xs font-bold text-orange-500 bg-orange-500/10 px-2 py-0.5 rounded-full">
                            <Flame className="h-3.5 w-3.5 fill-current" />
                            <span>{h.currentStreak || 0}d</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Column (1 / 3) */}
        <div className="space-y-6">
          {/* Live Focus Widget */}
          <Card className="border-primary/30 bg-gradient-to-b from-primary/[0.05] to-card shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" />
                  {activeFocusSession ? "Active Session" : "Pomodoro Focus"}
                </span>
                <Badge
                  variant={activeFocusSession ? "default" : "outline"}
                  className="text-[10px] capitalize"
                >
                  {activeFocusSession
                    ? activeFocusSession.status
                    : `${focusStats?.completedFocusSessionsToday || 0} Done`}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-4 space-y-4">
              <div className="relative w-36 h-36 rounded-full border-4 border-primary/20 flex flex-col items-center justify-center bg-card shadow-inner">
                <span className="text-3xl font-extrabold tracking-tight text-foreground font-mono">
                  {activeFocusSession
                    ? `${Math.floor(activeFocusSession.remainingSeconds / 60)}:${String(
                        activeFocusSession.remainingSeconds % 60
                      ).padStart(2, "0")}`
                    : `${focusStats?.totalFocusTimeTodayMinutes || 0}m`}
                </span>
                <span className="text-[10px] text-muted-foreground mt-1 capitalize">
                  {activeFocusSession ? activeFocusSession.mode.replace("_", " ") : "Logged Today"}
                </span>
              </div>

              {activeFocusSession?.taskTitle ? (
                <div className="text-xs text-center text-foreground font-medium px-4 truncate max-w-full">
                  🎯 {activeFocusSession.taskTitle}
                </div>
              ) : (
                <p className="text-xs text-center text-muted-foreground leading-relaxed px-4">
                  {focusStats && focusStats.completedFocusSessionsToday > 0
                    ? `${focusStats.completedFocusSessionsToday} completed sessions today. Keep your momentum going!`
                    : "Zero sessions logged today. Start a 25-minute focus sprint to build deep focus."}
                </p>
              )}

              <Link href="/focus" className="w-full">
                <Button className="w-full gap-2 text-xs h-9 shadow-sm">
                  <Zap className="h-3.5 w-3.5" />
                  {activeFocusSession ? "Open Active Session" : "Start Focus Session"}
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Upcoming Schedule */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  Today&apos;s Schedule
                </CardTitle>
                <CardDescription className="text-xs">
                  Reviews & syncs
                </CardDescription>
              </div>
              <Link href="/calendar" className="text-xs text-primary hover:underline">
                Calendar
              </Link>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No scheduled events"
                  description="Your calendar is open for deep, uninterrupted engineering."
                  className="min-h-[160px] p-4"
                />
              ) : (
                <div className="space-y-2.5">
                  {events.map((event) => (
                    <div
                      key={event._id}
                      className="p-3 rounded-lg border border-border/80 bg-muted/30 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground truncate">
                          {event.title}
                        </span>
                        <span className="text-[10px] text-primary font-mono font-medium">
                          {formatTime(event.startAt)}
                        </span>
                      </div>
                      {event.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          {event.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Knowledge & Revision Widget */}
          <Card className="border border-border/80 shadow-sm">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  Knowledge & Revision
                </CardTitle>
                <CardDescription className="text-xs">
                  Spaced repetition & technical notes
                </CardDescription>
              </div>
              <Link href="/notes" className="text-xs text-primary hover:underline">
                View All
              </Link>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-muted/40 border border-border/60">
                  <span className="text-lg font-bold font-mono text-foreground block">
                    {revisionLoading ? "..." : revisionSummary?.totalNotes || 0}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase">Notes</span>
                </div>
                <div className="p-2 rounded-lg bg-muted/40 border border-border/60">
                  <span className="text-lg font-bold font-mono text-indigo-500 block">
                    {revisionLoading ? "..." : revisionSummary?.totalQuestions || 0}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase">Questions</span>
                </div>
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                  <span className="text-lg font-bold font-mono text-rose-500 block">
                    {revisionLoading ? "..." : revisionSummary?.dueForRevision ?? revisionSummary?.dueForReviewCount ?? 0}
                  </span>
                  <span className="text-[10px] text-rose-500 uppercase font-semibold">Due Rev</span>
                </div>
              </div>

              <Link href="/notes" className="w-full block">
                <Button variant="outline" className="w-full gap-2 text-xs h-8">
                  <BookOpen className="h-3.5 w-3.5" />
                  Open Revision Center
                  <ArrowRight className="h-3.5 w-3.5 ml-auto" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Add Task Dialog */}
      <TaskDialog
        open={createTaskOpen}
        onOpenChange={setCreateTaskOpen}
      />
    </div>
  );
}

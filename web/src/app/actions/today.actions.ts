"use server";

import { TaskService } from "@/server/services/task.service";
import { HabitService } from "@/server/services/habit.service";
import { FocusSessionService } from "@/server/services/focus-session.service";
import { FocusStatsService } from "@/server/services/focus-stats.service";
import { RevisionService } from "@/server/services/revision.service";
import { EventRepository } from "@/server/repositories/event.repository";
import { AnalyticsService } from "@/server/services/analytics.service";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getTodayDashboardAction(timezone = "Asia/Kolkata") {
  const user = await requireAuthUser();

  const [
    tasksResult,
    taskSummary,
    todayHabits,
    activeSession,
    cycleInfo,
    focusStats,
    revisionSummary,
    events,
    analyticsSummary,
  ] = await Promise.all([
    TaskService.listTasks(user.userId, { view: "today", timezone, page: 1, limit: 20 }),
    TaskService.getTaskSummary(user.userId, timezone),
    HabitService.getTodayHabits(user.userId, timezone),
    FocusSessionService.getActiveSession(user.userId),
    FocusSessionService.getCycleInfo(user.userId),
    FocusStatsService.getFocusStats(user.userId),
    RevisionService.getSummary(user.userId),
    EventRepository.findEvents(user.userId),
    AnalyticsService.getAnalyticsSummary(user.userId, {
      period: "last_7_days",
      timezone: user.timezone || timezone,
      compare: false,
    }),
  ]);

  return serialize({
    tasksData: { tasks: tasksResult.tasks, pagination: tasksResult.pagination },
    taskSummary,
    todayHabits,
    activeFocus: { session: activeSession, cycleInfo },
    focusStats,
    revisionSummary,
    events,
    analyticsSummary,
  });
}

"use server";

import { TaskService } from "@/server/services/task.service";
import { HabitService } from "@/server/services/habit.service";
import { InterviewRepository } from "@/server/repositories/interview.repository";
import { EventRepository } from "@/server/repositories/event.repository";
import { AnalyticsService } from "@/server/services/analytics.service";
import { requireAuthUser, serialize } from "./_action-utils";
import { stableCacheKey, withVersionedCache } from "@/server/cache/redis";

export async function getTodayDashboardAction(timezone = "Asia/Kolkata") {
  const user = await requireAuthUser();
  const key = stableCacheKey("today:dashboard", { timezone });

  return withVersionedCache(
    user.userId,
    "today",
    key,
    async () => {
      const [
        tasksResult,
        taskSummary,
        todayHabits,
        upcomingInterviews,
        interviewSummary,
        events,
        analyticsSummary,
      ] = await Promise.all([
        TaskService.listTasks(user.userId, { view: "today", timezone, page: 1, limit: 20 }),
        TaskService.getTaskSummary(user.userId, timezone),
        HabitService.getTodayHabits(user.userId, timezone),
        InterviewRepository.findInterviews(user.userId, { status: "upcoming" }),
        InterviewRepository.getSummary(user.userId),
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
        upcomingInterviews: upcomingInterviews.slice(0, 5),
        interviewSummary,
        events,
        analyticsSummary,
      });
    },
    180
  );
}

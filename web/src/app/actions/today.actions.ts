"use server";

import { TaskService } from "@/server/services/task.service";
import { HabitService } from "@/server/services/habit.service";
import { InterviewRepository } from "@/server/repositories/interview.repository";
import { EventRepository } from "@/server/repositories/event.repository";
import { SubscriptionRepository } from "@/server/repositories/subscription.repository";
import { FitnessRepository } from "@/server/repositories/fitness.repository";
import { CashflowRepository } from "@/server/repositories/cashflow.repository";
import { WishRepository } from "@/server/repositories/wish.repository";
import { AnalyticsService } from "@/server/services/analytics.service";
import { requireAuthUser, serialize } from "./_action-utils";
import { stableCacheKey, withVersionedCache } from "@/server/cache/redis";
import { withActionObservability } from "@/server/utils/logger";

function getDateKeysInTimezone(timezone: string): { dateKey: string; monthKey: string } {
  try {
    const formatted = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return { dateKey: formatted, monthKey: formatted.slice(0, 7) };
    }
  } catch {
    // fallback below
  }
  const iso = new Date().toISOString().split("T")[0];
  return { dateKey: iso, monthKey: iso.slice(0, 7) };
}

export async function getTodayDashboardAction(timezone = "Asia/Kolkata") {
  const user = await requireAuthUser();
  const effectiveTz = user.timezone || timezone;
  const { dateKey, monthKey } = getDateKeysInTimezone(effectiveTz);
  const key = stableCacheKey("today:dashboard", { timezone: effectiveTz, dateKey });

  return withActionObservability(
    "getTodayDashboardAction",
    () =>
      withVersionedCache(
        user.userId,
        "today",
        key,
        async () => {
          const todayStartIso = `${dateKey}T00:00:00.000Z`;
          const todayEndIso = `${dateKey}T23:59:59.999Z`;
          const [
            tasksResult,
            taskSummary,
            todayHabits,
            upcomingInterviews,
            interviewSummary,
            events,
            analyticsSummary,
            activeSubscriptions,
            fitnessDashboard,
            cashflowDashboard,
            activeWishes,
            wishSummary,
          ] = await Promise.all([
            TaskService.listTasks(user.userId, { view: "today", timezone: effectiveTz, page: 1, limit: 20 }),
            TaskService.getTaskSummary(user.userId, effectiveTz),
            HabitService.getTodayHabits(user.userId, effectiveTz),
            InterviewRepository.findInterviews(user.userId, { status: "upcoming" }),
            InterviewRepository.getSummary(user.userId),
            EventRepository.findEvents(user.userId, todayStartIso, todayEndIso),
            AnalyticsService.getAnalyticsSummary(user.userId, {
              period: "last_7_days",
              timezone: effectiveTz,
              compare: false,
            }),
            SubscriptionRepository.findSubscriptions(user.userId, { status: "active" }),
            FitnessRepository.getDashboardForDate(user.userId, dateKey),
            CashflowRepository.getDashboard(user.userId, monthKey),
            WishRepository.findWishes(user.userId, { type: "all" }),
            WishRepository.getSummary(user.userId),
          ]);

          const sortedRenewals = [...activeSubscriptions]
            .sort((a, b) => a.nextBillingDateKey.localeCompare(b.nextBillingDateKey))
            .slice(0, 4);

          const renewalsTotal = sortedRenewals
            .slice(0, 3)
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

          return serialize({
            tasksData: { tasks: tasksResult.tasks, pagination: tasksResult.pagination },
            taskSummary,
            todayHabits,
            upcomingInterviews: upcomingInterviews.slice(0, 5),
            interviewSummary,
            events,
            analyticsSummary,
            upcomingSubscriptions: sortedRenewals,
            upcomingRenewalsTotal: Math.round(renewalsTotal * 100) / 100,
            fitnessSummary: fitnessDashboard.summary,
            cashflowSummary: {
              freeCashflow: cashflowDashboard.summary.freeCashflow,
              totalIncome: cashflowDashboard.summary.totalIncome,
              currency: cashflowDashboard.plan.currency || "INR",
            },
            recentWishes: activeWishes.filter((w) => w.status !== "achieved").slice(0, 4),
            wishSummary,
          });
        },
        180
      ),
    { userId: user.userId }
  );
}

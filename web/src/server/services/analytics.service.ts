import { AnalyticsRepository } from "../repositories/analytics.repository";
import { resolveDateRange } from "../utils/date-range.util";
import { ProductivityScoreService } from "./productivity-score.service";
import { PeriodComparisonService } from "./period-comparison.service";
import { ReportsService } from "./reports.service";
import { ExportService } from "./export.service";
import {
  AnalyticsQueryInput,
  AnalyticsExportInput,
} from "../validators/analytics.validator";
import {
  IAnalyticsSummaryResponse,
  ITaskAnalytics,
  IHabitAnalytics,
  IFocusAnalytics,
  IProductivityTrendItem,
  IPeriodComparison,
  IAnalyticsReport,
} from "@/features/analytics/types/analytics.types";

export class AnalyticsService {
  /**
   * Main summary endpoint powering the executive analytics dashboard.
   */
  static async getAnalyticsSummary(
    userId: string,
    query: AnalyticsQueryInput
  ): Promise<IAnalyticsSummaryResponse> {
    const range = resolveDateRange(
      query.period,
      query.from,
      query.to,
      query.timezone
    );

    // Parallel fetch: user goal + current period analytics
    const [dailyFocusGoal, tasks, habits, focus] = await Promise.all([
      AnalyticsRepository.getUserFocusGoalMinutes(userId),
      AnalyticsRepository.getTaskAnalytics(
        userId,
        range.startDateUtc,
        range.endDateUtc,
        range.dateKeys,
        range.todayKey
      ),
      AnalyticsRepository.getHabitAnalytics(
        userId,
        range.dateKeys,
        range.todayKey
      ),
      AnalyticsRepository.getFocusAnalytics(
        userId,
        range.startDateUtc,
        range.endDateUtc,
        range.dateKeys
      ),
    ]);

    // Current period productivity score
    const productivityScore = ProductivityScoreService.calculateScore({
      taskCompletionRate: tasks.completionRate,
      hasTaskData: tasks.createdCount > 0 || tasks.completedCount > 0 || tasks.remainingCount > 0,
      habitConsistency: habits.consistencyPercentage,
      hasHabitData: habits.scheduledDaysCount > 0,
      totalFocusMinutes: focus.totalFocusMinutes,
      daysCount: range.daysCount,
      dailyFocusGoalMinutes: dailyFocusGoal,
    });

    // Previous period analytics for contextual comparison
    let comparison: IPeriodComparison;

    if (query.compare) {
      const [prevTasks, prevHabits, prevFocus] = await Promise.all([
        AnalyticsRepository.getTaskAnalytics(
          userId,
          range.previous.startDateUtc,
          range.previous.endDateUtc,
          range.previous.dateKeys,
          range.todayKey
        ),
        AnalyticsRepository.getHabitAnalytics(
          userId,
          range.previous.dateKeys,
          range.todayKey
        ),
        AnalyticsRepository.getFocusAnalytics(
          userId,
          range.previous.startDateUtc,
          range.previous.endDateUtc,
          range.previous.dateKeys
        ),
      ]);

      const prevScore = ProductivityScoreService.calculateScore({
        taskCompletionRate: prevTasks.completionRate,
        hasTaskData:
          prevTasks.createdCount > 0 || prevTasks.completedCount > 0 || prevTasks.remainingCount > 0,
        habitConsistency: prevHabits.consistencyPercentage,
        hasHabitData: prevHabits.scheduledDaysCount > 0,
        totalFocusMinutes: prevFocus.totalFocusMinutes,
        daysCount: range.previous.daysCount,
        dailyFocusGoalMinutes: dailyFocusGoal,
      });

      comparison = PeriodComparisonService.comparePeriods(
        {
          tasksCompleted: tasks.completedCount,
          taskCompletionRate: tasks.completionRate,
          focusMinutes: focus.totalFocusMinutes,
          completedFocusSessions: focus.completedSessionsCount,
          habitConsistency: habits.consistencyPercentage,
          overdueTasks: tasks.overdueCount,
          productivityScore: productivityScore.score,
        },
        {
          tasksCompleted: prevTasks.completedCount,
          taskCompletionRate: prevTasks.completionRate,
          focusMinutes: prevFocus.totalFocusMinutes,
          completedFocusSessions: prevFocus.completedSessionsCount,
          habitConsistency: prevHabits.consistencyPercentage,
          overdueTasks: prevTasks.overdueCount,
          productivityScore: prevScore.score,
        }
      );
    } else {
      // Empty comparison fallback
      comparison = PeriodComparisonService.comparePeriods(
        {
          tasksCompleted: tasks.completedCount,
          taskCompletionRate: tasks.completionRate,
          focusMinutes: focus.totalFocusMinutes,
          completedFocusSessions: focus.completedSessionsCount,
          habitConsistency: habits.consistencyPercentage,
          overdueTasks: tasks.overdueCount,
          productivityScore: productivityScore.score,
        },
        {
          tasksCompleted: tasks.completedCount,
          taskCompletionRate: tasks.completionRate,
          focusMinutes: focus.totalFocusMinutes,
          completedFocusSessions: focus.completedSessionsCount,
          habitConsistency: habits.consistencyPercentage,
          overdueTasks: tasks.overdueCount,
          productivityScore: productivityScore.score,
        }
      );
    }

    // Daily Combined Trends (O(1) lookup via Maps instead of nested O(N^2) .find)
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const taskDayMap = new Map(tasks.dailyCompletions.map((c) => [c.dateKey, c]));
    const focusDayMap = new Map(focus.dailyTrends.map((f) => [f.dateKey, f]));
    const habitDayMap = new Map(habits.heatmapData.map((h) => [h.dateKey, h]));

    const trends: IProductivityTrendItem[] = range.dateKeys.map((k) => {
      const [y, m, d] = k.split("-").map(Number);
      const dayOfWeek = dayNames[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];

      const taskDay = taskDayMap.get(k);
      const focusDay = focusDayMap.get(k);
      const habitDay = habitDayMap.get(k);

      return {
        dateKey: k,
        dayOfWeek,
        tasksCompleted: taskDay?.completed || 0,
        focusMinutes: focusDay?.focusMinutes || 0,
        habitConsistency: habitDay?.completionRate || 0,
      };
    });

    return {
      period: range.period,
      dateRange: {
        startDateKey: range.startDateKey,
        endDateKey: range.endDateKey,
        daysCount: range.daysCount,
        timezone: range.timezone,
      },
      previousDateRange: {
        startDateKey: range.previous.startDateKey,
        endDateKey: range.previous.endDateKey,
      },
      productivityScore,
      comparison,
      tasks,
      habits,
      focus,
      trends,
      // Backwards-compatible fields for legacy widgets
      todayStats: {
        tasksCompleted: tasks.completedCount,
        tasksPending: tasks.remainingCount,
        tasksTotal: tasks.completedCount + tasks.remainingCount,
        habitsCompleted: habits.completedDaysCount,
        habitsTotal: habits.activeHabitsCount,
        focusMinutes: focus.totalFocusMinutes,
        completionRate: tasks.completionRate,
      },
    };
  }

  static async getTaskAnalytics(
    userId: string,
    query: AnalyticsQueryInput
  ): Promise<ITaskAnalytics> {
    const range = resolveDateRange(query.period, query.from, query.to, query.timezone);
    return AnalyticsRepository.getTaskAnalytics(
      userId,
      range.startDateUtc,
      range.endDateUtc,
      range.dateKeys,
      range.todayKey
    );
  }

  static async getHabitAnalytics(
    userId: string,
    query: AnalyticsQueryInput
  ): Promise<IHabitAnalytics> {
    const range = resolveDateRange(query.period, query.from, query.to, query.timezone);
    return AnalyticsRepository.getHabitAnalytics(userId, range.dateKeys, range.todayKey);
  }

  static async getFocusAnalytics(
    userId: string,
    query: AnalyticsQueryInput
  ): Promise<IFocusAnalytics> {
    const range = resolveDateRange(query.period, query.from, query.to, query.timezone);
    return AnalyticsRepository.getFocusAnalytics(
      userId,
      range.startDateUtc,
      range.endDateUtc,
      range.dateKeys
    );
  }

  static async getProductivityTrends(
    userId: string,
    query: AnalyticsQueryInput
  ): Promise<IProductivityTrendItem[]> {
    const summary = await this.getAnalyticsSummary(userId, query);
    return summary.trends;
  }

  static async getPeriodComparison(
    userId: string,
    query: AnalyticsQueryInput
  ): Promise<IPeriodComparison> {
    const summary = await this.getAnalyticsSummary(userId, { ...query, compare: true });
    return summary.comparison;
  }

  static async getReports(
    userId: string,
    query: AnalyticsQueryInput
  ): Promise<IAnalyticsReport> {
    const summary = await this.getAnalyticsSummary(userId, { ...query, compare: true });
    return ReportsService.generateReport({
      period: summary.period,
      startDateKey: summary.dateRange.startDateKey,
      endDateKey: summary.dateRange.endDateKey,
      daysCount: summary.dateRange.daysCount,
      timezone: summary.dateRange.timezone,
      tasks: summary.tasks,
      habits: summary.habits,
      focus: summary.focus,
      score: summary.productivityScore,
      comparison: summary.comparison,
    });
  }

  static async exportAnalytics(
    userId: string,
    query: AnalyticsExportInput
  ): Promise<string> {
    const summary = await this.getAnalyticsSummary(userId, query);
    return ExportService.generateCsv({
      type: query.type,
      period: summary.period,
      startDateKey: summary.dateRange.startDateKey,
      endDateKey: summary.dateRange.endDateKey,
      timezone: summary.dateRange.timezone,
      tasks: summary.tasks,
      habits: summary.habits,
      focus: summary.focus,
      trends: summary.trends,
      score: summary.productivityScore,
    });
  }

  /**
   * Backwards-compatible method for any legacy callers.
   */
  static async getSummary(userId: string): Promise<any> {
    return this.getAnalyticsSummary(userId, {
      period: "last_7_days",
      timezone: "Asia/Kolkata",
      compare: true,
    });
  }
}

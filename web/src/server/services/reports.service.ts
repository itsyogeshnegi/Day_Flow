import {
  IAnalyticsReport,
  ITaskAnalytics,
  IHabitAnalytics,
  IFocusAnalytics,
  IProductivityScore,
  IPeriodComparison,
  AnalyticsPeriod,
} from "@/features/analytics/types/analytics.types";

interface GenerateReportParams {
  period: AnalyticsPeriod;
  startDateKey: string;
  endDateKey: string;
  daysCount: number;
  timezone: string;
  tasks: ITaskAnalytics;
  habits: IHabitAnalytics;
  focus: IFocusAnalytics;
  score: IProductivityScore;
  comparison: IPeriodComparison;
}

export class ReportsService {
  /**
   * Generates a formal, data-grounded productivity report with clear observations.
   */
  static generateReport({
    period,
    startDateKey,
    endDateKey,
    daysCount,
    timezone,
    tasks,
    habits,
    focus,
    score,
    comparison,
  }: GenerateReportParams): IAnalyticsReport {
    const periodTitles: Record<AnalyticsPeriod, string> = {
      today: "Daily Executive Productivity Report",
      last_7_days: "Weekly Productivity & Execution Report (7 Days)",
      last_30_days: "Monthly Performance & Discipline Review (30 Days)",
      this_week: "Current Week Productivity Summary",
      last_week: "Prior Week Retrospective Report",
      this_month: "Month-to-Date Engineering Productivity Report",
      last_month: "Monthly Retrospective & Velocity Review",
      custom: `Custom Interval Productivity Report (${startDateKey} to ${endDateKey})`,
    };

    const observations: string[] = [];

    // 1. Task Observations
    if (tasks.createdCount === 0 && tasks.completedCount === 0) {
      observations.push("No task creation or completion activity was logged during this reporting window.");
    } else {
      observations.push(
        `Completed ${tasks.completedCount} deliverables out of ${
          tasks.completedCount + tasks.remainingCount
        } active tasks (${tasks.completionRate}% completion rate).`
      );
      if (tasks.overdueCount > 0) {
        observations.push(
          `Attention required: ${tasks.overdueCount} task(s) currently exceed their target deadlines.`
        );
      } else {
        observations.push("Clean backlog: Zero overdue deliverables detected.");
      }
    }

    // 2. Habit Observations
    if (habits.scheduledDaysCount > 0) {
      observations.push(
        `Habit consistency achieved ${habits.consistencyPercentage}% across ${habits.activeHabitsCount} active routines (${habits.completedDaysCount}/${habits.scheduledDaysCount} scheduled check-ins).`
      );
      if (habits.bestStreakOverall > 0) {
        observations.push(`Peak discipline streak: ${habits.bestStreakOverall} consecutive days.`);
      }
    } else {
      observations.push("No scheduled habit routines were due during this interval.");
    }

    // 3. Focus Observations
    if (focus.totalFocusMinutes > 0) {
      const hours = (focus.totalFocusMinutes / 60).toFixed(1);
      observations.push(
        `Logged ${focus.totalFocusMinutes} minutes (${hours} hours) of deep work across ${focus.completedSessionsCount} completed sessions (avg ${focus.averageDurationMinutes}m per session).`
      );
      if (focus.interruptedCount > 0) {
        observations.push(
          `${focus.interruptedCount} session(s) experienced early interruption.`
        );
      }
    } else {
      observations.push("Zero Pomodoro focus sessions logged in this timeframe.");
    }

    // 4. Period Comparison Observations
    if (comparison.focusMinutes.isMeaningful) {
      const diffSign = comparison.focusMinutes.absoluteDiff >= 0 ? "+" : "";
      observations.push(
        `Focus time shifted by ${diffSign}${comparison.focusMinutes.percentageDiff}% (${diffSign}${comparison.focusMinutes.absoluteDiff} mins) compared to the previous equivalent period.`
      );
    }

    return {
      reportTitle: periodTitles[period] || "Productivity Analytics Report",
      period,
      dateRange: {
        startDateKey,
        endDateKey,
        daysCount,
        timezone,
      },
      generatedAt: new Date().toISOString(),
      productivityScore: score,
      comparison,
      taskSummary: {
        createdCount: tasks.createdCount,
        completedCount: tasks.completedCount,
        remainingCount: tasks.remainingCount,
        overdueCount: tasks.overdueCount,
        completionRate: tasks.completionRate,
      },
      habitSummary: {
        activeHabits: habits.activeHabitsCount,
        scheduledDays: habits.scheduledDaysCount,
        completedDays: habits.completedDaysCount,
        skippedDays: habits.skippedDaysCount,
        consistencyPercentage: habits.consistencyPercentage,
      },
      focusSummary: {
        totalFocusMinutes: focus.totalFocusMinutes,
        completedSessions: focus.completedSessionsCount,
        interruptedSessions: focus.interruptedCount,
        averageSessionDurationMinutes: focus.averageDurationMinutes,
      },
      observations,
    };
  }
}

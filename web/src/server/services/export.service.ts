import {
  ITaskAnalytics,
  IHabitAnalytics,
  IFocusAnalytics,
  IProductivityTrendItem,
  IProductivityScore,
  AnalyticsPeriod,
} from "@/features/analytics/types/analytics.types";

interface ExportParams {
  type: "tasks" | "habits" | "focus" | "daily_activity" | "combined_summary";
  period: AnalyticsPeriod;
  startDateKey: string;
  endDateKey: string;
  timezone: string;
  tasks: ITaskAnalytics;
  habits: IHabitAnalytics;
  focus: IFocusAnalytics;
  trends: IProductivityTrendItem[];
  score: IProductivityScore;
}

export class ExportService {
  /**
   * Escapes a single CSV value, neutralizing formula injection attacks.
   */
  static escapeCsvValue(val: any): string {
    if (val === null || val === undefined) return '""';
    let str = String(val);

    // Prevent CSV formula injection in spreadsheet viewers (Excel, Sheets):
    // If the field starts with =, +, -, @, \t, or \r, prepend a single quote
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }

    // Escape internal double quotes by doubling them
    return `"${str.replace(/"/g, '""')}"`;
  }

  /**
   * Generates formatted CSV string based on export type.
   */
  static generateCsv({
    type,
    period,
    startDateKey,
    endDateKey,
    timezone,
    tasks,
    habits,
    focus,
    trends,
    score,
  }: ExportParams): string {
    const metaHeader = [
      `# DayFlow Productivity Analytics Export`,
      `# Export Type: ${type}`,
      `# Reporting Period: ${period} (${startDateKey} to ${endDateKey})`,
      `# User Timezone: ${timezone}`,
      `# Generated UTC: ${new Date().toISOString()}`,
      `#`,
    ].join("\n");

    let rows: string[][] = [];

    switch (type) {
      case "tasks":
        rows = [
          ["Date", "Tasks Completed", "Tasks Created"],
          ...tasks.dailyCompletions.map((d) => [d.dateKey, String(d.completed), String(d.created)]),
          [],
          ["Summary Metric", "Value"],
          ["Total Created", String(tasks.createdCount)],
          ["Total Completed", String(tasks.completedCount)],
          ["Remaining Active", String(tasks.remainingCount)],
          ["Currently Overdue", String(tasks.overdueCount)],
          ["In Progress", String(tasks.inProgressCount)],
          ["Cancelled", String(tasks.cancelledCount)],
          ["Completion Rate (%)", `${tasks.completionRate}%`],
        ];
        break;

      case "habits":
        rows = [
          ["Habit Name", "Category", "Current Streak", "Best Streak", "Scheduled Days", "Completed Days", "Consistency (%)"],
          ...habits.bestPerformingHabits.map((h) => [
            h.name,
            h.category,
            String(h.streakCurrent),
            String(h.streakBest),
            String(h.scheduledDays),
            String(h.completedDays),
            `${h.consistencyPercentage}%`,
          ]),
          [],
          ["Summary Metric", "Value"],
          ["Active Habits Count", String(habits.activeHabitsCount)],
          ["Total Scheduled Days", String(habits.scheduledDaysCount)],
          ["Total Completed Check-ins", String(habits.completedDaysCount)],
          ["Total Skipped Days", String(habits.skippedDaysCount)],
          ["Total Missed Days", String(habits.missedDaysCount)],
          ["Overall Consistency (%)", `${habits.consistencyPercentage}%`],
        ];
        break;

      case "focus":
        rows = [
          ["Date", "Focus Minutes", "Completed Sessions", "Interrupted Sessions"],
          ...focus.dailyTrends.map((f) => [
            f.dateKey,
            String(f.focusMinutes),
            String(f.completedCount),
            String(f.interruptedCount),
          ]),
          [],
          ["Linked Task Title", "Focus Minutes", "Session Count"],
          ...focus.taskDistribution.map((t) => [
            t.taskTitle,
            String(t.minutes),
            String(t.sessionCount),
          ]),
          [],
          ["Summary Metric", "Value"],
          ["Total Focus Minutes", String(focus.totalFocusMinutes)],
          ["Total Completed Sessions", String(focus.completedSessionsCount)],
          ["Naturally Completed", String(focus.naturallyCompletedCount)],
          ["Early Completed", String(focus.earlyCompletedCount)],
          ["Interrupted Sessions", String(focus.interruptedCount)],
          ["Average Session (mins)", String(focus.averageDurationMinutes)],
          ["Longest Session (mins)", String(focus.longestSessionMinutes)],
        ];
        break;

      case "daily_activity":
        rows = [
          ["Date", "Day of Week", "Tasks Completed", "Focus Minutes", "Habit Consistency (%)"],
          ...trends.map((t) => [
            t.dateKey,
            t.dayOfWeek,
            String(t.tasksCompleted),
            String(t.focusMinutes),
            `${t.habitConsistency}%`,
          ]),
        ];
        break;

      case "combined_summary":
      default:
        rows = [
          ["Dimension", "Metric", "Value"],
          ["Overview", "Productivity Score", `${score.score}/100`],
          ["Overview", "Daily Focus Goal", `${score.dailyFocusGoalMinutes}m`],
          ["Tasks", "Created Tasks", String(tasks.createdCount)],
          ["Tasks", "Completed Tasks", String(tasks.completedCount)],
          ["Tasks", "Remaining Tasks", String(tasks.remainingCount)],
          ["Tasks", "Overdue Tasks", String(tasks.overdueCount)],
          ["Tasks", "Completion Rate", `${tasks.completionRate}%`],
          ["Habits", "Active Habits", String(habits.activeHabitsCount)],
          ["Habits", "Completed Check-ins", String(habits.completedDaysCount)],
          ["Habits", "Scheduled Days", String(habits.scheduledDaysCount)],
          ["Habits", "Habit Consistency", `${habits.consistencyPercentage}%`],
          ["Focus", "Total Focus Minutes", String(focus.totalFocusMinutes)],
          ["Focus", "Completed Sessions", String(focus.completedSessionsCount)],
          ["Focus", "Interrupted Sessions", String(focus.interruptedCount)],
          ["Focus", "Average Session Duration", `${focus.averageDurationMinutes}m`],
          [],
          ["Date", "Day", "Tasks Completed", "Focus Minutes", "Habit Consistency (%)"],
          ...trends.map((t) => [
            t.dateKey,
            t.dayOfWeek,
            String(t.tasksCompleted),
            String(t.focusMinutes),
            `${t.habitConsistency}%`,
          ]),
        ];
        break;
    }

    const csvBody = rows
      .map((row) => row.map(this.escapeCsvValue).join(","))
      .join("\n");

    return `${metaHeader}\n\n${csvBody}\n`;
  }
}

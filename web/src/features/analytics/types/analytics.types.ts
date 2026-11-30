export type AnalyticsPeriod =
  | "today"
  | "last_7_days"
  | "last_30_days"
  | "this_week"
  | "last_week"
  | "this_month"
  | "last_month"
  | "custom";

export type AnalyticsExportType =
  | "tasks"
  | "habits"
  | "focus"
  | "daily_activity"
  | "combined_summary";

export interface ITaskAnalytics {
  createdCount: number;
  completedCount: number;
  remainingCount: number;
  overdueCount: number;
  inProgressCount: number;
  cancelledCount: number;
  completionRate: number; // 0 - 100 %
  priorityDistribution: Array<{ priority: string; count: number }>;
  categoryDistribution: Array<{ category: string; count: number }>;
  dailyCompletions: Array<{ dateKey: string; completed: number; created: number }>;
}

export interface IHabitPerformanceItem {
  habitId: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  streakCurrent: number;
  streakBest: number;
  scheduledDays: number;
  completedDays: number;
  consistencyPercentage: number;
}

export interface IHabitHeatmapItem {
  dateKey: string;
  completed: number;
  scheduled: number;
  completionRate: number; // 0 - 100 %
}

export interface IHabitAnalytics {
  activeHabitsCount: number;
  scheduledDaysCount: number;
  completedDaysCount: number;
  skippedDaysCount: number;
  missedDaysCount: number;
  consistencyPercentage: number; // 0 - 100 %
  bestStreakOverall: number;
  currentStreakOverall: number;
  bestPerformingHabits: IHabitPerformanceItem[];
  habitsNeedingImprovement: IHabitPerformanceItem[];
  heatmapData: IHabitHeatmapItem[];
  weeklyTrend: Array<{ dateKey: string; consistency: number }>;
}

export interface IFocusAnalytics {
  totalFocusMinutes: number;
  completedSessionsCount: number;
  naturallyCompletedCount: number;
  earlyCompletedCount: number;
  interruptedCount: number;
  skippedCount: number;
  averageDurationMinutes: number;
  longestSessionMinutes: number;
  dailyTrends: Array<{
    dateKey: string;
    focusMinutes: number;
    completedCount: number;
    interruptedCount: number;
  }>;
  taskDistribution: Array<{
    taskId: string | null;
    taskTitle: string;
    minutes: number;
    sessionCount: number;
  }>;
  modeDistribution: Array<{ mode: string; minutes: number }>;
}

export interface IProductivityTrendItem {
  dateKey: string;
  dayOfWeek: string;
  tasksCompleted: number;
  focusMinutes: number;
  habitConsistency: number; // percentage
  interviewNotesCount?: number;
}

export interface IProductivityScore {
  score: number; // 0 - 100
  components: {
    taskScore: number | null;
    habitScore: number | null;
    focusScore: number | null;
  };
  weights: {
    taskWeight: number;
    habitWeight: number;
    focusWeight: number;
  };
  isComplete: boolean;
  missingComponents: string[];
  explanation: string;
  dailyFocusGoalMinutes: number;
}

export interface MetricComparison {
  current: number;
  previous: number;
  absoluteDiff: number;
  percentageDiff: number;
  direction: "improved" | "declined" | "neutral";
  isMeaningful: boolean;
  label?: string;
}

export interface IPeriodComparison {
  tasksCompleted: MetricComparison;
  taskCompletionRate: MetricComparison;
  focusMinutes: MetricComparison;
  completedFocusSessions: MetricComparison;
  habitConsistency: MetricComparison;
  overdueTasks: MetricComparison;
  productivityScore: MetricComparison;
}

export interface IAnalyticsSummaryResponse {
  period: AnalyticsPeriod;
  dateRange: {
    startDateKey: string;
    endDateKey: string;
    daysCount: number;
    timezone: string;
  };
  previousDateRange: {
    startDateKey: string;
    endDateKey: string;
  };
  productivityScore: IProductivityScore;
  comparison: IPeriodComparison;
  tasks: ITaskAnalytics;
  habits: IHabitAnalytics;
  focus: IFocusAnalytics;
  trends: IProductivityTrendItem[];
  report?: IAnalyticsReport;
  // Backwards-compatible fields for legacy dashboard widgets
  todayStats?: {
    tasksCompleted: number;
    tasksPending: number;
    tasksTotal: number;
    habitsCompleted: number;
    habitsTotal: number;
    focusMinutes: number;
    completionRate: number;
  };
}

export interface IAnalyticsReport {
  reportTitle: string;
  period: AnalyticsPeriod;
  dateRange: {
    startDateKey: string;
    endDateKey: string;
    daysCount: number;
    timezone: string;
  };
  generatedAt: string;
  productivityScore: IProductivityScore;
  comparison: IPeriodComparison;
  taskSummary: {
    createdCount: number;
    completedCount: number;
    remainingCount: number;
    overdueCount: number;
    completionRate: number;
  };
  habitSummary: {
    activeHabits: number;
    scheduledDays: number;
    completedDays: number;
    skippedDays: number;
    consistencyPercentage: number;
  };
  focusSummary: {
    totalFocusMinutes: number;
    completedSessions: number;
    interruptedSessions: number;
    averageSessionDurationMinutes: number;
  };
  observations: string[];
}

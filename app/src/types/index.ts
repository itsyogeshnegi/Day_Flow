// DayFlow Mobile Domain Types

export type TaskStatus = "todo" | "in_progress" | "completed" | "cancelled";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskCategory = "work" | "personal" | "study" | "health" | "finance" | "other";

export interface ISubtask {
  _id: string;
  title: string;
  isCompleted: boolean;
  completedAt?: string | null;
}

export interface ITask {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  tags: string[];
  dueDateKey?: string | null;
  dueAt?: string | null;
  scheduledStartAt?: string | null;
  scheduledEndAt?: string | null;
  completedAt?: string | null;
  subtasks?: ISubtask[];
  createdAt: string;
  updatedAt: string;
}

export interface ITaskSummary {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completionRate: number;
}

export type HabitFrequency = "daily" | "weekdays" | "weekends" | "custom";
export type HabitLogStatus = "completed" | "skipped" | "pending";

export interface IHabit {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  category?: string;
  icon?: string;
  color?: string;
  frequency: HabitFrequency;
  weeklySchedule?: number[];
  monthlySchedule?: number[];
  startDateKey: string;
  endDateKey?: string | null;
  reminderTimeLocal?: string | null;
  archivedAt?: string | null;
  isArchived?: boolean;
  streakCurrent?: number;
  streakBest?: number;
  totalCompletions?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IHabitLog {
  _id: string;
  userId: string;
  habitId: string;
  dateKey: string;
  status: HabitLogStatus;
  completedAt?: string | null;
  notes?: string;
}

export interface ITodayHabitItem {
  habit: IHabit;
  status: HabitLogStatus;
  log?: IHabitLog | null;
  streak: number;
}

export type FocusMode = "focus" | "short_break" | "long_break";
export type FocusStatus = "running" | "paused" | "completed" | "interrupted" | "abandoned" | "skipped";

export interface IFocusSession {
  _id: string;
  userId: string;
  taskId?: string | null;
  taskTitle?: string | null;
  mode: FocusMode;
  status: FocusStatus;
  plannedDurationSeconds: number;
  actualDurationSeconds: number;
  startedAt: string;
  endsAt?: string | null;
  pausedAt?: string | null;
  completedAt?: string | null;
  remainingSeconds?: number;
  completionType?: "natural" | "early";
  notes?: string;
  cyclePosition?: number;
  longBreakInterval?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IFocusSettings {
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  notificationEnabled: boolean;
  dailyFocusGoalMinutes?: number;
}

export interface IEvent {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  color?: string;
  category?: string;
  reminderOffsetsMinutes: number[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ICalendarItem {
  id: string;
  type: "event" | "task";
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  color?: string;
  category?: string;
  status?: string;
  priority?: string;
}

export type NoteCategory =
  | "javascript"
  | "react"
  | "nextjs"
  | "typescript"
  | "nodejs"
  | "express"
  | "mongodb"
  | "html"
  | "css"
  | "tailwind"
  | "redux"
  | "api_design"
  | "system_design"
  | "database_design"
  | "authentication"
  | "dsa"
  | "other";

export type ReviewStatus = "not_started" | "learning" | "needs_revision" | "mastered";

export interface IInterviewNote {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  category: NoteCategory | string;
  noteType?: string;
  contentMarkdown: string;
  tags: string[];
  reviewStatus?: ReviewStatus;
  nextReviewAt?: string | null;
  isPinned: boolean;
  isBookmarked: boolean;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IInterviewQuestion {
  _id: string;
  userId: string;
  title: string;
  question: string;
  answerMarkdown: string;
  technology: string;
  topic?: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  codeExample?: string;
  tags: string[];
  reviewStatus: ReviewStatus;
  nextReviewAt?: string | null;
  isBookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IRevisionSummary {
  totalNotes: number;
  totalQuestions: number;
  dueForRevision: number;
  masteredCount: number;
  learningCount: number;
  needsRevisionCount: number;
}

export interface IProductivityScore {
  score: number;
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

export interface IMetricComparison {
  current: number;
  previous: number;
  absoluteDiff: number;
  percentageDiff: number;
  direction: "improved" | "declined" | "neutral";
  isMeaningful: boolean;
}

export interface IPeriodComparison {
  tasksCompleted: IMetricComparison;
  taskCompletionRate: IMetricComparison;
  focusMinutes: IMetricComparison;
  completedFocusSessions: IMetricComparison;
  habitConsistency: IMetricComparison;
  overdueTasks: IMetricComparison;
  productivityScore: IMetricComparison;
}

export interface IAnalyticsSummary {
  productivityScore: IProductivityScore;
  comparison: IPeriodComparison;
  tasks: {
    createdCount: number;
    completedCount: number;
    remainingCount: number;
    overdueCount: number;
    completionRate: number;
  };
  habits: {
    activeHabitsCount: number;
    completedDaysCount: number;
    scheduledDaysCount: number;
    consistencyPercentage: number;
  };
  focus: {
    totalFocusMinutes: number;
    completedSessionsCount: number;
    interruptedCount: number;
  };
  report?: {
    reportTitle: string;
    observations: string[];
  };
}

export interface IUserProfile {
  _id: string;
  userId: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  timezone: string;
  theme: "light" | "dark" | "system";
  focusSettings?: IFocusSettings;
  createdAt: string;
  updatedAt: string;
}

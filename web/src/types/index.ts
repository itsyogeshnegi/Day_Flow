export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'cancelled' | 'pending';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskCategory = 'work' | 'personal' | 'study' | 'health' | 'finance' | 'other' | string;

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
  dueDateKey?: string | null; // Local YYYY-MM-DD date key
  dueAt?: string | null;
  scheduledStartAt?: string | null;
  scheduledEndAt?: string | null;
  completedAt?: string | null;
  subtasks: ISubtask[];
  createdAt: string;
  updatedAt: string;
}

export interface ITaskSummary {
  totalActive: number;
  totalCompleted: number;
  pendingTasks: number; // todo tasks
  inProgressTasks: number;
  overdueTasks: number;
  todayTasks: number;
  todayCompleted: number;
  completionPercentage: number;
}

export interface IPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type HabitScheduleType = "daily" | "selected_days" | "weekdays" | "weekends" | "custom";

export interface IHabitScheduleConfig {
  type: "daily" | "selected_days";
  daysOfWeek: number[]; // 0 = Sunday, 1 = Monday, ... 6 = Saturday
}

export type HabitSchedule = HabitScheduleType | IHabitScheduleConfig;

export interface IHabit {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  category: string;
  icon: string;
  color: string;
  schedule: IHabitScheduleConfig | HabitScheduleType;
  daysOfWeek?: number[]; // Legacy / helper access
  startDateKey: string; // YYYY-MM-DD
  endDateKey?: string | null; // YYYY-MM-DD
  reminderEnabled?: boolean;
  reminderTimeLocal?: string | null; // HH:mm
  archivedAt?: string | null;
  streakCurrent?: number;
  streakBest?: number;
  totalCompletions?: number;
  completionRate?: number;
  createdAt: string;
  updatedAt: string;
}

export interface IHabitLog {
  _id: string;
  userId: string;
  habitId: string;
  dateKey: string; // YYYY-MM-DD
  status: "completed" | "skipped" | "missed";
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IHabitStats {
  habitId: string;
  totalScheduledDays: number;
  completedDays: number;
  skippedDays: number;
  missedDays: number;
  completionPercentage: number;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate?: string | null;
}

export interface IHabitSummary {
  totalHabits: number;
  activeHabits: number;
  archivedHabits: number;
  todayScheduled: number;
  todayCompleted: number;
  todayPending: number;
  todayProgressPercentage: number;
  bestStreakOverall: number;
}

export interface IHabitWithStatus extends IHabit {
  todayStatus?: "completed" | "skipped" | "pending" | "not_scheduled";
  isCompletedToday?: boolean;
  isSkippedToday?: boolean;
  isScheduledToday?: boolean;
  currentStreak: number;
  longestStreak: number;
  completionPercentage: number;
}

export type FocusMode = 'focus' | 'short_break' | 'long_break';
export type FocusStatus = 'running' | 'paused' | 'completed' | 'interrupted' | 'skipped' | 'abandoned';

export interface IFocusSettings {
  focusDuration: number; // in minutes (default 25)
  shortBreakDuration: number; // in minutes (default 5)
  longBreakDuration: number; // in minutes (default 15)
  longBreakInterval: number; // sessions before long break (default 4)
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  notificationEnabled: boolean;
  dailyFocusGoalMinutes?: number; // in minutes (default 100)
}

export interface IFocusSession {
  _id: string;
  userId: string;
  taskId?: string | null;
  taskTitle?: string | null;
  taskPriority?: TaskPriority;
  taskCategory?: TaskCategory;
  mode: FocusMode;
  status: FocusStatus;
  plannedDurationSeconds: number;
  remainingSeconds: number;
  actualDurationSeconds: number;
  accumulatedDurationSeconds?: number;
  startedAt: string;
  currentRunStartedAt?: string | null;
  endsAt?: string | null;
  pausedAt?: string | null;
  completedAt?: string | null;
  endedAt?: string | null;
  completionType?: "natural" | "early" | null;
  cycleNumber: number;
  sequenceInCycle: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface IFocusStats {
  totalFocusTimeTodayMinutes: number;
  totalFocusTimeTodaySeconds: number;
  completedFocusSessionsToday: number;
  interruptedSessionsToday: number;
  averageCompletedDurationMinutes: number;
  longestFocusSessionMinutes: number;
  taskLinkedSessionsCount: number;
  cycleInfo: {
    cycleNumber: number;
    sequenceInCycle: number;
    totalInCycle: number;
    nextRecommendedMode: FocusMode;
  };
  recentActivity: Array<{
    date: string;
    focusMinutes: number;
    sessionsCount: number;
  }>;
}

export interface IEvent {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  startDateKey?: string | null;
  endDateKey?: string | null;
  location?: string;
  category: string;
  color?: string;
  reminderOffsetsMinutes: number[];
  createdAt: string;
  updatedAt: string;
}

export type ReminderStatus = "scheduled" | "delivered" | "dismissed" | "cancelled";

export interface IReminder {
  _id: string;
  userId: string;
  eventId: string;
  eventTitle: string;
  eventStartAt?: string | null;
  scheduledAt: string;
  offsetMinutes: number;
  status: ReminderStatus;
  deliveredAt?: string | null;
  dismissedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ICalendarEntry {
  _id: string;
  id?: string;
  type?: "event" | "task";
  sourceType?: "event" | "task";
  sourceId?: string;
  taskId?: string;
  title: string;
  description?: string;
  startAt: string | null;
  endAt: string | null;
  allDay: boolean;
  dateKey?: string | null;
  startDateKey?: string | null;
  endDateKey?: string | null;
  dueDateKey?: string | null;
  location?: string;
  category: string;
  color?: string;
  priority?: string;
  status?: string;
  isCompleted?: boolean;
  reminderOffsetsMinutes?: number[];
}

export type NoteCategory = string;
export type NoteType =
  | "concept"
  | "cheatsheet"
  | "system_design"
  | "code_snippet"
  | "summary"
  | "tutorial"
  | "snippet"
  | "other";
export type NoteStatus = "draft" | "published";
export type ReviewStatus = "not_started" | "learning" | "needs_revision" | "mastered";
export type QuestionDifficulty = "beginner" | "intermediate" | "advanced";

export interface IInterviewNote {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  contentMarkdown: string;
  category: NoteCategory;
  tags: string[];
  noteType: NoteType;
  isPinned: boolean;
  isBookmarked: boolean;
  isArchived: boolean;
  status: NoteStatus;
  lastReviewedAt?: string | null;
  nextReviewAt?: string | null;
  reviewStatus: ReviewStatus;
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
  topic: string;
  difficulty: QuestionDifficulty;
  tags: string[];
  codeExample?: string | null;
  isBookmarked: boolean;
  isArchived: boolean;
  reviewStatus: ReviewStatus;
  lastReviewedAt?: string | null;
  nextReviewAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IRevisionItem {
  _id: string;
  type: "note" | "question";
  title: string;
  categoryOrTechnology: string;
  technologyOrCategory?: string;
  reviewStatus: ReviewStatus;
  lastReviewedAt?: string | null;
  nextReviewAt?: string | null;
  isDue: boolean;
  difficulty?: QuestionDifficulty;
}

export interface IRevisionSummary {
  totalNotes: number;
  totalQuestions: number;
  totalItems?: number;
  totalBookmarked: number;
  needsRevisionCount: number;
  dueForReviewCount: number;
  dueForRevision?: number;
  masteredCount: number;
  learningCount: number;
  notStartedCount: number;
}

export interface IUser {
  _id: string;
  userId: string; // External auth ID (Clerk ID)
  email: string;
  name?: string;
  avatarUrl?: string;
  role?: 'admin' | 'user';
  timezone: string;
  theme: 'light' | 'dark' | 'system';
  focusSettings?: IFocusSettings;
  createdAt: string;
  updatedAt: string;
}

export interface IAnalyticsSummary {
  todayStats: {
    tasksCompleted: number;
    tasksPending: number;
    tasksTotal: number;
    habitsCompleted: number;
    habitsTotal: number;
    focusMinutes: number;
    completionRate: number;
  };
  weeklyActivity: Array<{
    day: string;
    date: string;
    completedTasks: number;
    focusMinutes: number;
    habitScore: number;
  }>;
  focusDistribution: Array<{
    mode: string;
    minutes: number;
  }>;
  priorityDistribution: Array<{
    priority: string;
    count: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    count: number;
  }>;
}

export type SubscriptionKind = "subscription" | "emi";
export type SubscriptionBillingCycle = "weekly" | "monthly" | "quarterly" | "yearly" | "custom";
export type SubscriptionStatus = "active" | "trial" | "paused" | "cancelled" | "completed";

export interface ISubscription {
  _id: string;
  userId: string;
  kind: SubscriptionKind;
  name: string;
  provider?: string;
  category: string;
  amount: number;
  currency: string;
  billingCycle: SubscriptionBillingCycle;
  startDateKey: string; // YYYY-MM-DD
  nextBillingDateKey: string; // YYYY-MM-DD
  endDateKey?: string | null; // YYYY-MM-DD
  emiTotalInstallments?: number | null;
  emiPaidInstallments?: number | null;
  emiPrincipalAmount?: number | null;
  emiInterestRate?: number | null;
  reminderEnabled: boolean;
  reminderDaysBefore: number[];
  autoRenew: boolean;
  status: SubscriptionStatus;
  cardId?: string | null;
  paymentMethodLabel?: string;
  websiteUrl?: string;
  notes?: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISubscriptionSummary {
  totalActive: number;
  totalPaused: number;
  totalCancelled: number;
  upcomingWithin7Days: number;
  monthlyNormalizedSpend: number;
  yearlyProjectedSpend: number;
  primaryCurrency: string;
  monthlySubscriptionSpend: number;
  monthlyEmiSpend: number;
  activeSubscriptionsCount: number;
  activeEmisCount: number;
  remainingEmiCommitment: number;
}

export type CardType = "credit" | "debit" | "virtual" | "prepaid";
export type CardNetwork = "visa" | "mastercard" | "amex" | "rupay" | "discover" | "other";

export type CredentialCategory =
  | "work"
  | "personal"
  | "banking"
  | "cloud"
  | "social"
  | "shopping"
  | "other";

export interface ICredential {
  _id: string;
  userId: string;
  platform: string;
  label?: string;
  category: CredentialCategory;
  usernameOrId: string;
  password?: string; // Populated only on explicit reveal/edit
  maskedPassword: string;
  hasPassword: boolean;
  websiteUrl?: string;
  notes?: string;
  color: string;
  isFavorite: boolean;
  lastRotatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISavedCard {
  _id: string;
  userId: string;
  nickname: string;
  cardholderName: string;
  bankName: string;
  cardType: CardType;
  network: CardNetwork;
  cardNumber: string;
  last4: string;
  expiryMonth: string;
  expiryYear: string;
  cvv?: string;
  billingCycleDay?: number | null;
  creditLimit?: number | null;
  color: string;
  isDefault: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type InterviewStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "offer"
  | "rejected"
  | "cancelled";

export type InterviewSourceType = "portal" | "referral" | "recruiter" | "direct" | "other";
export type InterviewMode = "online" | "onsite" | "phone";
export type InterviewRoundStatus = "scheduled" | "passed" | "failed" | "pending" | "cancelled";

export interface IInterviewRound {
  _id?: string;
  roundNumber: number;
  roundName: string;
  dateKey?: string | null;
  time?: string;
  status: InterviewRoundStatus;
  notes?: string;
}

export interface IInterview {
  _id: string;
  userId: string;
  companyName: string;
  position: string;
  interviewDateKey: string; // YYYY-MM-DD
  interviewTime?: string; // HH:mm
  portalDateKey?: string | null; // YYYY-MM-DD (Date applied on portal / referral date)
  sourceType: InterviewSourceType;
  referenceOrPortal: string; // e.g. LinkedIn, Naukri, Referral - Amit
  jobUrl?: string;
  currentRound: string;
  roundNumber: number;
  rounds: IInterviewRound[];
  status: InterviewStatus;
  mode: InterviewMode;
  locationOrLink?: string;
  reminderEnabled: boolean;
  reminderDaysBefore: number[];
  notes?: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface IInterviewSummary {
  total: number;
  scheduled: number;
  inProgress: number;
  upcomingToday: number;
  upcomingThisWeek: number;
  offers: number;
  completed: number;
  rejected: number;
}

export type CashflowEntryType =
  | "salary"
  | "freelance"
  | "extra_income"
  | "expense"
  | "investment"
  | "saving";

export type CashflowEntryStatus = "received" | "expected" | "paid" | "planned";

export interface ICashflowEntry {
  _id: string;
  userId: string;
  monthKey: string; // YYYY-MM
  type: CashflowEntryType;
  title: string;
  sourceOrClient?: string;
  category: string;
  amount: number;
  currency: string;
  dateKey: string; // YYYY-MM-DD
  status: CashflowEntryStatus;
  isRecurring: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ICashflowMonthPlan {
  monthKey: string;
  monthlySalaryTarget: number;
  savingsTarget: number;
  currency: string;
  notes?: string;
}

export interface ICashflowDashboard {
  monthKey: string;
  plan: ICashflowMonthPlan;
  entries: ICashflowEntry[];
  summary: {
    salaryTotal: number;
    freelanceTotal: number;
    extraIncomeTotal: number;
    totalIncome: number;
    receivedIncome: number;
    expectedIncome: number;
    emiTotal: number;
    subscriptionsTotal: number;
    fixedCommitmentsTotal: number;
    expensesTotal: number;
    investmentsTotal: number;
    savingsTotal: number;
    freeCashflow: number;
    commitmentRatioPct: number;
    savingsRatePct: number;
  };
  syncedCommitments: Array<{
    _id: string;
    name: string;
    kind: SubscriptionKind;
    amount: number;
    currency: string;
    nextBillingDateKey: string;
    emiPaidInstallments?: number | null;
    emiTotalInstallments?: number | null;
    remainingMonths?: number | null;
    paymentMethodLabel?: string;
  }>;
  emiReliefTimeline: Array<{
    name: string;
    monthlyAmount: number;
    currency: string;
    remainingMonths: number;
    payoffMonthLabel: string;
  }>;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type ExerciseActivityType =
  | "running"
  | "walking"
  | "cycling"
  | "gym"
  | "yoga"
  | "hiit"
  | "swimming"
  | "other";

export interface IFoodEntry {
  _id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD
  mealType: MealType;
  foodName: string;
  portionSize: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  aiDetected: boolean;
  confidenceNote?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IExerciseEntry {
  _id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD
  activityType: ExerciseActivityType;
  title: string;
  durationMinutes: number;
  distanceKm?: number | null;
  caloriesBurned: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IFitnessGoal {
  dailyCalorieGoal: number;
  dailyBurnGoal: number;
}

export interface IFitnessDashboard {
  dateKey: string;
  goal: IFitnessGoal;
  foods: IFoodEntry[];
  exercises: IExerciseEntry[];
  summary: {
    caloriesConsumed: number;
    caloriesBurned: number;
    netCalories: number;
    remainingCalories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    totalExerciseMinutes: number;
    totalDistanceKm: number;
  };
}

export type ShoppingCategory =
  | "groceries"
  | "medicines"
  | "household"
  | "electronics"
  | "personal"
  | "other";

export interface IShoppingItem {
  _id: string;
  name: string;
  quantity?: string;
  estimatedPrice?: number | null;
  checked: boolean;
}

export interface IShoppingList {
  _id: string;
  userId: string;
  title: string;
  dateKey: string; // YYYY-MM-DD
  category: ShoppingCategory;
  items: IShoppingItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IShoppingSummary {
  totalLists: number;
  activeLists: number;
  completedLists: number;
  totalItems: number;
  checkedItems: number;
  estimatedTotal: number;
}

export type WishType = "big" | "small";

export type WishStatus = "dreaming" | "saving" | "achieved";

export type WishPriority = "low" | "medium" | "high";

export interface IWish {
  _id: string;
  userId: string;
  title: string;
  type: WishType;
  description?: string;
  url?: string;
  startedDateKey: string; // YYYY-MM-DD
  status: WishStatus;
  priority: WishPriority;
  estimatedCost?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface IWishSummary {
  totalWishes: number;
  bigWishes: number;
  smallWishes: number;
  achievedWishes: number;
  activeBigWishes: number;
  activeSmallWishes: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

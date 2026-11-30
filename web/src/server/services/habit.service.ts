import { HabitRepository } from "../repositories/habit.repository";
import { HabitLogRepository } from "./../repositories/habit-log.repository";
import { ReminderRepository } from "../repositories/reminder.repository";
import { HabitStreakService } from "./habit-streak.service";
import {
  CreateHabitInput,
  UpdateHabitInput,
  LogHabitInput,
  HabitQueryParams,
} from "../validators/habit.validator";
import {
  IHabit,
  IHabitLog,
  IHabitStats,
  IHabitSummary,
  IHabitWithStatus,
} from "@/types";
import {
  getLocalDateKey,
  isHabitScheduledOnDate,
  compareDateKeys,
  DEFAULT_TIMEZONE,
} from "../utils/date.utils";

export class HabitService {
  /**
   * List habits with calculated streak metrics and completion statistics.
   */
  static async listHabits(
    userId: string,
    filters?: Partial<HabitQueryParams>
  ): Promise<IHabitWithStatus[]> {
    const timezone = filters?.timezone || DEFAULT_TIMEZONE;
    const referenceDateKey = filters?.date || getLocalDateKey(new Date(), timezone);

    const habits = await HabitRepository.findHabits(userId, filters);
    const allLogs = await HabitLogRepository.findLogs(userId);

    // Group logs by habitId
    const logsByHabit = new Map<string, IHabitLog[]>();
    for (const log of allLogs) {
      const existing = logsByHabit.get(log.habitId) || [];
      existing.push(log);
      logsByHabit.set(log.habitId, existing);
    }

    return habits.map((habit) => {
      const habitLogs = logsByHabit.get(habit._id) || [];
      const stats = HabitStreakService.calculate({
        habit,
        logs: habitLogs,
        referenceDateKey,
        timezone,
      });

      const todayLog = habitLogs.find((l) => l.dateKey === referenceDateKey);
      const isScheduled = isHabitScheduledOnDate(habit, referenceDateKey);

      let todayStatus: "completed" | "skipped" | "pending" | "not_scheduled" = "not_scheduled";
      if (isScheduled) {
        if (todayLog?.status === "completed") todayStatus = "completed";
        else if (todayLog?.status === "skipped") todayStatus = "skipped";
        else todayStatus = "pending";
      }

      return {
        ...habit,
        streakCurrent: stats.currentStreak,
        streakBest: stats.longestStreak,
        totalCompletions: stats.completedDays,
        completionPercentage: stats.completionPercentage,
        completionRate: stats.completionPercentage,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        todayStatus,
        isCompletedToday: todayStatus === "completed",
        isSkippedToday: todayStatus === "skipped",
        isScheduledToday: isScheduled,
      };
    });
  }

  /**
   * Retrieve a single habit with calculated streak metrics.
   */
  static async getHabitById(
    userId: string,
    habitId: string,
    timezone = DEFAULT_TIMEZONE
  ): Promise<IHabitWithStatus | null> {
    const habit = await HabitRepository.findById(userId, habitId);
    if (!habit) return null;

    const referenceDateKey = getLocalDateKey(new Date(), timezone);
    const logs = await HabitLogRepository.findLogs(userId, { habitId });
    const stats = HabitStreakService.calculate({
      habit,
      logs,
      referenceDateKey,
      timezone,
    });

    const todayLog = logs.find((l) => l.dateKey === referenceDateKey);
    const isScheduled = isHabitScheduledOnDate(habit, referenceDateKey);

    let todayStatus: "completed" | "skipped" | "pending" | "not_scheduled" = "not_scheduled";
    if (isScheduled) {
      if (todayLog?.status === "completed") todayStatus = "completed";
      else if (todayLog?.status === "skipped") todayStatus = "skipped";
      else todayStatus = "pending";
    }

    return {
      ...habit,
      streakCurrent: stats.currentStreak,
      streakBest: stats.longestStreak,
      totalCompletions: stats.completedDays,
      completionPercentage: stats.completionPercentage,
      completionRate: stats.completionPercentage,
      currentStreak: stats.currentStreak,
      longestStreak: stats.longestStreak,
      todayStatus,
      isCompletedToday: todayStatus === "completed",
      isSkippedToday: todayStatus === "skipped",
      isScheduledToday: isScheduled,
    };
  }

  /**
   * Create a new habit and set up reminder if enabled.
   */
  static async createHabit(
    userId: string,
    input: CreateHabitInput,
    timezone = DEFAULT_TIMEZONE
  ): Promise<IHabit> {
    const habit = await HabitRepository.createHabit(userId, input);

    // Schedule reminder if enabled for today
    if (habit.reminderEnabled && habit.reminderTimeLocal) {
      const todayKey = getLocalDateKey(new Date(), timezone);
      if (isHabitScheduledOnDate(habit, todayKey)) {
        try {
          const scheduledDate = new Date(`${todayKey}T${habit.reminderTimeLocal}:00`);
          await ReminderRepository.syncEventReminders(
            userId,
            `habit_${habit._id}_${todayKey}`,
            `Habit: ${habit.name}`,
            scheduledDate.toISOString(),
            [0]
          );
        } catch {
          // Ignore reminder schedule failure
        }
      }
    }

    return habit;
  }

  /**
   * Update habit settings and recalculate reminders.
   */
  static async updateHabit(
    userId: string,
    habitId: string,
    input: UpdateHabitInput,
    timezone = DEFAULT_TIMEZONE
  ): Promise<IHabit | null> {
    const updated = await HabitRepository.updateHabit(userId, habitId, input);
    if (!updated) return null;

    const todayKey = getLocalDateKey(new Date(), timezone);
    const reminderEventId = `habit_${habitId}_${todayKey}`;

    if (updated.reminderEnabled && updated.reminderTimeLocal && !updated.archivedAt) {
      if (isHabitScheduledOnDate(updated, todayKey)) {
        try {
          const scheduledDate = new Date(`${todayKey}T${updated.reminderTimeLocal}:00`);
          await ReminderRepository.syncEventReminders(
            userId,
            reminderEventId,
            `Habit: ${updated.name}`,
            scheduledDate.toISOString(),
            [0]
          );
        } catch {}
      }
    } else {
      try {
        await ReminderRepository.cancelEventReminders(userId, reminderEventId);
      } catch {}
    }

    return updated;
  }

  /**
   * Archive habit and cancel any active reminders.
   */
  static async archiveHabit(
    userId: string,
    habitId: string,
    timezone = DEFAULT_TIMEZONE
  ): Promise<IHabit | null> {
    const archived = await HabitRepository.archiveHabit(userId, habitId);
    if (archived) {
      const todayKey = getLocalDateKey(new Date(), timezone);
      try {
        await ReminderRepository.cancelEventReminders(userId, `habit_${habitId}_${todayKey}`);
      } catch {}
    }
    return archived;
  }

  /**
   * Restore archived habit.
   */
  static async restoreHabit(userId: string, habitId: string): Promise<IHabit | null> {
    return HabitRepository.restoreHabit(userId, habitId);
  }

  /**
   * Delete habit and all historical logs and reminders.
   */
  static async deleteHabit(
    userId: string,
    habitId: string,
    timezone = DEFAULT_TIMEZONE
  ): Promise<boolean> {
    const todayKey = getLocalDateKey(new Date(), timezone);
    try {
      await ReminderRepository.cancelEventReminders(userId, `habit_${habitId}_${todayKey}`);
    } catch {}

    return HabitRepository.deleteHabit(userId, habitId);
  }

  /**
   * Today's Habit checklist with completion states and summary metrics.
   */
  static async getTodayHabits(
    userId: string,
    timezone = DEFAULT_TIMEZONE,
    dateKey?: string
  ): Promise<{
    dateKey: string;
    habits: IHabitWithStatus[];
    totalScheduled: number;
    totalCompleted: number;
    totalPending: number;
    progressPercentage: number;
  }> {
    const targetDateKey = dateKey || getLocalDateKey(new Date(), timezone);

    // Fetch active habits
    const activeHabits = await HabitRepository.findHabits(userId, { archived: "false" });
    const scheduledHabits = activeHabits.filter((h) =>
      isHabitScheduledOnDate(h, targetDateKey)
    );

    // Fetch logs for this date
    const logs = await HabitLogRepository.findLogs(userId, { dateKey: targetDateKey });
    const logsMap = new Map(logs.map((l) => [l.habitId, l.status]));

    // Fetch all logs to compute current streaks
    const allLogs = await HabitLogRepository.findLogs(userId);
    const logsByHabit = new Map<string, IHabitLog[]>();
    for (const log of allLogs) {
      const existing = logsByHabit.get(log.habitId) || [];
      existing.push(log);
      logsByHabit.set(log.habitId, existing);
    }

    let completedCount = 0;

    const habitCards: IHabitWithStatus[] = scheduledHabits.map((habit) => {
      const status = logsMap.get(habit._id);
      const isCompleted = status === "completed";
      const isSkipped = status === "skipped";
      if (isCompleted) completedCount++;

      const habitLogs = logsByHabit.get(habit._id) || [];
      const stats = HabitStreakService.calculate({
        habit,
        logs: habitLogs,
        referenceDateKey: targetDateKey,
        timezone,
      });

      return {
        ...habit,
        todayStatus: isCompleted ? "completed" : isSkipped ? "skipped" : "pending",
        isCompletedToday: isCompleted,
        isSkippedToday: isSkipped,
        isScheduledToday: true,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        completionPercentage: stats.completionPercentage,
      };
    });

    const totalScheduled = scheduledHabits.length;
    const totalPending = totalScheduled - completedCount;
    const progressPercentage =
      totalScheduled > 0 ? Math.round((completedCount / totalScheduled) * 100) : 0;

    return {
      dateKey: targetDateKey,
      habits: habitCards,
      totalScheduled,
      totalCompleted: completedCount,
      totalPending,
      progressPercentage,
    };
  }

  /**
   * Log habit check-in (complete, skip, or missed).
   */
  static async logHabit(
    userId: string,
    habitId: string,
    input: LogHabitInput,
    timezone = DEFAULT_TIMEZONE
  ): Promise<{ log: IHabitLog; stats: IHabitStats }> {
    const habit = await HabitRepository.findById(userId, habitId);
    if (!habit) {
      throw new Error("Habit not found");
    }

    // Validate that check-in dateKey is not before startDateKey or after endDateKey
    if (compareDateKeys(input.dateKey, habit.startDateKey) < 0) {
      throw new Error(`Cannot record check-in before habit start date (${habit.startDateKey})`);
    }
    if (habit.endDateKey && compareDateKeys(input.dateKey, habit.endDateKey) > 0) {
      throw new Error(`Cannot record check-in after habit end date (${habit.endDateKey})`);
    }

    // Upsert log
    const log = await HabitLogRepository.upsertLog(
      userId,
      habitId,
      input.dateKey,
      input.status
    );

    // Dismiss habit reminder if completed or skipped
    const todayKey = getLocalDateKey(new Date(), timezone);
    if (input.dateKey === todayKey && (input.status === "completed" || input.status === "skipped")) {
      try {
        await ReminderRepository.cancelEventReminders(userId, `habit_${habitId}_${todayKey}`);
      } catch {}
    }

    // Recalculate streak & update habit document counters
    const logs = await HabitLogRepository.findLogs(userId, { habitId });
    const stats = HabitStreakService.calculate({
      habit,
      logs,
      referenceDateKey: todayKey,
      timezone,
    });

    await HabitRepository.updateStreakCounters(
      userId,
      habitId,
      stats.currentStreak,
      stats.longestStreak,
      stats.completedDays
    );

    return { log, stats };
  }

  /**
   * Undo a habit check-in for a specific dateKey.
   */
  static async undoLog(
    userId: string,
    habitId: string,
    dateKey: string,
    timezone = DEFAULT_TIMEZONE
  ): Promise<{ success: boolean; stats: IHabitStats }> {
    const habit = await HabitRepository.findById(userId, habitId);
    if (!habit) {
      throw new Error("Habit not found");
    }

    await HabitLogRepository.deleteLog(userId, habitId, dateKey);

    const todayKey = getLocalDateKey(new Date(), timezone);
    const logs = await HabitLogRepository.findLogs(userId, { habitId });
    const stats = HabitStreakService.calculate({
      habit,
      logs,
      referenceDateKey: todayKey,
      timezone,
    });

    await HabitRepository.updateStreakCounters(
      userId,
      habitId,
      stats.currentStreak,
      stats.longestStreak,
      stats.completedDays
    );

    return { success: true, stats };
  }

  /**
   * Fetch logs for a specific habit.
   */
  static async getLogs(
    userId: string,
    habitId: string,
    options?: { dateKey?: string; from?: string; to?: string }
  ): Promise<IHabitLog[]> {
    return HabitLogRepository.findLogs(userId, { habitId, ...options });
  }

  /**
   * Fetch habit-specific performance statistics.
   */
  static async getHabitStats(
    userId: string,
    habitId: string,
    timezone = DEFAULT_TIMEZONE
  ): Promise<IHabitStats> {
    const habit = await HabitRepository.findById(userId, habitId);
    if (!habit) {
      throw new Error("Habit not found");
    }

    const todayKey = getLocalDateKey(new Date(), timezone);
    const logs = await HabitLogRepository.findLogs(userId, { habitId });
    return HabitStreakService.calculate({
      habit,
      logs,
      referenceDateKey: todayKey,
      timezone,
    });
  }

  /**
   * Global summary of habits for dashboard cards.
   */
  static async getSummary(
    userId: string,
    timezone = DEFAULT_TIMEZONE
  ): Promise<IHabitSummary> {
    const todayKey = getLocalDateKey(new Date(), timezone);
    const allHabits = await HabitRepository.findHabits(userId, { archived: "all" });

    const activeHabits = allHabits.filter((h) => !h.archivedAt);
    const archivedHabits = allHabits.filter((h) => !!h.archivedAt);

    const todayData = await this.getTodayHabits(userId, timezone, todayKey);

    let bestStreakOverall = 0;
    for (const h of allHabits) {
      if ((h.streakBest || 0) > bestStreakOverall) {
        bestStreakOverall = h.streakBest || 0;
      }
      if ((h.streakCurrent || 0) > bestStreakOverall) {
        bestStreakOverall = h.streakCurrent || 0;
      }
    }

    return {
      totalHabits: allHabits.length,
      activeHabits: activeHabits.length,
      archivedHabits: archivedHabits.length,
      todayScheduled: todayData.totalScheduled,
      todayCompleted: todayData.totalCompleted,
      todayPending: todayData.totalPending,
      todayProgressPercentage: todayData.progressPercentage,
      bestStreakOverall,
    };
  }
}

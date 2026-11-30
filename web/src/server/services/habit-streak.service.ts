import {
  isHabitScheduledOnDate,
  compareDateKeys,
  addDaysToDateKey,
  DEFAULT_TIMEZONE,
  getLocalDateKey,
} from "../utils/date.utils";
import { IHabitStats } from "@/types";

export interface HabitStreakCalculationInput {
  habit: {
    _id: string;
    startDateKey: string;
    endDateKey?: string | null;
    schedule: any;
    daysOfWeek?: number[];
  };
  logs: Array<{
    dateKey: string;
    status: "completed" | "skipped" | "missed";
  }>;
  referenceDateKey?: string;
  timezone?: string;
}

export class HabitStreakService {
  /**
   * Calculates comprehensive streak metrics for a single habit according to the 9 mandatory rules.
   */
  static calculate(input: HabitStreakCalculationInput): IHabitStats {
    const { habit, logs } = input;
    const timezone = input.timezone || DEFAULT_TIMEZONE;
    const referenceDateKey = input.referenceDateKey || getLocalDateKey(new Date(), timezone);

    // Map logs by dateKey
    const logsMap = new Map<string, "completed" | "skipped" | "missed">();
    for (const log of logs) {
      // Ignore future logs beyond referenceDateKey
      if (compareDateKeys(log.dateKey, referenceDateKey) <= 0) {
        logsMap.set(log.dateKey, log.status);
      }
    }

    // 1. Calculate Current Streak (Walking backwards from referenceDateKey)
    let currentStreak = 0;
    let lastCompletedDate: string | null = null;

    // Determine the upper bound for streak inspection
    // If habit has an endDateKey earlier than referenceDateKey, walk from endDateKey
    let cursor = referenceDateKey;
    if (habit.endDateKey && compareDateKeys(habit.endDateKey, cursor) < 0) {
      cursor = habit.endDateKey;
    }

    const minDateKey = habit.startDateKey;

    while (compareDateKeys(cursor, minDateKey) >= 0) {
      const isScheduled = isHabitScheduledOnDate(habit, cursor);

      if (isScheduled) {
        const logStatus = logsMap.get(cursor);

        if (cursor === referenceDateKey) {
          // Rule 6: An incomplete habit scheduled for today must not prematurely break current streak
          if (logStatus === "completed") {
            currentStreak++;
            if (!lastCompletedDate) lastCompletedDate = cursor;
          } else if (logStatus === "skipped") {
            // Rule 4: Explicit skip breaks the streak
            currentStreak = 0;
            break;
          }
          // If pending today, do nothing to currentStreak and continue backward
        } else {
          // Past scheduled day (cursor < referenceDateKey)
          if (logStatus === "completed") {
            currentStreak++;
            if (!lastCompletedDate) lastCompletedDate = cursor;
          } else {
            // Rule 4 & 5: Missed or skipped past scheduled day breaks current streak
            break;
          }
        }
      }
      // Rule 2: Unscheduled days do not break a streak, so simply continue backwards

      cursor = addDaysToDateKey(cursor, -1);
    }

    // 2. Calculate Longest Streak and Totals (Walking chronologically from startDateKey to referenceDateKey)
    let runningStreak = 0;
    let longestStreak = 0;
    let completedDays = 0;
    let skippedDays = 0;
    let missedDays = 0;
    let totalScheduledDays = 0;

    // Search upper bound is min(referenceDateKey, endDateKey)
    let endCursor = referenceDateKey;
    if (habit.endDateKey && compareDateKeys(habit.endDateKey, endCursor) < 0) {
      endCursor = habit.endDateKey;
    }

    let fwdCursor = habit.startDateKey;
    while (compareDateKeys(fwdCursor, endCursor) <= 0) {
      const isScheduled = isHabitScheduledOnDate(habit, fwdCursor);

      if (isScheduled) {
        totalScheduledDays++;
        const status = logsMap.get(fwdCursor);

        if (status === "completed") {
          completedDays++;
          runningStreak++;
          if (runningStreak > longestStreak) {
            longestStreak = runningStreak;
          }
          if (!lastCompletedDate || compareDateKeys(fwdCursor, lastCompletedDate) > 0) {
            lastCompletedDate = fwdCursor;
          }
        } else if (status === "skipped") {
          skippedDays++;
          runningStreak = 0;
        } else {
          // No log
          if (fwdCursor === referenceDateKey) {
            // Today pending does not reset running streak for today
          } else {
            // Past missed scheduled day
            missedDays++;
            runningStreak = 0;
          }
        }
      }

      fwdCursor = addDaysToDateKey(fwdCursor, 1);
    }

    // Longest streak must be at least currentStreak
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }

    // Completion percentage calculation
    const completionPercentage =
      totalScheduledDays > 0 ? Math.round((completedDays / totalScheduledDays) * 100) : 0;

    return {
      habitId: habit._id,
      totalScheduledDays,
      completedDays,
      skippedDays,
      missedDays,
      completionPercentage,
      currentStreak,
      longestStreak,
      lastCompletedDate,
    };
  }

  /**
   * Determine the status of a habit on a specific dateKey.
   */
  static getStatusOnDate(
    habit: {
      startDateKey: string;
      endDateKey?: string | null;
      schedule: any;
      daysOfWeek?: number[];
    },
    logsMap: Map<string, "completed" | "skipped" | "missed">,
    targetDateKey: string,
    referenceDateKey: string
  ): "completed" | "skipped" | "missed" | "pending" | "not_scheduled" | "future" {
    if (compareDateKeys(targetDateKey, referenceDateKey) > 0) {
      return "future";
    }

    const isScheduled = isHabitScheduledOnDate(habit, targetDateKey);
    if (!isScheduled) {
      return "not_scheduled";
    }

    const logStatus = logsMap.get(targetDateKey);
    if (logStatus) {
      return logStatus;
    }

    if (targetDateKey === referenceDateKey) {
      return "pending";
    }

    return "missed";
  }
}

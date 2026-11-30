import { connectToDatabase } from "@/server/db/mongodb";
import { TaskModel } from "@/server/models/Task";
import { HabitModel } from "@/server/models/Habit";
import { HabitLogModel } from "@/server/models/HabitLog";
import { FocusSessionModel } from "@/server/models/FocusSession";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "./memoryStore";
import {
  ITaskAnalytics,
  IHabitAnalytics,
  IFocusAnalytics,
  IHabitPerformanceItem,
  IHabitHeatmapItem,
} from "@/features/analytics/types/analytics.types";

export class AnalyticsRepository {
  /**
   * Raw aggregation of task statistics for the given date range and user.
   */
  static async getTaskAnalytics(
    userId: string,
    startDateUtc: Date,
    endDateUtc: Date,
    dateKeys: string[],
    todayKey: string
  ): Promise<ITaskAnalytics> {
    const db = await connectToDatabase();

    if (db) {
      const [
        createdCount,
        completedTasksDocs,
        remainingCount,
        inProgressCount,
        cancelledCount,
        overdueCount,
        priorityAgg,
        categoryAgg,
        createdTasksDocs,
      ] = await Promise.all([
        // 1. Created tasks in window
        TaskModel.countDocuments({
          userId,
          createdAt: { $gte: startDateUtc, $lte: endDateUtc },
        }),
        // 2. Completed tasks in window
        TaskModel.find({
          userId,
          status: "completed",
          completedAt: { $gte: startDateUtc, $lte: endDateUtc },
        })
          .select("_id priority category completedAt dueDateKey")
          .lean(),
        // 3. Remaining tasks (active and unfinished at end of window)
        TaskModel.countDocuments({
          userId,
          createdAt: { $lte: endDateUtc },
          status: { $nin: ["completed", "cancelled"] },
        }),
        // 4. In progress tasks
        TaskModel.countDocuments({
          userId,
          status: "in_progress",
          createdAt: { $lte: endDateUtc },
        }),
        // 5. Cancelled tasks in period
        TaskModel.countDocuments({
          userId,
          status: "cancelled",
          updatedAt: { $gte: startDateUtc, $lte: endDateUtc },
        }),
        // 6. Overdue tasks
        TaskModel.countDocuments({
          userId,
          status: { $in: ["todo", "in_progress", "pending"] },
          $or: [
            { dueDateKey: { $lt: todayKey } },
            { dueAt: { $lt: endDateUtc } },
          ],
        }),
        // 7. Priority distribution
        TaskModel.aggregate([
          {
            $match: {
              userId,
              $or: [
                { createdAt: { $gte: startDateUtc, $lte: endDateUtc } },
                { completedAt: { $gte: startDateUtc, $lte: endDateUtc } },
              ],
            },
          },
          { $group: { _id: "$priority", count: { $sum: 1 } } },
        ]),
        // 8. Category distribution
        TaskModel.aggregate([
          {
            $match: {
              userId,
              $or: [
                { createdAt: { $gte: startDateUtc, $lte: endDateUtc } },
                { completedAt: { $gte: startDateUtc, $lte: endDateUtc } },
              ],
            },
          },
          { $group: { _id: "$category", count: { $sum: 1 } } },
        ]),
        // 9. Created tasks daily distribution
        TaskModel.find({
          userId,
          createdAt: { $gte: startDateUtc, $lte: endDateUtc },
        })
          .select("createdAt")
          .lean(),
      ]);

      const completedCount = completedTasksDocs.length;

      const priorityMap: Record<string, number> = {
        low: 0,
        medium: 0,
        high: 0,
        urgent: 0,
      };
      priorityAgg.forEach((p) => {
        if (p._id) priorityMap[p._id] = p.count;
      });
      const priorityDistribution = Object.entries(priorityMap).map(([priority, count]) => ({
        priority,
        count,
      }));

      const categoryDistribution = categoryAgg.map((c) => ({
        category: c._id || "other",
        count: c.count,
      }));

      // Daily completions mapped to user dateKeys
      const dailyCompletedMap: Record<string, number> = {};
      const dailyCreatedMap: Record<string, number> = {};
      dateKeys.forEach((k) => {
        dailyCompletedMap[k] = 0;
        dailyCreatedMap[k] = 0;
      });

      completedTasksDocs.forEach((t) => {
        if (t.completedAt) {
          const compKey = new Date(t.completedAt).toISOString().split("T")[0];
          if (dailyCompletedMap[compKey] !== undefined) {
            dailyCompletedMap[compKey]++;
          }
        }
      });

      createdTasksDocs.forEach((t) => {
        const cKey = new Date(t.createdAt).toISOString().split("T")[0];
        if (dailyCreatedMap[cKey] !== undefined) {
          dailyCreatedMap[cKey]++;
        }
      });

      const dailyCompletions = dateKeys.map((k) => ({
        dateKey: k,
        completed: dailyCompletedMap[k] || 0,
        created: dailyCreatedMap[k] || 0,
      }));

      // Formula: completed / (completed + remaining)
      const denominator = completedCount + remainingCount;
      const completionRate = denominator > 0 ? Math.round((completedCount / denominator) * 100) : 0;

      return {
        createdCount,
        completedCount,
        remainingCount,
        overdueCount,
        inProgressCount,
        cancelledCount,
        completionRate,
        priorityDistribution,
        categoryDistribution,
        dailyCompletions,
      };
    }

    // In-memory fallback
    const userTasks = memoryDb.tasks.filter((t) => t.userId === userId);

    const createdTasks = userTasks.filter((t) => {
      const c = new Date(t.createdAt);
      return c >= startDateUtc && c <= endDateUtc;
    });

    const completedTasks = userTasks.filter((t) => {
      if (t.status !== "completed" || !t.completedAt) return false;
      const comp = new Date(t.completedAt);
      return comp >= startDateUtc && comp <= endDateUtc;
    });

    const remainingTasks = userTasks.filter((t) => {
      const c = new Date(t.createdAt);
      if (c > endDateUtc) return false;
      if (t.status === "cancelled") return false;
      if (t.status === "completed" && t.completedAt) {
        return new Date(t.completedAt) > endDateUtc;
      }
      return true;
    });

    const inProgressCount = userTasks.filter(
      (t) => t.status === "in_progress" && new Date(t.createdAt) <= endDateUtc
    ).length;

    const cancelledCount = userTasks.filter((t) => {
      if (t.status !== "cancelled") return false;
      const u = new Date(t.updatedAt);
      return u >= startDateUtc && u <= endDateUtc;
    }).length;

    const overdueCount = userTasks.filter((t) => {
      if (t.status === "completed" || t.status === "cancelled") return false;
      if (t.dueDateKey && t.dueDateKey < todayKey) return true;
      if (t.dueAt && new Date(t.dueAt) < endDateUtc) return true;
      return false;
    }).length;

    const priorityMap: Record<string, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
    const categoryMap: Record<string, number> = {};

    [...createdTasks, ...completedTasks].forEach((t) => {
      if (priorityMap[t.priority] !== undefined) priorityMap[t.priority]++;
      categoryMap[t.category] = (categoryMap[t.category] || 0) + 1;
    });

    const priorityDistribution = Object.entries(priorityMap).map(([priority, count]) => ({
      priority,
      count,
    }));
    const categoryDistribution = Object.entries(categoryMap).map(([category, count]) => ({
      category,
      count,
    }));

    const dailyCompletedMap: Record<string, number> = {};
    const dailyCreatedMap: Record<string, number> = {};
    dateKeys.forEach((k) => {
      dailyCompletedMap[k] = 0;
      dailyCreatedMap[k] = 0;
    });

    completedTasks.forEach((t) => {
      if (t.completedAt) {
        const k = new Date(t.completedAt).toISOString().split("T")[0];
        if (dailyCompletedMap[k] !== undefined) dailyCompletedMap[k]++;
      }
    });

    createdTasks.forEach((t) => {
      const k = new Date(t.createdAt).toISOString().split("T")[0];
      if (dailyCreatedMap[k] !== undefined) dailyCreatedMap[k]++;
    });

    const dailyCompletions = dateKeys.map((k) => ({
      dateKey: k,
      completed: dailyCompletedMap[k] || 0,
      created: dailyCreatedMap[k] || 0,
    }));

    const denom = completedTasks.length + remainingTasks.length;
    const completionRate = denom > 0 ? Math.round((completedTasks.length / denom) * 100) : 0;

    return {
      createdCount: createdTasks.length,
      completedCount: completedTasks.length,
      remainingCount: remainingTasks.length,
      overdueCount,
      inProgressCount,
      cancelledCount,
      completionRate,
      priorityDistribution,
      categoryDistribution,
      dailyCompletions,
    };
  }

  /**
   * Raw aggregation of habit consistency, scheduled vs completed days, streaks, and heatmap.
   */
  static async getHabitAnalytics(
    userId: string,
    dateKeys: string[],
    todayKey: string
  ): Promise<IHabitAnalytics> {
    const db = await connectToDatabase();

    let habits: any[] = [];
    let habitLogs: any[] = [];

    if (db) {
      [habits, habitLogs] = await Promise.all([
        HabitModel.find({ userId })
          .select("_id name category icon color streakCurrent streakBest startDateKey endDateKey schedule archivedAt")
          .lean(),
        HabitLogModel.find({
          userId,
          dateKey: { $in: dateKeys },
        })
          .select("habitId dateKey status")
          .lean(),
      ]);
    } else {
      habits = memoryDb.habits.filter((h) => h.userId === userId);
      habitLogs = memoryDb.habitLogs.filter(
        (l) => l.userId === userId && dateKeys.includes(l.dateKey)
      );
    }

    const logLookup = new Map<string, string>(); // key: `${habitId}_${dateKey}` -> status
    habitLogs.forEach((l) => {
      const hid = l.habitId ? l.habitId.toString() : l.habitId;
      logLookup.set(`${hid}_${l.dateKey}`, l.status);
    });

    let scheduledDaysCount = 0;
    let completedDaysCount = 0;
    let skippedDaysCount = 0;

    const habitPerformances: IHabitPerformanceItem[] = [];
    const heatmapDailyMap: Record<string, { completed: number; scheduled: number }> = {};
    dateKeys.forEach((k) => {
      heatmapDailyMap[k] = { completed: 0, scheduled: 0 };
    });

    const activeHabits = habits.filter((h) => !h.archivedAt);

    for (const habit of habits) {
      const hid = habit._id ? habit._id.toString() : habit.id;
      let habitScheduled = 0;
      let habitCompleted = 0;

      for (const dateKey of dateKeys) {
        // Must be on or after startDateKey
        if (dateKey < habit.startDateKey) continue;
        // Must be on or before endDateKey (if set)
        if (habit.endDateKey && dateKey > habit.endDateKey) continue;
        // Exclude future dates from scheduled requirement
        if (dateKey > todayKey) continue;

        // Check if scheduled on this day of week
        const [y, m, d] = dateKey.split("-").map(Number);
        const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

        let isScheduled = false;
        if (!habit.schedule || habit.schedule.type === "daily") {
          isScheduled = true;
        } else if (
          habit.schedule.type === "selected_days" &&
          Array.isArray(habit.schedule.daysOfWeek)
        ) {
          isScheduled = habit.schedule.daysOfWeek.includes(dayOfWeek);
        }

        if (isScheduled) {
          scheduledDaysCount++;
          habitScheduled++;
          heatmapDailyMap[dateKey].scheduled++;

          const logStatus = logLookup.get(`${hid}_${dateKey}`);
          if (logStatus === "completed") {
            completedDaysCount++;
            habitCompleted++;
            heatmapDailyMap[dateKey].completed++;
          } else if (logStatus === "skipped") {
            skippedDaysCount++;
          }
        }
      }

      const habitRate = habitScheduled > 0 ? Math.round((habitCompleted / habitScheduled) * 100) : 0;

      habitPerformances.push({
        habitId: hid,
        name: habit.name,
        category: habit.category || "Personal",
        icon: habit.icon || "Flame",
        color: habit.color || "#3b82f6",
        streakCurrent: habit.streakCurrent || 0,
        streakBest: habit.streakBest || 0,
        scheduledDays: habitScheduled,
        completedDays: habitCompleted,
        consistencyPercentage: habitRate,
      });
    }

    const missedDaysCount = Math.max(0, scheduledDaysCount - completedDaysCount - skippedDaysCount);
    const consistencyPercentage =
      scheduledDaysCount > 0 ? Math.round((completedDaysCount / scheduledDaysCount) * 100) : 0;

    const bestStreakOverall = habits.reduce(
      (max, h) => Math.max(max, h.streakBest || 0),
      0
    );
    const currentStreakOverall = habits.reduce(
      (max, h) => Math.max(max, h.streakCurrent || 0),
      0
    );

    // Sort performances
    habitPerformances.sort((a, b) => b.consistencyPercentage - a.consistencyPercentage);
    const bestPerformingHabits = habitPerformances.slice(0, 5);
    const habitsNeedingImprovement = [...habitPerformances]
      .reverse()
      .filter((h) => h.scheduledDays > 0 && h.consistencyPercentage < 80)
      .slice(0, 5);

    const heatmapData: IHabitHeatmapItem[] = dateKeys.map((k) => {
      const data = heatmapDailyMap[k];
      const rate = data.scheduled > 0 ? Math.round((data.completed / data.scheduled) * 100) : 0;
      return {
        dateKey: k,
        completed: data.completed,
        scheduled: data.scheduled,
        completionRate: rate,
      };
    });

    const weeklyTrend = dateKeys.map((k) => ({
      dateKey: k,
      consistency: heatmapDailyMap[k].scheduled > 0
        ? Math.round((heatmapDailyMap[k].completed / heatmapDailyMap[k].scheduled) * 100)
        : 0,
    }));

    return {
      activeHabitsCount: activeHabits.length,
      scheduledDaysCount,
      completedDaysCount,
      skippedDaysCount,
      missedDaysCount,
      consistencyPercentage,
      bestStreakOverall,
      currentStreakOverall,
      bestPerformingHabits,
      habitsNeedingImprovement,
      heatmapData,
      weeklyTrend,
    };
  }

  /**
   * Raw aggregation of focus session statistics, excluding breaks and skipped sessions.
   */
  static async getFocusAnalytics(
    userId: string,
    startDateUtc: Date,
    endDateUtc: Date,
    dateKeys: string[]
  ): Promise<IFocusAnalytics> {
    const db = await connectToDatabase();

    let sessions: any[] = [];

    if (db) {
      sessions = await FocusSessionModel.find({
        userId,
        startedAt: { $gte: startDateUtc, $lte: endDateUtc },
      })
        .select("mode status actualDurationSeconds accumulatedDurationSeconds startedAt completionType taskId taskTitle")
        .populate("taskId", "title")
        .lean();
    } else {
      sessions = memoryDb.focusSessions.filter((s) => {
        if (s.userId !== userId) return false;
        const d = new Date(s.startedAt);
        return d >= startDateUtc && d <= endDateUtc;
      });
    }

    let totalFocusSeconds = 0;
    let completedSessionsCount = 0;
    let naturallyCompletedCount = 0;
    let earlyCompletedCount = 0;
    let interruptedCount = 0;
    let skippedCount = 0;
    let longestSessionSeconds = 0;

    const dailyMap: Record<
      string,
      { focusSecs: number; completedCount: number; interruptedCount: number }
    > = {};
    dateKeys.forEach((k) => {
      dailyMap[k] = { focusSecs: 0, completedCount: 0, interruptedCount: 0 };
    });

    const taskMap = new Map<string, { taskId: string | null; taskTitle: string; seconds: number; sessionCount: number }>();
    const modeMap: Record<string, number> = {
      focus: 0,
      short_break: 0,
      long_break: 0,
    };

    for (const session of sessions) {
      const mode = session.mode || "focus";
      const status = session.status;
      const actualSeconds = session.actualDurationSeconds || session.accumulatedDurationSeconds || 0;

      // Track all modes for mode distribution
      if (modeMap[mode] !== undefined) {
        modeMap[mode] += actualSeconds;
      }

      // Mandatory Focus Calculation Rules:
      // Breaks and skipped sessions do NOT count as focus time
      if (mode !== "focus") continue;
      if (status === "skipped") {
        skippedCount++;
        continue;
      }

      const dateKey = new Date(session.startedAt).toISOString().split("T")[0];

      if (status === "completed") {
        completedSessionsCount++;
        totalFocusSeconds += actualSeconds;
        longestSessionSeconds = Math.max(longestSessionSeconds, actualSeconds);

        if (session.completionType === "early") {
          earlyCompletedCount++;
        } else {
          naturallyCompletedCount++;
        }

        if (dailyMap[dateKey]) {
          dailyMap[dateKey].focusSecs += actualSeconds;
          dailyMap[dateKey].completedCount++;
        }

        // Task breakdown
        const tId = session.taskId?._id ? session.taskId._id.toString() : session.taskId ? session.taskId.toString() : null;
        const tTitle = session.taskId?.title || session.taskTitle || "Unlinked Focus";
        const taskKey = tId || "unlinked";

        const existingTask = taskMap.get(taskKey) || {
          taskId: tId,
          taskTitle: tTitle,
          seconds: 0,
          sessionCount: 0,
        };
        existingTask.seconds += actualSeconds;
        existingTask.sessionCount++;
        taskMap.set(taskKey, existingTask);
      } else if (status === "interrupted") {
        interruptedCount++;
        totalFocusSeconds += actualSeconds; // contributes actual elapsed work time

        if (dailyMap[dateKey]) {
          dailyMap[dateKey].focusSecs += actualSeconds;
          dailyMap[dateKey].interruptedCount++;
        }
      }
    }

    const totalFocusMinutes = Math.round(totalFocusSeconds / 60);
    const validSessionsForAverage = completedSessionsCount + interruptedCount;
    const averageDurationMinutes =
      validSessionsForAverage > 0
        ? Math.round(totalFocusMinutes / validSessionsForAverage)
        : 0;

    const longestSessionMinutes = Math.round(longestSessionSeconds / 60);

    const dailyTrends = dateKeys.map((k) => ({
      dateKey: k,
      focusMinutes: Math.round(dailyMap[k].focusSecs / 60),
      completedCount: dailyMap[k].completedCount,
      interruptedCount: dailyMap[k].interruptedCount,
    }));

    const taskDistribution = Array.from(taskMap.values())
      .map((t) => ({
        taskId: t.taskId,
        taskTitle: t.taskTitle,
        minutes: Math.round(t.seconds / 60),
        sessionCount: t.sessionCount,
      }))
      .sort((a, b) => b.minutes - a.minutes);

    const modeDistribution = Object.entries(modeMap).map(([mode, seconds]) => ({
      mode,
      minutes: Math.round(seconds / 60),
    }));

    return {
      totalFocusMinutes,
      completedSessionsCount,
      naturallyCompletedCount,
      earlyCompletedCount,
      interruptedCount,
      skippedCount,
      averageDurationMinutes,
      longestSessionMinutes,
      dailyTrends,
      taskDistribution,
      modeDistribution,
    };
  }

  /**
   * Retrieves user preferences, notably timezone and daily focus goal.
   */
  static async getUserFocusGoalMinutes(userId: string): Promise<number> {
    const db = await connectToDatabase();
    if (db) {
      const user = await UserModel.findOne({ userId }).select("focusSettings").lean();
      return user?.focusSettings?.dailyFocusGoalMinutes || 100;
    }
    const memUser = memoryDb.users.find((u) => u.userId === userId);
    return memUser?.focusSettings?.dailyFocusGoalMinutes || 100;
  }
}

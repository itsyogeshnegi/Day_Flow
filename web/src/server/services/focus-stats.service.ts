import { connectToDatabase } from "@/server/db/mongodb";
import { FocusSessionModel } from "@/server/models/FocusSession";
import { memoryDb } from "../repositories/memoryStore";
import { FocusSessionRepository } from "../repositories/focus-session.repository";
import { FocusSessionService } from "./focus-session.service";
import { IFocusStats } from "@/types";

export class FocusStatsService {
  /**
   * Calculates comprehensive focus statistics for the user.
   */
  static async getFocusStats(userId: string): Promise<IFocusStats> {
    const db = await connectToDatabase();
    const cycleInfo = await FocusSessionService.getCycleInfo(userId);

    // Calculate today's date range (midnight to midnight local / UTC)
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    // 7 days ago boundary
    const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000);

    if (db) {
      // 1. All focus sessions today (excluding breaks)
      const todaySessions = await FocusSessionModel.find({
        userId,
        mode: "focus",
        startedAt: { $gte: startOfToday, $lte: endOfToday },
      }).lean().exec();

      let totalFocusTimeTodaySeconds = 0;
      let completedFocusSessionsToday = 0;
      let interruptedSessionsToday = 0;

      for (const s of todaySessions) {
        if (s.status === "completed" || s.status === "interrupted") {
          totalFocusTimeTodaySeconds += s.actualDurationSeconds || 0;
        }
        if (s.status === "completed") {
          completedFocusSessionsToday += 1;
        } else if (s.status === "interrupted") {
          interruptedSessionsToday += 1;
        }
      }

      // 2. All-time completed focus sessions for averages and max
      const allCompletedFocus = await FocusSessionModel.find({
        userId,
        mode: "focus",
        status: "completed",
      }).lean().exec();

      let sumAllCompletedSeconds = 0;
      let longestFocusSeconds = 0;

      for (const s of allCompletedFocus) {
        const dur = s.actualDurationSeconds || 0;
        sumAllCompletedSeconds += dur;
        if (dur > longestFocusSeconds) {
          longestFocusSeconds = dur;
        }
      }

      const avgCompletedSeconds = allCompletedFocus.length > 0
        ? Math.round(sumAllCompletedSeconds / allCompletedFocus.length)
        : 0;

      // 3. Task linked sessions count (mode === focus, taskId exists)
      const taskLinkedSessionsCount = await FocusSessionModel.countDocuments({
        userId,
        mode: "focus",
        taskId: { $ne: null },
      });

      // 4. Recent 7-day daily activity
      const recentSessions = await FocusSessionModel.find({
        userId,
        mode: "focus",
        status: { $in: ["completed", "interrupted"] },
        startedAt: { $gte: sevenDaysAgo, $lte: endOfToday },
      }).lean().exec();

      const dailyMap = new Map<string, { seconds: number; count: number }>();
      for (let i = 0; i < 7; i++) {
        const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().split("T")[0];
        dailyMap.set(key, { seconds: 0, count: 0 });
      }

      for (const s of recentSessions) {
        const d = s.startedAt instanceof Date ? s.startedAt : new Date(s.startedAt);
        const key = d.toISOString().split("T")[0];
        if (dailyMap.has(key)) {
          const item = dailyMap.get(key)!;
          item.seconds += s.actualDurationSeconds || 0;
          if (s.status === "completed") {
            item.count += 1;
          }
        }
      }

      const recentActivity = Array.from(dailyMap.entries()).map(([date, val]) => ({
        date,
        focusMinutes: Math.round(val.seconds / 60),
        sessionsCount: val.count,
      }));

      return {
        totalFocusTimeTodayMinutes: Math.round(totalFocusTimeTodaySeconds / 60),
        totalFocusTimeTodaySeconds,
        completedFocusSessionsToday,
        interruptedSessionsToday,
        averageCompletedDurationMinutes: Math.round(avgCompletedSeconds / 60),
        longestFocusSessionMinutes: Math.round(longestFocusSeconds / 60),
        taskLinkedSessionsCount,
        cycleInfo,
        recentActivity,
      };
    }

    // In-memory fallback
    const memFocusSessions = memoryDb.focusSessions.filter(
      (s) => s.userId === userId && s.mode === "focus"
    );

    let totalFocusTimeTodaySeconds = 0;
    let completedFocusSessionsToday = 0;
    let interruptedSessionsToday = 0;

    for (const s of memFocusSessions) {
      const started = new Date(s.startedAt).getTime();
      if (started >= startOfToday.getTime() && started <= endOfToday.getTime()) {
        if (s.status === "completed" || s.status === "interrupted") {
          totalFocusTimeTodaySeconds += s.actualDurationSeconds || 0;
        }
        if (s.status === "completed") {
          completedFocusSessionsToday += 1;
        } else if (s.status === "interrupted") {
          interruptedSessionsToday += 1;
        }
      }
    }

    const allCompletedFocus = memFocusSessions.filter((s) => s.status === "completed");
    let sumAllCompletedSeconds = 0;
    let longestFocusSeconds = 0;

    for (const s of allCompletedFocus) {
      const dur = s.actualDurationSeconds || 0;
      sumAllCompletedSeconds += dur;
      if (dur > longestFocusSeconds) {
        longestFocusSeconds = dur;
      }
    }

    const avgCompletedSeconds = allCompletedFocus.length > 0
      ? Math.round(sumAllCompletedSeconds / allCompletedFocus.length)
      : 0;

    const taskLinkedSessionsCount = memFocusSessions.filter((s) => !!s.taskId).length;

    const dailyMap = new Map<string, { seconds: number; count: number }>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split("T")[0];
      dailyMap.set(key, { seconds: 0, count: 0 });
    }

    for (const s of memFocusSessions) {
      if (s.status === "completed" || s.status === "interrupted") {
        const d = new Date(s.startedAt);
        const key = d.toISOString().split("T")[0];
        if (dailyMap.has(key)) {
          const item = dailyMap.get(key)!;
          item.seconds += s.actualDurationSeconds || 0;
          if (s.status === "completed") {
            item.count += 1;
          }
        }
      }
    }

    const recentActivity = Array.from(dailyMap.entries()).map(([date, val]) => ({
      date,
      focusMinutes: Math.round(val.seconds / 60),
      sessionsCount: val.count,
    }));

    return {
      totalFocusTimeTodayMinutes: Math.round(totalFocusTimeTodaySeconds / 60),
      totalFocusTimeTodaySeconds,
      completedFocusSessionsToday,
      interruptedSessionsToday,
      averageCompletedDurationMinutes: Math.round(avgCompletedSeconds / 60),
      longestFocusSessionMinutes: Math.round(longestFocusSeconds / 60),
      taskLinkedSessionsCount,
      cycleInfo,
      recentActivity,
    };
  }
}

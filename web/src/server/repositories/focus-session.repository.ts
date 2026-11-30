import { connectToDatabase } from "@/server/db/mongodb";
import { FocusSessionModel, IFocusSessionDocument } from "@/server/models/FocusSession";
import { UserModel } from "@/server/models/User";
import { TaskModel } from "@/server/models/Task";
import { memoryDb } from "./memoryStore";
import { IFocusSession, IFocusSettings, FocusMode, FocusStatus, TaskPriority, TaskCategory } from "@/types";
import { FocusTimerService } from "../services/focus-timer.service";
import { StartFocusSessionInput, FocusQueryInput } from "../validators/focus.validator";

export const DEFAULT_FOCUS_SETTINGS: IFocusSettings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  soundEnabled: true,
  notificationEnabled: true,
};

function docToFocusSession(d: any): IFocusSession {
  return {
    _id: d._id ? d._id.toString() : d.id,
    userId: d.userId,
    taskId: d.taskId ? d.taskId.toString() : null,
    taskTitle: d.taskTitle || null,
    taskPriority: d.taskPriority || undefined,
    taskCategory: d.taskCategory || undefined,
    mode: d.mode as FocusMode,
    status: d.status as FocusStatus,
    plannedDurationSeconds: d.plannedDurationSeconds,
    remainingSeconds: d.remainingSeconds,
    actualDurationSeconds: d.actualDurationSeconds,
    accumulatedDurationSeconds: d.accumulatedDurationSeconds || d.actualDurationSeconds || 0,
    startedAt: d.startedAt instanceof Date ? d.startedAt.toISOString() : d.startedAt,
    currentRunStartedAt: d.currentRunStartedAt
      ? d.currentRunStartedAt instanceof Date
        ? d.currentRunStartedAt.toISOString()
        : d.currentRunStartedAt
      : null,
    endsAt: d.endsAt
      ? d.endsAt instanceof Date
        ? d.endsAt.toISOString()
        : d.endsAt
      : null,
    pausedAt: d.pausedAt
      ? d.pausedAt instanceof Date
        ? d.pausedAt.toISOString()
        : d.pausedAt
      : null,
    completedAt: d.completedAt
      ? d.completedAt instanceof Date
        ? d.completedAt.toISOString()
        : d.completedAt
      : null,
    endedAt: d.endedAt
      ? d.endedAt instanceof Date
        ? d.endedAt.toISOString()
        : d.endedAt
      : null,
    cycleNumber: d.cycleNumber || 1,
    sequenceInCycle: d.sequenceInCycle || 1,
    completionType: d.completionType || null,
    notes: d.notes || "",
    createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : d.createdAt,
    updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : d.updatedAt,
  };
}

export class FocusSessionRepository {
  /**
   * Finds the currently active (running or paused) session for a user.
   * If a running session has expired in the background, automatically reconciles it to completed.
   */
  static async findActiveSession(userId: string): Promise<IFocusSession | null> {
    const db = await connectToDatabase();
    const now = new Date();

    if (db) {
      const doc = await FocusSessionModel.findOne({
        userId,
        status: { $in: ["running", "paused"] },
      }).exec();

      if (!doc) {
        return null;
      }

      // Check if running session expired while inactive
      if (doc.status === "running" && FocusTimerService.isSessionExpired(doc, now)) {
        FocusTimerService.reconcileIfExpired(doc, now);
        await doc.save();
        return null; // session is now completed, no active session
      }

      const session = docToFocusSession(doc.toObject());
      if (session.taskId) {
        const task = await TaskModel.findOne({ _id: session.taskId, userId }).lean().exec();
        if (task) {
          session.taskTitle = task.title;
          session.taskPriority = task.priority as TaskPriority;
          session.taskCategory = task.category as TaskCategory;
        }
      }
      return session;
    }

    // In-memory fallback
    const memSession = memoryDb.focusSessions.find(
      (s) => s.userId === userId && (s.status === "running" || s.status === "paused")
    );

    if (!memSession) {
      return null;
    }

    if (memSession.status === "running" && FocusTimerService.isSessionExpired(memSession, now)) {
      FocusTimerService.reconcileIfExpired(memSession, now);
      return null;
    }

    if (memSession.taskId) {
      const task = memoryDb.tasks.find((t) => t._id === memSession.taskId && t.userId === userId);
      if (task) {
        memSession.taskTitle = task.title;
        memSession.taskPriority = task.priority;
        memSession.taskCategory = task.category;
      }
    }

    return { ...memSession };
  }

  /**
   * Finds a session by ID and userId.
   */
  static async findById(id: string, userId: string): Promise<IFocusSession | null> {
    const db = await connectToDatabase();
    const now = new Date();

    if (db) {
      const doc = await FocusSessionModel.findOne({ _id: id, userId }).exec();
      if (!doc) return null;

      if (doc.status === "running" && FocusTimerService.isSessionExpired(doc, now)) {
        FocusTimerService.reconcileIfExpired(doc, now);
        await doc.save();
      }

      const session = docToFocusSession(doc.toObject());
      if (session.taskId) {
        const task = await TaskModel.findOne({ _id: session.taskId, userId }).lean().exec();
        if (task) {
          session.taskTitle = task.title;
          session.taskPriority = task.priority as TaskPriority;
          session.taskCategory = task.category as TaskCategory;
        }
      }
      return session;
    }

    const mem = memoryDb.focusSessions.find((s) => s._id === id && s.userId === userId);
    if (!mem) return null;

    if (mem.status === "running" && FocusTimerService.isSessionExpired(mem, now)) {
      FocusTimerService.reconcileIfExpired(mem, now);
    }

    if (mem.taskId) {
      const task = memoryDb.tasks.find((t) => t._id === mem.taskId && t.userId === userId);
      if (task) {
        mem.taskTitle = task.title;
        mem.taskPriority = task.priority;
        mem.taskCategory = task.category;
      }
    }

    return { ...mem };
  }

  /**
   * Starts a new focus or break session.
   * Enforces strictly:
   * 1. Only ONE active or paused session at a time (returns 409 Conflict if active).
   * 2. Verifies task ownership before linking.
   * 3. Calculates cycle number and sequence in cycle.
   */
  static async createSession(
    userId: string,
    input: StartFocusSessionInput
  ): Promise<IFocusSession> {
    const active = await this.findActiveSession(userId);
    if (active) {
      const err = new Error("An active or paused focus session already exists. Complete or cancel it first.");
      (err as any).statusCode = 409;
      (err as any).code = "CONFLICT";
      throw err;
    }

    const db = await connectToDatabase();
    let linkedTask: { title: string; priority: TaskPriority; category: TaskCategory } | null = null;

    if (input.taskId) {
      if (db) {
        const task = await TaskModel.findOne({ _id: input.taskId, userId }).lean().exec();
        if (!task) {
          const err = new Error("Linked task was not found or belongs to another user.");
          (err as any).statusCode = 404;
          throw err;
        }
        linkedTask = {
          title: task.title,
          priority: task.priority as TaskPriority,
          category: task.category as TaskCategory,
        };
      } else {
        const task = memoryDb.tasks.find((t) => t._id === input.taskId && t.userId === userId);
        if (!task) {
          const err = new Error("Linked task was not found or belongs to another user.");
          (err as any).statusCode = 404;
          throw err;
        }
        linkedTask = {
          title: task.title,
          priority: task.priority,
          category: task.category,
        };
      }
    }

    // Determine planned duration
    const settings = await this.getUserFocusSettings(userId);
    let plannedDurationSeconds = input.plannedDurationSeconds;
    if (!plannedDurationSeconds) {
      if (input.durationMinutes) {
        plannedDurationSeconds = input.durationMinutes * 60;
      } else {
        if (input.mode === "focus") {
          plannedDurationSeconds = settings.focusDuration * 60;
        } else if (input.mode === "short_break") {
          plannedDurationSeconds = settings.shortBreakDuration * 60;
        } else {
          plannedDurationSeconds = settings.longBreakDuration * 60;
        }
      }
    }

    // Calculate cycle progression
    let cycleNumber = 1;
    let sequenceInCycle = 1;

    if (db) {
      const lastCompleted = await FocusSessionModel.findOne({
        userId,
        status: { $in: ["completed", "skipped"] },
      })
        .sort({ completedAt: -1, createdAt: -1 })
        .lean()
        .exec();

      if (lastCompleted) {
        const cycleCalc = FocusTimerService.determineNextCycleState(
          lastCompleted.mode as FocusMode,
          lastCompleted.cycleNumber || 1,
          lastCompleted.sequenceInCycle || 1,
          settings.longBreakInterval
        );
        cycleNumber = cycleCalc.nextCycleNumber;
        sequenceInCycle = cycleCalc.nextSequenceInCycle;
      }
    } else {
      const lastCompleted = [...memoryDb.focusSessions]
        .filter((s) => s.userId === userId && (s.status === "completed" || s.status === "skipped"))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

      if (lastCompleted) {
        const cycleCalc = FocusTimerService.determineNextCycleState(
          lastCompleted.mode,
          lastCompleted.cycleNumber || 1,
          lastCompleted.sequenceInCycle || 1,
          settings.longBreakInterval
        );
        cycleNumber = cycleCalc.nextCycleNumber;
        sequenceInCycle = cycleCalc.nextSequenceInCycle;
      }
    }

    const now = new Date();
    const endsAt = new Date(now.getTime() + plannedDurationSeconds * 1000);

    if (db) {
      const doc = await FocusSessionModel.create({
        userId,
        taskId: input.taskId || null,
        mode: input.mode,
        status: "running",
        plannedDurationSeconds,
        remainingSeconds: plannedDurationSeconds,
        actualDurationSeconds: 0,
        startedAt: now,
        currentRunStartedAt: now,
        endsAt,
        pausedAt: null,
        completedAt: null,
        cycleNumber,
        sequenceInCycle,
        notes: input.notes || "",
      });

      const session = docToFocusSession(doc.toObject());
      if (linkedTask) {
        session.taskTitle = linkedTask.title;
        session.taskPriority = linkedTask.priority;
        session.taskCategory = linkedTask.category;
      }
      return session;
    }

    const memSession: IFocusSession = {
      _id: `focus_${Date.now()}`,
      userId,
      taskId: input.taskId || null,
      taskTitle: linkedTask?.title || null,
      taskPriority: linkedTask?.priority,
      taskCategory: linkedTask?.category,
      mode: input.mode,
      status: "running",
      plannedDurationSeconds,
      remainingSeconds: plannedDurationSeconds,
      actualDurationSeconds: 0,
      startedAt: now.toISOString(),
      currentRunStartedAt: now.toISOString(),
      endsAt: endsAt.toISOString(),
      pausedAt: null,
      completedAt: null,
      endedAt: null,
      cycleNumber,
      sequenceInCycle,
      notes: input.notes || "",
      createdAt: now.toISOString(),
    };

    memoryDb.focusSessions.unshift(memSession);
    return { ...memSession };
  }

  /**
   * Updates an existing session document (pause, resume, complete, etc.).
   */
  static async updateSession(
    id: string,
    userId: string,
    update: Partial<IFocusSessionDocument>
  ): Promise<IFocusSession> {
    const db = await connectToDatabase();

    if (db) {
      const doc = await FocusSessionModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: update },
        { new: true }
      ).exec();

      if (!doc) {
        const err = new Error("Session not found");
        (err as any).statusCode = 404;
        throw err;
      }

      const session = docToFocusSession(doc.toObject());
      if (session.taskId) {
        const task = await TaskModel.findOne({ _id: session.taskId, userId }).lean().exec();
        if (task) {
          session.taskTitle = task.title;
          session.taskPriority = task.priority as TaskPriority;
          session.taskCategory = task.category as TaskCategory;
        }
      }
      return session;
    }

    const idx = memoryDb.focusSessions.findIndex((s) => s._id === id && s.userId === userId);
    if (idx === -1) {
      const err = new Error("Session not found");
      (err as any).statusCode = 404;
      throw err;
    }

    const existing = memoryDb.focusSessions[idx];
    const updated: IFocusSession = {
      ...existing,
      ...update,
      _id: existing._id,
      userId: existing.userId,
      taskId: update.taskId ? update.taskId.toString() : (update.taskId === null ? null : existing.taskId),
      mode: (update.mode as FocusMode) || existing.mode,
      status: (update.status as FocusStatus) || existing.status,
      plannedDurationSeconds: update.plannedDurationSeconds !== undefined ? update.plannedDurationSeconds : existing.plannedDurationSeconds,
      remainingSeconds: update.remainingSeconds !== undefined ? update.remainingSeconds : existing.remainingSeconds,
      actualDurationSeconds: update.actualDurationSeconds !== undefined ? update.actualDurationSeconds : existing.actualDurationSeconds,
      startedAt: update.startedAt instanceof Date ? update.startedAt.toISOString() : (update.startedAt || existing.startedAt),
      currentRunStartedAt: update.currentRunStartedAt instanceof Date
        ? update.currentRunStartedAt.toISOString()
        : update.currentRunStartedAt !== undefined
        ? (update.currentRunStartedAt as any)
        : existing.currentRunStartedAt,
      endsAt: update.endsAt instanceof Date
        ? update.endsAt.toISOString()
        : update.endsAt !== undefined
        ? (update.endsAt as any)
        : existing.endsAt,
      pausedAt: update.pausedAt instanceof Date
        ? update.pausedAt.toISOString()
        : update.pausedAt !== undefined
        ? (update.pausedAt as any)
        : existing.pausedAt,
      completedAt: update.completedAt instanceof Date
        ? update.completedAt.toISOString()
        : update.completedAt !== undefined
        ? (update.completedAt as any)
        : existing.completedAt,
      endedAt: update.endedAt instanceof Date
        ? update.endedAt.toISOString()
        : update.endedAt !== undefined
        ? (update.endedAt as any)
        : existing.endedAt,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    memoryDb.focusSessions[idx] = updated;
    return { ...updated };
  }

  /**
   * Queries session history with filtering and pagination or simple limit.
   */
  static async findSessions(userId: string, limit: number): Promise<IFocusSession[]>;
  static async findSessions(
    userId: string,
    filter?: FocusQueryInput
  ): Promise<{ sessions: IFocusSession[]; total: number; page: number; limit: number }>;
  static async findSessions(
    userId: string,
    filterOrLimit?: FocusQueryInput | number
  ): Promise<any> {
    const isLimitOnly = typeof filterOrLimit === "number";
    const filter: FocusQueryInput = isLimitOnly
      ? { limit: filterOrLimit, page: 1 }
      : (filterOrLimit || { limit: 20, page: 1 });

    const db = await connectToDatabase();
    const query: any = { userId };

    if (filter.mode) query.mode = filter.mode;
    if (filter.status) query.status = filter.status;
    if (filter.taskId) query.taskId = filter.taskId;
    if (filter.startDate || filter.endDate) {
      query.startedAt = {};
      if (filter.startDate) query.startedAt.$gte = new Date(filter.startDate);
      if (filter.endDate) query.startedAt.$lte = new Date(filter.endDate);
    }

    const page = filter.page || 1;
    const limit = filter.limit || 20;
    const skip = (page - 1) * limit;

    if (db) {
      const [total, docs] = await Promise.all([
        FocusSessionModel.countDocuments(query),
        FocusSessionModel.find(query)
          .sort({ startedAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
      ]);

      const taskIds = Array.from(new Set(docs.map((d: any) => d.taskId).filter(Boolean)));
      const tasks = await TaskModel.find({ _id: { $in: taskIds }, userId }).lean().exec();
      const taskMap = new Map(tasks.map((t: any) => [t._id.toString(), t]));

      const sessions = docs.map((d: any) => {
        const s = docToFocusSession(d);
        if (s.taskId && taskMap.has(s.taskId)) {
          const t = taskMap.get(s.taskId);
          s.taskTitle = t.title;
          s.taskPriority = t.priority;
          s.taskCategory = t.category;
        }
        return s;
      });

      if (isLimitOnly) {
        return sessions;
      }
      return { sessions, total, page, limit };
    }

    // In-memory
    let list = memoryDb.focusSessions.filter((s) => s.userId === userId);
    if (filter.mode) list = list.filter((s) => s.mode === filter.mode);
    if (filter.status) list = list.filter((s) => s.status === filter.status);
    if (filter.taskId) list = list.filter((s) => s.taskId === filter.taskId);
    if (filter.startDate) {
      const startMs = new Date(filter.startDate).getTime();
      list = list.filter((s) => new Date(s.startedAt).getTime() >= startMs);
    }
    if (filter.endDate) {
      const endMs = new Date(filter.endDate).getTime();
      list = list.filter((s) => new Date(s.startedAt).getTime() <= endMs);
    }

    list.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
    const total = list.length;
    const paginated = list.slice(skip, skip + limit);

    paginated.forEach((s) => {
      if (s.taskId) {
        const task = memoryDb.tasks.find((t) => t._id === s.taskId && t.userId === userId);
        if (task) {
          s.taskTitle = task.title;
          s.taskPriority = task.priority;
          s.taskCategory = task.category;
        }
      }
    });

    const sessions = paginated.map((s) => ({ ...s }));
    if (isLimitOnly) {
      return sessions;
    }
    return { sessions, total, page, limit };
  }

  /**
   * Retrieves focus settings for a user.
   */
  static async getUserFocusSettings(userId: string): Promise<IFocusSettings> {
    const db = await connectToDatabase();
    if (db) {
      const user = await UserModel.findOne({ userId }).lean().exec();
      if (user?.focusSettings) {
        return {
          focusDuration: user.focusSettings.focusDuration ?? DEFAULT_FOCUS_SETTINGS.focusDuration,
          shortBreakDuration: user.focusSettings.shortBreakDuration ?? DEFAULT_FOCUS_SETTINGS.shortBreakDuration,
          longBreakDuration: user.focusSettings.longBreakDuration ?? DEFAULT_FOCUS_SETTINGS.longBreakDuration,
          longBreakInterval: user.focusSettings.longBreakInterval ?? DEFAULT_FOCUS_SETTINGS.longBreakInterval,
          autoStartBreaks: user.focusSettings.autoStartBreaks ?? DEFAULT_FOCUS_SETTINGS.autoStartBreaks,
          autoStartFocus: user.focusSettings.autoStartFocus ?? DEFAULT_FOCUS_SETTINGS.autoStartFocus,
          soundEnabled: user.focusSettings.soundEnabled ?? DEFAULT_FOCUS_SETTINGS.soundEnabled,
          notificationEnabled: user.focusSettings.notificationEnabled ?? DEFAULT_FOCUS_SETTINGS.notificationEnabled,
        };
      }
      return { ...DEFAULT_FOCUS_SETTINGS };
    }

    const memUser = memoryDb.users.find((u) => u.userId === userId);
    return memUser?.focusSettings ? { ...memUser.focusSettings } : { ...DEFAULT_FOCUS_SETTINGS };
  }

  /**
   * Updates focus settings for a user.
   */
  static async updateUserFocusSettings(
    userId: string,
    settings: Partial<IFocusSettings>
  ): Promise<IFocusSettings> {
    const current = await this.getUserFocusSettings(userId);
    const updated: IFocusSettings = {
      ...current,
      ...settings,
    };

    const db = await connectToDatabase();
    if (db) {
      await UserModel.findOneAndUpdate(
        { userId },
        { $set: { focusSettings: updated } },
        { upsert: true, new: true }
      ).exec();
      return updated;
    }

    const memUser = memoryDb.users.find((u) => u.userId === userId);
    if (memUser) {
      memUser.focusSettings = updated;
    }
    return updated;
  }
}

// Backwards-compatible alias for existing code
export const FocusRepository = FocusSessionRepository;

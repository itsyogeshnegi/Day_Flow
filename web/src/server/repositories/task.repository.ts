import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { TaskModel, ITaskDocument } from "@/server/models/Task";
import { memoryDb } from "./memoryStore";
import { escapeRegex } from "@/server/utils/crypto";
import { ITask, ITaskSummary, IPaginationMeta, ISubtask } from "@/types";
import {
  TaskQueryParams,
  CreateTaskInput,
  UpdateTaskInput,
  SubtaskUpdateInput,
} from "../validators/task.validator";

export function getTodayDateKey(timezone = "Asia/Kolkata"): string {
  return toDateKeyInTimezone(new Date(), timezone);
}

export function toDateKeyInTimezone(
  dateInput: Date | string | null | undefined,
  timezone = "Asia/Kolkata"
): string {
  if (!dateInput) return "";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    return d.toISOString().split("T")[0];
  }
}

function getTimezoneUtcBounds(dateKey: string, timezone = "Asia/Kolkata"): { start: Date; end: Date } {
  const approxStart = new Date(`${dateKey}T00:00:00.000Z`);
  const approxEnd = new Date(`${dateKey}T23:59:59.999Z`);
  try {
    // Compute timezone offset in minutes relative to UTC for the given date
    const utcStr = approxStart.toLocaleString("en-US", { timeZone: "UTC" });
    const tzStr = approxStart.toLocaleString("en-US", { timeZone: timezone });
    const offsetMs = new Date(tzStr).getTime() - new Date(utcStr).getTime();
    return {
      start: new Date(approxStart.getTime() - offsetMs),
      end: new Date(approxEnd.getTime() - offsetMs),
    };
  } catch {
    return { start: approxStart, end: approxEnd };
  }
}

function isTaskForToday(task: any, todayKey: string, timezone = "Asia/Kolkata"): boolean {
  const taskKey = task.dueDateKey || (task.dueAt ? toDateKeyInTimezone(task.dueAt, timezone) : null);
  if (taskKey) {
    return taskKey === todayKey;
  }

  // Undated tasks: include active tasks, tasks created today, or tasks completed today
  const status = task.status === "pending" ? "todo" : task.status;
  if (status === "todo" || status === "in_progress") {
    return true;
  }
  if (task.createdAt && toDateKeyInTimezone(task.createdAt, timezone) === todayKey) {
    return true;
  }
  if (task.completedAt && toDateKeyInTimezone(task.completedAt, timezone) === todayKey) {
    return true;
  }
  return false;
}

function normalizeDoc(doc: any): ITask {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    title: doc.title,
    description: doc.description || "",
    status: doc.status === "pending" ? "todo" : doc.status,
    priority: doc.priority,
    category: doc.category || "work",
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    dueDateKey: doc.dueDateKey || (doc.dueAt ? new Date(doc.dueAt).toISOString().split("T")[0] : null),
    dueAt: doc.dueAt ? new Date(doc.dueAt).toISOString() : null,
    scheduledStartAt: doc.scheduledStartAt ? new Date(doc.scheduledStartAt).toISOString() : null,
    scheduledEndAt: doc.scheduledEndAt ? new Date(doc.scheduledEndAt).toISOString() : null,
    completedAt: doc.completedAt ? new Date(doc.completedAt).toISOString() : null,
    subtasks: Array.isArray(doc.subtasks)
      ? doc.subtasks.map((s: any) => ({
          _id: s._id ? s._id.toString() : `sub_${Date.now()}`,
          title: s.title,
          isCompleted: !!s.isCompleted,
          completedAt: s.completedAt ? new Date(s.completedAt).toISOString() : null,
        }))
      : [],
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export interface TaskListResult {
  tasks: ITask[];
  pagination: IPaginationMeta;
}

export class TaskRepository {
  static async findTasks(userId: string, filters: TaskQueryParams): Promise<TaskListResult> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;
    const timezone = filters.timezone || "Asia/Kolkata";
    const todayKey = getTodayDateKey(timezone);

    const db = await connectToDatabase();
    if (db) {
      const query: any = { userId };
      const andConditions: any[] = [];
      const todayBounds = getTimezoneUtcBounds(todayKey, timezone);

      // Status filter
      if (filters.status && filters.status !== "all") {
        if (filters.status === "todo") {
          query.status = { $in: ["todo", "pending"] };
        } else {
          query.status = filters.status;
        }
      }

      // Priority filter
      if (filters.priority && filters.priority !== "all") {
        query.priority = filters.priority;
      }

      // Category filter
      if (filters.category && filters.category !== "all") {
        query.category = filters.category;
      }

      // Tag filter
      if (filters.tag) {
        query.tags = filters.tag;
      }

      // Search filter
      if (filters.search) {
        const regex = { $regex: escapeRegex(filters.search), $options: "i" };
        andConditions.push({ $or: [{ title: regex }, { description: regex }, { tags: regex }] });
      }

      // Custom date range filter
      if (filters.from || filters.to) {
        query.dueDateKey = {};
        if (filters.from) query.dueDateKey.$gte = filters.from;
        if (filters.to) query.dueDateKey.$lte = filters.to;
      }

      // View presets
      if (filters.view) {
        switch (filters.view) {
          case "today":
            andConditions.push({
              $or: [
                { dueDateKey: todayKey },
                { dueAt: { $gte: todayBounds.start, $lte: todayBounds.end } },
                {
                  dueDateKey: null,
                  dueAt: null,
                  $or: [
                    { status: { $in: ["todo", "in_progress", "pending"] } },
                    { createdAt: { $gte: todayBounds.start, $lte: todayBounds.end } },
                    { completedAt: { $gte: todayBounds.start, $lte: todayBounds.end } },
                  ],
                },
              ],
            });
            break;
          case "upcoming":
            query.status = { $nin: ["completed", "cancelled"] };
            andConditions.push({
              $or: [
                { dueDateKey: { $gt: todayKey } },
                { dueAt: { $gt: todayBounds.end } },
              ],
            });
            break;
          case "overdue":
            query.status = { $nin: ["completed", "cancelled"] };
            andConditions.push({
              $or: [
                { dueDateKey: { $lt: todayKey } },
                { dueAt: { $lt: todayBounds.start } },
              ],
            });
            break;
          case "in_progress":
            query.status = "in_progress";
            break;
          case "completed":
            query.status = "completed";
            break;
          case "all":
          default:
            break;
        }
      }

      if (andConditions.length > 0) {
        query.$and = andConditions;
      }

      const sortField = filters.sortBy || "createdAt";
      const sortDirection = filters.sortOrder === "asc" ? 1 : -1;

      const [total, docs] = await Promise.all([
        TaskModel.countDocuments(query).exec(),
        TaskModel.find(query)
          .sort({ [sortField]: sortDirection })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
      ]);

      return {
        tasks: docs.map(normalizeDoc),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      };
    }

    // In-Memory Fallback
    let list = memoryDb.tasks.filter((t) => t.userId === userId);

    if (filters.status && filters.status !== "all") {
      if (filters.status === "todo") {
        list = list.filter((t) => t.status === "todo" || t.status === "pending");
      } else {
        list = list.filter((t) => t.status === filters.status);
      }
    }

    if (filters.priority && filters.priority !== "all") {
      list = list.filter((t) => t.priority === filters.priority);
    }

    if (filters.category && filters.category !== "all") {
      list = list.filter((t) => t.category.toLowerCase() === filters.category!.toLowerCase());
    }

    if (filters.tag) {
      const tagLower = filters.tag.toLowerCase();
      list = list.filter((t) => t.tags.some((tg) => tg.toLowerCase() === tagLower));
    }

    if (filters.search) {
      const s = filters.search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(s) ||
          (t.description && t.description.toLowerCase().includes(s)) ||
          t.tags.some((tag) => tag.toLowerCase().includes(s))
      );
    }

    if (filters.from || filters.to) {
      list = list.filter((t) => {
        const key = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);
        if (!key) return false;
        if (filters.from && key < filters.from) return false;
        if (filters.to && key > filters.to) return false;
        return true;
      });
    }

    if (filters.view) {
      switch (filters.view) {
        case "today":
          list = list.filter((t) => isTaskForToday(t, todayKey, timezone));
          break;
        case "upcoming":
          list = list.filter((t) => {
            if (t.status === "completed" || t.status === "cancelled") return false;
            const key = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);
            return !!key && key > todayKey;
          });
          break;
        case "overdue":
          list = list.filter((t) => {
            if (t.status === "completed" || t.status === "cancelled") return false;
            const key = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);
            return !!key && key < todayKey;
          });
          break;
        case "in_progress":
          list = list.filter((t) => t.status === "in_progress");
          break;
        case "completed":
          list = list.filter((t) => t.status === "completed");
          break;
        case "all":
        default:
          break;
      }
    }

    // Sort
    const order = filters.sortOrder === "asc" ? 1 : -1;
    const field = filters.sortBy || "createdAt";
    list.sort((a, b) => {
      if (field === "dueAt") {
        return (new Date(a.dueAt || 0).getTime() - new Date(b.dueAt || 0).getTime()) * order;
      }
      if (field === "priority") {
        const weight: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
        return ((weight[a.priority] || 0) - (weight[b.priority] || 0)) * order;
      }
      if (field === "title") {
        return a.title.localeCompare(b.title) * order;
      }
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * order;
    });

    const total = list.length;
    const paginated = list.slice(skip, skip + limit);

    return {
      tasks: paginated.map(normalizeDoc),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async findById(userId: string, taskId: string): Promise<ITask | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return null;
      }
      const doc = await TaskModel.findOne({ _id: taskId, userId }).lean().exec();
      if (!doc) return null;
      return normalizeDoc(doc);
    }

    const found = memoryDb.tasks.find((t) => t._id === taskId && t.userId === userId);
    return found ? normalizeDoc(found) : null;
  }

  static async createTask(userId: string, input: CreateTaskInput): Promise<ITask> {
    // Derive dueDateKey if missing but dueAt is present
    let dueDateKey = input.dueDateKey || null;
    if (!dueDateKey && input.dueAt) {
      dueDateKey = new Date(input.dueAt).toISOString().split("T")[0];
    }

    const subtasks = (input.subtasks || []).map((s) => ({
      _id: new mongoose.Types.ObjectId(),
      title: s.title,
      isCompleted: !!s.isCompleted,
      completedAt: s.completedAt ? new Date(s.completedAt) : null,
    }));

    const db = await connectToDatabase();
    if (db) {
      const doc = await TaskModel.create({
        ...input,
        userId,
        dueDateKey,
        dueAt: input.dueAt ? new Date(input.dueAt) : null,
        scheduledStartAt: input.scheduledStartAt ? new Date(input.scheduledStartAt) : null,
        scheduledEndAt: input.scheduledEndAt ? new Date(input.scheduledEndAt) : null,
        completedAt: input.status === "completed" ? new Date() : null,
        subtasks,
      });

      return normalizeDoc(doc.toObject());
    }

    // In-memory fallback
    const newTask: ITask = {
      _id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      title: input.title,
      description: input.description || "",
      status: input.status || "todo",
      priority: input.priority || "medium",
      category: input.category || "work",
      tags: input.tags || [],
      dueDateKey,
      dueAt: input.dueAt || null,
      scheduledStartAt: input.scheduledStartAt || null,
      scheduledEndAt: input.scheduledEndAt || null,
      completedAt: input.status === "completed" ? new Date().toISOString() : null,
      subtasks: subtasks.map((s) => ({
        _id: s._id.toString(),
        title: s.title,
        isCompleted: s.isCompleted,
        completedAt: s.completedAt ? s.completedAt.toISOString() : null,
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memoryDb.tasks.unshift(newTask);
    return normalizeDoc(newTask);
  }

  static async updateTask(
    userId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<ITask | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return null;
      }

      const updateData: any = { ...input };
      // Prevent ownership and id tampering
      delete updateData.userId;
      delete updateData._id;

      if (input.dueAt !== undefined) {
        updateData.dueAt = input.dueAt ? new Date(input.dueAt) : null;
        if (!input.dueDateKey && input.dueAt) {
          updateData.dueDateKey = new Date(input.dueAt).toISOString().split("T")[0];
        }
      }
      if (input.dueDateKey !== undefined) {
        updateData.dueDateKey = input.dueDateKey;
      }
      if (input.scheduledStartAt !== undefined) {
        updateData.scheduledStartAt = input.scheduledStartAt ? new Date(input.scheduledStartAt) : null;
      }
      if (input.scheduledEndAt !== undefined) {
        updateData.scheduledEndAt = input.scheduledEndAt ? new Date(input.scheduledEndAt) : null;
      }
      if (input.completedAt !== undefined) {
        updateData.completedAt = input.completedAt ? new Date(input.completedAt) : null;
      } else if (input.status !== undefined) {
        updateData.completedAt = input.status === "completed" ? new Date() : null;
      }
      if (input.subtasks !== undefined) {
        updateData.subtasks = input.subtasks.map((s) => ({
          _id: s._id && mongoose.Types.ObjectId.isValid(s._id) ? new mongoose.Types.ObjectId(s._id) : new mongoose.Types.ObjectId(),
          title: s.title,
          isCompleted: !!s.isCompleted,
          completedAt: s.completedAt ? new Date(s.completedAt) : null,
        }));
      }

      const updated = await TaskModel.findOneAndUpdate(
        { _id: taskId, userId },
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .lean()
        .exec();

      if (!updated) return null;
      return normalizeDoc(updated);
    }

    // In-memory fallback
    const index = memoryDb.tasks.findIndex((t) => t._id === taskId && t.userId === userId);
    if (index === -1) return null;

    const existing = memoryDb.tasks[index];
    const updatePayload: any = { ...input };
    delete updatePayload.userId;
    delete updatePayload._id;

    if (input.completedAt !== undefined) {
      updatePayload.completedAt = input.completedAt || null;
    } else if (input.status !== undefined) {
      updatePayload.completedAt = input.status === "completed" ? new Date().toISOString() : null;
    }

    if (input.subtasks) {
      updatePayload.subtasks = input.subtasks.map((s) => ({
        _id: s._id || `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: s.title,
        isCompleted: !!s.isCompleted,
        completedAt: s.completedAt || null,
      }));
    }

    const updated: ITask = {
      ...existing,
      ...updatePayload,
      updatedAt: new Date().toISOString(),
    };
    memoryDb.tasks[index] = updated;
    return normalizeDoc(updated);
  }

  static async deleteTask(userId: string, taskId: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return false;
      }
      const res = await TaskModel.deleteOne({ _id: taskId, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    const initialLength = memoryDb.tasks.length;
    memoryDb.tasks = memoryDb.tasks.filter((t) => !(t._id === taskId && t.userId === userId));
    return memoryDb.tasks.length < initialLength;
  }

  static async updateSubtask(
    userId: string,
    taskId: string,
    subtaskId: string,
    input: SubtaskUpdateInput
  ): Promise<ITask | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return null;
      }

      const task = await TaskModel.findOne({ _id: taskId, userId });
      if (!task) return null;

      const subtask = task.subtasks.find((s) => s._id.toString() === subtaskId);
      if (!subtask) return null;

      if (input.title !== undefined) subtask.title = input.title;
      if (input.isCompleted !== undefined) {
        subtask.isCompleted = input.isCompleted;
        subtask.completedAt = input.isCompleted ? new Date() : null;
      }

      await task.save();
      return normalizeDoc(task.toObject());
    }

    // In-memory fallback
    const task = memoryDb.tasks.find((t) => t._id === taskId && t.userId === userId);
    if (!task) return null;

    const subtask = task.subtasks.find((s) => s._id === subtaskId);
    if (!subtask) return null;

    if (input.title !== undefined) subtask.title = input.title;
    if (input.isCompleted !== undefined) {
      subtask.isCompleted = input.isCompleted;
      subtask.completedAt = input.isCompleted ? new Date().toISOString() : null;
    }
    task.updatedAt = new Date().toISOString();
    return normalizeDoc(task);
  }

  static async getTaskSummary(
    userId: string,
    timezone = "Asia/Kolkata"
  ): Promise<ITaskSummary> {
    const todayKey = getTodayDateKey(timezone);

    const db = await connectToDatabase();
    if (db) {
      const allUserTasks = await TaskModel.find({ userId })
        .select("status dueDateKey dueAt createdAt completedAt")
        .lean()
        .exec();

      let totalActive = 0;
      let totalCompleted = 0;
      let pendingTasks = 0;
      let inProgressTasks = 0;
      let overdueTasks = 0;
      let todayTasks = 0;
      let todayCompleted = 0;

      for (const t of allUserTasks) {
        const status = t.status === "pending" ? "todo" : t.status;
        const taskKey = t.dueDateKey || (t.dueAt ? toDateKeyInTimezone(t.dueAt, timezone) : null);

        if (status === "completed") {
          totalCompleted++;
        } else if (status !== "cancelled") {
          totalActive++;
          if (status === "todo") pendingTasks++;
          if (status === "in_progress") inProgressTasks++;

          if (taskKey && taskKey < todayKey) {
            overdueTasks++;
          }
        }

        if (isTaskForToday(t, todayKey, timezone)) {
          todayTasks++;
          if (status === "completed") {
            todayCompleted++;
          }
        }
      }

      const totalCalculable = totalActive + totalCompleted;
      const completionPercentage =
        totalCalculable > 0 ? Math.round((totalCompleted / totalCalculable) * 100) : 0;

      return {
        totalActive,
        totalCompleted,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        todayTasks,
        todayCompleted,
        completionPercentage,
      };
    }

    // In-memory fallback
    const userTasks = memoryDb.tasks.filter((t) => t.userId === userId);

    let totalActive = 0;
    let totalCompleted = 0;
    let pendingTasks = 0;
    let inProgressTasks = 0;
    let overdueTasks = 0;
    let todayTasks = 0;
    let todayCompleted = 0;

    for (const t of userTasks) {
      const status = t.status === "pending" ? "todo" : t.status;
      const taskKey = t.dueDateKey || (t.dueAt ? toDateKeyInTimezone(t.dueAt, timezone) : null);

      if (status === "completed") {
        totalCompleted++;
      } else if (status !== "cancelled") {
        totalActive++;
        if (status === "todo") pendingTasks++;
        if (status === "in_progress") inProgressTasks++;

        if (taskKey && taskKey < todayKey) {
          overdueTasks++;
        }
      }

      if (isTaskForToday(t, todayKey, timezone)) {
        todayTasks++;
        if (status === "completed") {
          todayCompleted++;
        }
      }
    }

    const totalCalculable = totalActive + totalCompleted;
    const completionPercentage =
      totalCalculable > 0 ? Math.round((totalCompleted / totalCalculable) * 100) : 0;

    return {
      totalActive,
      totalCompleted,
      pendingTasks,
      inProgressTasks,
      overdueTasks,
      todayTasks,
      todayCompleted,
      completionPercentage,
    };
  }
}

import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { HabitModel } from "@/server/models/Habit";
import { memoryDb } from "./memoryStore";
import { escapeRegex } from "@/server/utils/crypto";
import { IHabit } from "@/types";
import { CreateHabitInput, UpdateHabitInput, HabitQueryParams } from "../validators/habit.validator";
import { HabitLogRepository } from "./habit-log.repository";
import { normalizeHabitSchedule } from "../utils/date.utils";

function normalizeHabitDoc(d: any): IHabit {
  const normSchedule = normalizeHabitSchedule(d.schedule, d.daysOfWeek);
  return {
    _id: d._id.toString(),
    userId: d.userId,
    name: d.name,
    description: d.description || "",
    category: d.category || "Personal",
    icon: d.icon || "Flame",
    color: d.color || "#3b82f6",
    schedule: normSchedule,
    daysOfWeek: normSchedule.daysOfWeek,
    startDateKey: d.startDateKey,
    endDateKey: d.endDateKey || null,
    reminderEnabled: !!d.reminderEnabled,
    reminderTimeLocal: d.reminderTimeLocal || "09:00",
    archivedAt: d.archivedAt ? new Date(d.archivedAt).toISOString() : null,
    streakCurrent: d.streakCurrent || 0,
    streakBest: d.streakBest || 0,
    totalCompletions: d.totalCompletions || 0,
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export class HabitRepository {
  static async findHabits(userId: string, filters?: Partial<HabitQueryParams>): Promise<IHabit[]> {
    const db = await connectToDatabase();
    if (db) {
      const query: any = { userId };

      // Archive filter
      if (filters?.archived === "true") {
        query.archivedAt = { $ne: null };
      } else if (filters?.archived === "all") {
        // no filter on archivedAt
      } else {
        query.archivedAt = null;
      }

      // Category filter
      if (filters?.category && filters.category !== "all") {
        query.category = filters.category;
      }

      // Search filter
      if (filters?.search) {
        const safeSearch = escapeRegex(filters.search);
        query.$or = [
          { name: { $regex: safeSearch, $options: "i" } },
          { description: { $regex: safeSearch, $options: "i" } },
        ];
      }

      const sortField = filters?.sortBy || "createdAt";
      const sortDir = filters?.sortOrder === "desc" ? -1 : 1;

      const docs = await HabitModel.find(query)
        .sort({ [sortField]: sortDir })
        .lean()
        .exec();

      return docs.map(normalizeHabitDoc);
    }

    // Memory Store Fallback
    return memoryDb.habits
      .filter((h) => {
        if (h.userId !== userId) return false;

        if (filters?.archived === "true") {
          if (!h.archivedAt) return false;
        } else if (filters?.archived === "all") {
          // keep both
        } else {
          if (h.archivedAt) return false;
        }

        if (filters?.category && filters.category !== "all" && h.category !== filters.category) {
          return false;
        }

        if (filters?.search) {
          const s = filters.search.toLowerCase();
          const matchesName = h.name.toLowerCase().includes(s);
          const matchesDesc = (h.description || "").toLowerCase().includes(s);
          if (!matchesName && !matchesDesc) return false;
        }

        return true;
      })
      .map(normalizeHabitDoc);
  }

  static async findById(userId: string, habitId: string): Promise<IHabit | null> {
    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const doc = await HabitModel.findOne({ _id: habitObjectId, userId }).lean().exec();
      return doc ? normalizeHabitDoc(doc) : null;
    }

    const found = memoryDb.habits.find((h) => h._id === habitId && h.userId === userId);
    return found ? normalizeHabitDoc(found) : null;
  }

  static async createHabit(userId: string, input: CreateHabitInput): Promise<IHabit> {
    const schedule = normalizeHabitSchedule(input.schedule);
    const db = await connectToDatabase();

    if (db) {
      const doc = await HabitModel.create({
        ...input,
        userId,
        schedule,
      });

      return normalizeHabitDoc(doc.toObject());
    }

    const nowIso = new Date().toISOString();
    const newHabit: IHabit = {
      _id: `habit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      name: input.name,
      description: input.description || "",
      category: input.category || "Personal",
      icon: input.icon || "Flame",
      color: input.color || "#3b82f6",
      schedule,
      daysOfWeek: schedule.daysOfWeek,
      startDateKey: input.startDateKey,
      endDateKey: input.endDateKey || null,
      reminderEnabled: !!input.reminderEnabled,
      reminderTimeLocal: input.reminderTimeLocal || "09:00",
      archivedAt: null,
      streakCurrent: 0,
      streakBest: 0,
      totalCompletions: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    memoryDb.habits.push(newHabit);
    return newHabit;
  }

  static async updateHabit(userId: string, habitId: string, input: UpdateHabitInput): Promise<IHabit | null> {
    const updatePayload: any = { ...input };
    if (input.schedule) {
      updatePayload.schedule = normalizeHabitSchedule(input.schedule);
    }

    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const doc = await HabitModel.findOneAndUpdate(
        { _id: habitObjectId, userId },
        { $set: updatePayload },
        { new: true }
      )
        .lean()
        .exec();

      return doc ? normalizeHabitDoc(doc) : null;
    }

    const index = memoryDb.habits.findIndex((h) => h._id === habitId && h.userId === userId);
    if (index === -1) return null;

    const existing = memoryDb.habits[index];
    const updated: IHabit = {
      ...existing,
      ...updatePayload,
      schedule: updatePayload.schedule || existing.schedule,
      updatedAt: new Date().toISOString(),
    };
    memoryDb.habits[index] = updated;
    return normalizeHabitDoc(updated);
  }

  static async archiveHabit(userId: string, habitId: string): Promise<IHabit | null> {
    const now = new Date();
    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const doc = await HabitModel.findOneAndUpdate(
        { _id: habitObjectId, userId },
        { $set: { archivedAt: now } },
        { new: true }
      )
        .lean()
        .exec();

      return doc ? normalizeHabitDoc(doc) : null;
    }

    const index = memoryDb.habits.findIndex((h) => h._id === habitId && h.userId === userId);
    if (index === -1) return null;

    memoryDb.habits[index].archivedAt = now.toISOString();
    memoryDb.habits[index].updatedAt = now.toISOString();
    return normalizeHabitDoc(memoryDb.habits[index]);
  }

  static async restoreHabit(userId: string, habitId: string): Promise<IHabit | null> {
    const now = new Date();
    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const doc = await HabitModel.findOneAndUpdate(
        { _id: habitObjectId, userId },
        { $set: { archivedAt: null } },
        { new: true }
      )
        .lean()
        .exec();

      return doc ? normalizeHabitDoc(doc) : null;
    }

    const index = memoryDb.habits.findIndex((h) => h._id === habitId && h.userId === userId);
    if (index === -1) return null;

    memoryDb.habits[index].archivedAt = null;
    memoryDb.habits[index].updatedAt = now.toISOString();
    return normalizeHabitDoc(memoryDb.habits[index]);
  }

  static async deleteHabit(userId: string, habitId: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const res = await HabitModel.deleteOne({ _id: habitObjectId, userId });
      if (res.deletedCount > 0) {
        await HabitLogRepository.deleteLogsForHabit(userId, habitId);
        return true;
      }
      return false;
    }

    const initialLen = memoryDb.habits.length;
    memoryDb.habits = memoryDb.habits.filter((h) => !(h._id === habitId && h.userId === userId));
    const deleted = memoryDb.habits.length < initialLen;
    if (deleted) {
      await HabitLogRepository.deleteLogsForHabit(userId, habitId);
    }
    return deleted;
  }

  static async updateStreakCounters(
    userId: string,
    habitId: string,
    streakCurrent: number,
    streakBest: number,
    totalCompletions: number
  ): Promise<void> {
    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      await HabitModel.updateOne(
        { _id: habitObjectId, userId },
        { $set: { streakCurrent, streakBest, totalCompletions } }
      ).exec();
      return;
    }

    const habit = memoryDb.habits.find((h) => h._id === habitId && h.userId === userId);
    if (habit) {
      habit.streakCurrent = streakCurrent;
      habit.streakBest = streakBest;
      habit.totalCompletions = totalCompletions;
    }
  }
}

import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { HabitLogModel } from "@/server/models/HabitLog";
import { memoryDb } from "./memoryStore";
import { IHabitLog } from "@/types";
import { compareDateKeys } from "../utils/date.utils";

export class HabitLogRepository {
  static async findLogs(
    userId: string,
    filters: {
      habitId?: string;
      dateKey?: string;
      from?: string;
      to?: string;
    } = {}
  ): Promise<IHabitLog[]> {
    const db = await connectToDatabase();
    if (db) {
      const query: any = { userId };
      if (filters.habitId) {
        query.habitId = mongoose.Types.ObjectId.isValid(filters.habitId)
          ? new mongoose.Types.ObjectId(filters.habitId)
          : filters.habitId;
      }
      if (filters.dateKey) {
        query.dateKey = filters.dateKey;
      }
      if (filters.from || filters.to) {
        query.dateKey = {};
        if (filters.from) query.dateKey.$gte = filters.from;
        if (filters.to) query.dateKey.$lte = filters.to;
      }

      const docs = await HabitLogModel.find(query).sort({ dateKey: -1 }).lean().exec();
      return docs.map((d: any) => ({
        _id: d._id.toString(),
        userId: d.userId,
        habitId: d.habitId.toString(),
        dateKey: d.dateKey,
        status: d.status,
        completedAt: d.completedAt ? new Date(d.completedAt).toISOString() : null,
        createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
      }));
    }

    // Memory Store Fallback
    return memoryDb.habitLogs
      .filter((l) => {
        if (l.userId !== userId) return false;
        if (filters.habitId && l.habitId !== filters.habitId) return false;
        if (filters.dateKey && l.dateKey !== filters.dateKey) return false;
        if (filters.from && compareDateKeys(l.dateKey, filters.from) < 0) return false;
        if (filters.to && compareDateKeys(l.dateKey, filters.to) > 0) return false;
        return true;
      })
      .sort((a, b) => compareDateKeys(b.dateKey, a.dateKey));
  }

  static async upsertLog(
    userId: string,
    habitId: string,
    dateKey: string,
    status: "completed" | "skipped" | "missed"
  ): Promise<IHabitLog> {
    const completedAt = status === "completed" ? new Date() : null;
    const db = await connectToDatabase();

    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const doc = await HabitLogModel.findOneAndUpdate(
        { userId, habitId: habitObjectId, dateKey },
        {
          $set: {
            status,
            completedAt,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      )
        .lean()
        .exec();

      return {
        _id: (doc as any)._id.toString(),
        userId: (doc as any).userId,
        habitId: (doc as any).habitId.toString(),
        dateKey: (doc as any).dateKey,
        status: (doc as any).status,
        completedAt: (doc as any).completedAt ? new Date((doc as any).completedAt).toISOString() : null,
        createdAt: (doc as any).createdAt ? new Date((doc as any).createdAt).toISOString() : new Date().toISOString(),
        updatedAt: (doc as any).updatedAt ? new Date((doc as any).updatedAt).toISOString() : new Date().toISOString(),
      };
    }

    // Memory Store Fallback
    const index = memoryDb.habitLogs.findIndex(
      (l) => l.userId === userId && l.habitId === habitId && l.dateKey === dateKey
    );

    const nowIso = new Date().toISOString();
    const log: IHabitLog = {
      _id: index >= 0 ? memoryDb.habitLogs[index]._id : `hlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      habitId,
      dateKey,
      status,
      completedAt: completedAt ? completedAt.toISOString() : null,
      createdAt: index >= 0 ? memoryDb.habitLogs[index].createdAt : nowIso,
      updatedAt: nowIso,
    };

    if (index >= 0) {
      memoryDb.habitLogs[index] = log;
    } else {
      memoryDb.habitLogs.push(log);
    }

    return log;
  }

  static async deleteLog(
    userId: string,
    habitId: string,
    dateKey: string
  ): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const res = await HabitLogModel.deleteOne({ userId, habitId: habitObjectId, dateKey });
      return res.deletedCount > 0;
    }

    const initialLen = memoryDb.habitLogs.length;
    memoryDb.habitLogs = memoryDb.habitLogs.filter(
      (l) => !(l.userId === userId && l.habitId === habitId && l.dateKey === dateKey)
    );
    return memoryDb.habitLogs.length < initialLen;
  }

  static async deleteLogsForHabit(userId: string, habitId: string): Promise<number> {
    const db = await connectToDatabase();
    if (db) {
      const habitObjectId = mongoose.Types.ObjectId.isValid(habitId)
        ? new mongoose.Types.ObjectId(habitId)
        : habitId;

      const res = await HabitLogModel.deleteMany({ userId, habitId: habitObjectId });
      return res.deletedCount;
    }

    const initialLen = memoryDb.habitLogs.length;
    memoryDb.habitLogs = memoryDb.habitLogs.filter(
      (l) => !(l.userId === userId && l.habitId === habitId)
    );
    return initialLen - memoryDb.habitLogs.length;
  }
}

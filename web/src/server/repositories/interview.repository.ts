import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { InterviewModel } from "@/server/models/Interview";
import { ReminderRepository } from "./reminder.repository";
import { memoryDb } from "./memoryStore";
import { IInterview, IInterviewRound, IInterviewSummary } from "@/types";
import { clampQueryLimit } from "@/server/utils/query-bounds";
import { CreateInterviewInput, UpdateInterviewInput } from "../validators/interview.validator";

function normalizeRound(r: any, idx: number): IInterviewRound {
  return {
    _id: r._id ? r._id.toString() : `rnd_${idx + 1}`,
    roundNumber: Number(r.roundNumber || idx + 1),
    roundName: r.roundName || `Round ${idx + 1}`,
    dateKey: r.dateKey || null,
    time: r.time || "",
    status: r.status || "scheduled",
    notes: r.notes || "",
  };
}

function normalizeInterview(doc: any): IInterview {
  const rounds: IInterviewRound[] = Array.isArray(doc.rounds)
    ? doc.rounds.map((r: any, idx: number) => normalizeRound(r, idx))
    : [];

  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    companyName: doc.companyName,
    position: doc.position,
    interviewDateKey: doc.interviewDateKey,
    interviewTime: doc.interviewTime || "",
    portalDateKey: doc.portalDateKey || null,
    sourceType: doc.sourceType || "portal",
    referenceOrPortal: doc.referenceOrPortal || "",
    jobUrl: doc.jobUrl || "",
    currentRound: doc.currentRound || "Round 1",
    roundNumber: Number(doc.roundNumber || 1),
    rounds,
    status: doc.status || "scheduled",
    mode: doc.mode || "online",
    locationOrLink: doc.locationOrLink || "",
    reminderEnabled: doc.reminderEnabled !== false,
    reminderDaysBefore: Array.isArray(doc.reminderDaysBefore) ? doc.reminderDaysBefore : [0, 1],
    notes: doc.notes || "",
    color: doc.color || "#6366f1",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

async function syncInterviewReminders(item: IInterview): Promise<void> {
  const reminderKey = `int_${item._id}`;
  const isActive = item.status === "scheduled" || item.status === "in_progress";

  if (!item.reminderEnabled || !isActive || !item.interviewDateKey) {
    await ReminderRepository.cancelEventReminders(item.userId, reminderKey);
    return;
  }

  const timePart = item.interviewTime && /^\d{2}:\d{2}$/.test(item.interviewTime)
    ? `${item.interviewTime}:00`
    : "09:00:00";
  const interviewIso = `${item.interviewDateKey}T${timePart}.000Z`;
  const offsetsMinutes = (item.reminderDaysBefore || [0, 1]).map((days) =>
    days === 0 ? 60 : days * 1440
  );

  await ReminderRepository.syncEventReminders(
    item.userId,
    reminderKey,
    `Interview: ${item.companyName} — ${item.position} (${item.currentRound})`,
    interviewIso,
    offsetsMinutes
  );
}

function getTodayDateKey(): string {
  return new Date().toISOString().split("T")[0];
}

function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().split("T")[0];
}

export class InterviewRepository {
  static async findInterviews(
    userId: string,
    filters?: { status?: string; sourceType?: string; search?: string }
  ): Promise<IInterview[]> {
    const db = await connectToDatabase();
    let list: IInterview[] = [];

    if (db) {
      const query: any = { userId };
      if (filters?.status === "upcoming") {
        query.status = { $in: ["scheduled", "in_progress"] };
        query.interviewDateKey = { $gte: getTodayDateKey() };
      } else if (filters?.status && filters.status !== "all") {
        query.status = filters.status;
      }
      if (filters?.sourceType && filters.sourceType !== "all") {
        query.sourceType = filters.sourceType;
      }

      const docs = await InterviewModel.find(query)
        .sort({ interviewDateKey: 1, interviewTime: 1, createdAt: -1 })
        .limit(clampQueryLimit(250, 250, 300))
        .lean()
        .exec();
      list = docs.map(normalizeInterview);
    } else {
      list = (memoryDb.interviews || [])
        .filter((item) => item.userId === userId)
        .map(normalizeInterview);

      if (filters?.status && filters.status !== "all" && filters.status !== "upcoming") {
        list = list.filter((item) => item.status === filters.status);
      }
      if (filters?.sourceType && filters.sourceType !== "all") {
        list = list.filter((item) => item.sourceType === filters.sourceType);
      }
      list.sort((a, b) => a.interviewDateKey.localeCompare(b.interviewDateKey));
    }

    if (filters?.status === "upcoming") {
      const todayKey = getTodayDateKey();
      list = list.filter(
        (item) =>
          (item.status === "scheduled" || item.status === "in_progress") &&
          item.interviewDateKey >= todayKey
      );
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (item) =>
          item.companyName.toLowerCase().includes(q) ||
          item.position.toLowerCase().includes(q) ||
          item.currentRound.toLowerCase().includes(q) ||
          (item.referenceOrPortal || "").toLowerCase().includes(q) ||
          (item.notes || "").toLowerCase().includes(q)
      );
    }

    return list;
  }

  static async findById(userId: string, id: string): Promise<IInterview | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await InterviewModel.findOne({ _id: id, userId }).lean().exec();
      return doc ? normalizeInterview(doc) : null;
    }
    const found = (memoryDb.interviews || []).find((i) => i._id === id && i.userId === userId);
    return found ? normalizeInterview(found) : null;
  }

  static async createInterview(
    userId: string,
    input: CreateInterviewInput
  ): Promise<IInterview> {
    const db = await connectToDatabase();

    // Ensure at least one initial round entry mirrors the primary round if rounds is empty
    const initialRounds =
      input.rounds && input.rounds.length > 0
        ? input.rounds
        : [
            {
              roundNumber: input.roundNumber || 1,
              roundName: input.currentRound || "Round 1",
              dateKey: input.interviewDateKey,
              time: input.interviewTime || "",
              status:
                input.status === "completed" || input.status === "offer"
                  ? ("passed" as const)
                  : input.status === "rejected"
                  ? ("failed" as const)
                  : input.status === "cancelled"
                  ? ("cancelled" as const)
                  : ("scheduled" as const),
              notes: "",
            },
          ];

    let created: IInterview;
    if (db) {
      const doc = await InterviewModel.create({
        ...input,
        rounds: initialRounds,
        userId,
      });
      created = normalizeInterview(doc);
    } else {
      const now = new Date().toISOString();
      created = normalizeInterview({
        _id: `int_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId,
        ...input,
        rounds: initialRounds,
        createdAt: now,
        updatedAt: now,
      });
      if (!memoryDb.interviews) memoryDb.interviews = [];
      memoryDb.interviews.push(created);
    }

    await syncInterviewReminders(created);
    return created;
  }

  static async updateInterview(
    userId: string,
    id: string,
    input: UpdateInterviewInput
  ): Promise<IInterview | null> {
    const db = await connectToDatabase();
    let updated: IInterview | null = null;

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await InterviewModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: input },
        { new: true }
      )
        .lean()
        .exec();
      updated = doc ? normalizeInterview(doc) : null;
    } else {
      const idx = (memoryDb.interviews || []).findIndex(
        (item) => item._id === id && item.userId === userId
      );
      if (idx === -1) return null;
      const existing = memoryDb.interviews[idx];
      const merged = normalizeInterview({
        ...existing,
        ...input,
        updatedAt: new Date().toISOString(),
      });
      memoryDb.interviews[idx] = merged;
      updated = merged;
    }

    if (updated) {
      await syncInterviewReminders(updated);
    }
    return updated;
  }

  static async advanceToNextRound(
    userId: string,
    id: string,
    nextRound: {
      roundName: string;
      dateKey: string;
      time?: string;
      notes?: string;
    }
  ): Promise<IInterview | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const updatedRounds = existing.rounds.map((r) => ({
      ...r,
      time: r.time || "",
      notes: r.notes || "",
      status:
        r.roundNumber === existing.roundNumber && r.status === "scheduled"
          ? ("passed" as const)
          : r.status,
    }));

    const nextRoundNumber =
      Math.max(existing.roundNumber || 1, ...updatedRounds.map((r) => r.roundNumber || 1), 0) + 1;

    updatedRounds.push({
      roundNumber: nextRoundNumber,
      roundName: nextRound.roundName,
      dateKey: nextRound.dateKey,
      time: nextRound.time || "",
      status: "scheduled",
      notes: nextRound.notes || "",
    });

    return this.updateInterview(userId, id, {
      roundNumber: nextRoundNumber,
      currentRound: nextRound.roundName,
      interviewDateKey: nextRound.dateKey,
      interviewTime: nextRound.time ?? existing.interviewTime,
      status: "in_progress",
      rounds: updatedRounds,
    });
  }

  static async deleteInterview(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    let deleted = false;

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await InterviewModel.deleteOne({ _id: id, userId }).exec();
      deleted = res.deletedCount > 0;
    } else {
      const idx = (memoryDb.interviews || []).findIndex(
        (item) => item._id === id && item.userId === userId
      );
      if (idx !== -1) {
        memoryDb.interviews.splice(idx, 1);
        deleted = true;
      }
    }

    if (deleted) {
      await ReminderRepository.cancelEventReminders(userId, `int_${id}`);
    }
    return deleted;
  }

  static async getSummary(userId: string): Promise<IInterviewSummary> {
    const all = await this.findInterviews(userId);
    const todayKey = getTodayDateKey();
    const weekEndKey = addDays(todayKey, 7);

    let scheduled = 0;
    let inProgress = 0;
    let upcomingToday = 0;
    let upcomingThisWeek = 0;
    let offers = 0;
    let completed = 0;
    let rejected = 0;

    for (const item of all) {
      if (item.status === "scheduled") scheduled += 1;
      if (item.status === "in_progress") inProgress += 1;
      if (item.status === "offer") offers += 1;
      if (item.status === "completed") completed += 1;
      if (item.status === "rejected") rejected += 1;

      if (item.status === "scheduled" || item.status === "in_progress") {
        if (item.interviewDateKey === todayKey) {
          upcomingToday += 1;
        }
        if (item.interviewDateKey >= todayKey && item.interviewDateKey <= weekEndKey) {
          upcomingThisWeek += 1;
        }
      }
    }

    return {
      total: all.length,
      scheduled,
      inProgress,
      upcomingToday,
      upcomingThisWeek,
      offers,
      completed,
      rejected,
    };
  }
}

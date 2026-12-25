import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { EventModel, IEventDocument } from "@/server/models/Event";
import { ReminderRepository } from "./reminder.repository";
import { memoryDb } from "./memoryStore";
import { IEvent } from "@/types";
import { clampQueryLimit } from "@/server/utils/query-bounds";
import { CreateEventInput, UpdateEventInput } from "../validators/event.validator";

function normalizeEvent(doc: any): IEvent {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    title: doc.title,
    description: doc.description || "",
    startAt: doc.startAt ? new Date(doc.startAt).toISOString() : "",
    endAt: doc.endAt ? new Date(doc.endAt).toISOString() : "",
    allDay: !!doc.allDay,
    startDateKey: doc.startDateKey || (doc.startAt ? new Date(doc.startAt).toISOString().split("T")[0] : null),
    endDateKey: doc.endDateKey || (doc.endAt ? new Date(doc.endAt).toISOString().split("T")[0] : null),
    location: doc.location || "",
    category: doc.category || "work",
    color: doc.color || "#3b82f6",
    reminderOffsetsMinutes: Array.isArray(doc.reminderOffsetsMinutes)
      ? doc.reminderOffsetsMinutes
      : [15],
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export class EventRepository {
  static async findEvents(
    userId: string,
    start?: string,
    end?: string,
    category?: string
  ): Promise<IEvent[]> {
    const db = await connectToDatabase();
    if (db) {
      const query: any = { userId };

      if (category && category !== "all") {
        query.category = category;
      }

      if (start && end) {
        const startDate = new Date(start);
        const endDate = new Date(end);
        const startKey = start.split("T")[0];
        const endKey = end.split("T")[0];

        query.$or = [
          // Timed event overlap
          {
            allDay: false,
            startAt: { $lte: endDate },
            endAt: { $gte: startDate },
          },
          // All-day event overlap
          {
            allDay: true,
            startDateKey: { $lte: endKey },
            endDateKey: { $gte: startKey },
          },
        ];
      }

      const docs = await EventModel.find(query)
        .sort({ startAt: 1, startDateKey: 1 })
        .limit(clampQueryLimit(300, 300, 500))
        .lean()
        .exec();
      return docs.map(normalizeEvent);
    }

    // In-Memory Fallback
    let list = memoryDb.events.filter((e) => e.userId === userId);

    if (category && category !== "all") {
      list = list.filter((e) => e.category.toLowerCase() === category.toLowerCase());
    }

    if (start && end) {
      const startDate = new Date(start).getTime();
      const endDate = new Date(end).getTime();
      const startKey = start.split("T")[0];
      const endKey = end.split("T")[0];

      list = list.filter((e) => {
        if (!e.allDay) {
          const eStart = new Date(e.startAt).getTime();
          const eEnd = new Date(e.endAt).getTime();
          return eStart <= endDate && eEnd >= startDate;
        } else {
          const eStartKey = e.startDateKey || (e.startAt ? e.startAt.split("T")[0] : "");
          const eEndKey = e.endDateKey || (e.endAt ? e.endAt.split("T")[0] : "");
          return eStartKey <= endKey && eEndKey >= startKey;
        }
      });
    }

    return list
      .map(normalizeEvent)
      .sort((a, b) => new Date(a.startAt || 0).getTime() - new Date(b.startAt || 0).getTime());
  }

  static async findById(userId: string, eventId: string): Promise<IEvent | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) return null;
      const doc = await EventModel.findOne({ _id: eventId, userId }).lean().exec();
      return doc ? normalizeEvent(doc) : null;
    }

    const found = memoryDb.events.find((e) => e._id === eventId && e.userId === userId);
    return found ? normalizeEvent(found) : null;
  }

  static async createEvent(userId: string, input: CreateEventInput): Promise<IEvent> {
    const allDay = !!input.allDay;
    let startDateKey = input.startDateKey || null;
    let endDateKey = input.endDateKey || null;
    let startAt: Date | null = input.startAt ? new Date(input.startAt) : null;
    let endAt: Date | null = input.endAt ? new Date(input.endAt) : null;

    if (allDay) {
      if (!startDateKey && input.startAt) {
        startDateKey = input.startAt.split("T")[0];
      }
      if (!endDateKey && input.endAt) {
        endDateKey = input.endAt.split("T")[0];
      }
      if (!endDateKey && startDateKey) {
        endDateKey = startDateKey;
      }
      if (!startAt && startDateKey) {
        startAt = new Date(`${startDateKey}T00:00:00.000Z`);
      }
      if (!endAt && endDateKey) {
        endAt = new Date(`${endDateKey}T23:59:59.999Z`);
      }
    } else {
      if (!startDateKey && startAt) {
        startDateKey = startAt.toISOString().split("T")[0];
      }
      if (!endDateKey && endAt) {
        endDateKey = endAt.toISOString().split("T")[0];
      }
    }

    const reminderOffsets = input.reminderOffsetsMinutes || [15];

    const db = await connectToDatabase();
    if (db) {
      const doc = await EventModel.create({
        ...input,
        userId,
        allDay,
        startDateKey,
        endDateKey,
        startAt,
        endAt,
        reminderOffsetsMinutes: reminderOffsets,
      });

      const normalized = normalizeEvent(doc.toObject());

      // Synchronize reminders
      await ReminderRepository.syncEventReminders(
        userId,
        normalized._id,
        normalized.title,
        normalized.startAt,
        reminderOffsets
      );

      return normalized;
    }

    // In-Memory Fallback
    const newEvent: IEvent = {
      _id: `event_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      title: input.title,
      description: input.description || "",
      allDay,
      startDateKey,
      endDateKey,
      startAt: startAt ? startAt.toISOString() : "",
      endAt: endAt ? endAt.toISOString() : "",
      location: input.location || "",
      category: input.category || "work",
      color: input.color || "#3b82f6",
      reminderOffsetsMinutes: reminderOffsets,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    memoryDb.events.unshift(newEvent);

    // Sync reminders
    await ReminderRepository.syncEventReminders(
      userId,
      newEvent._id,
      newEvent.title,
      newEvent.startAt,
      reminderOffsets
    );

    return normalizeEvent(newEvent);
  }

  static async updateEvent(
    userId: string,
    eventId: string,
    input: UpdateEventInput
  ): Promise<IEvent | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) return null;

      const updateData: any = { ...input };
      delete updateData.userId;
      delete updateData._id;

      if (input.startAt !== undefined) {
        updateData.startAt = input.startAt ? new Date(input.startAt) : null;
        if (!input.startDateKey && input.startAt) {
          updateData.startDateKey = input.startAt.split("T")[0];
        }
      }
      if (input.endAt !== undefined) {
        updateData.endAt = input.endAt ? new Date(input.endAt) : null;
        if (!input.endDateKey && input.endAt) {
          updateData.endDateKey = input.endAt.split("T")[0];
        }
      }

      const updated = await EventModel.findOneAndUpdate(
        { _id: eventId, userId },
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .lean()
        .exec();

      if (!updated) return null;
      const normalized = normalizeEvent(updated);

      // Recalculate reminders if start time, title, or reminder offsets changed
      if (
        input.startAt !== undefined ||
        input.title !== undefined ||
        input.reminderOffsetsMinutes !== undefined
      ) {
        await ReminderRepository.syncEventReminders(
          userId,
          normalized._id,
          normalized.title,
          normalized.startAt,
          normalized.reminderOffsetsMinutes
        );
      }

      return normalized;
    }

    // In-Memory Fallback
    const index = memoryDb.events.findIndex((e) => e._id === eventId && e.userId === userId);
    if (index === -1) return null;

    const existing = memoryDb.events[index];
    const updatePayload: any = { ...input };
    delete updatePayload.userId;
    delete updatePayload._id;

    const updated: IEvent = {
      ...existing,
      ...updatePayload,
      updatedAt: new Date().toISOString(),
    };
    memoryDb.events[index] = updated;
    const normalized = normalizeEvent(updated);

    await ReminderRepository.syncEventReminders(
      userId,
      normalized._id,
      normalized.title,
      normalized.startAt,
      normalized.reminderOffsetsMinutes
    );

    return normalized;
  }

  static async deleteEvent(userId: string, eventId: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) return false;

      const res = await EventModel.deleteOne({ _id: eventId, userId }).exec();
      const deleted = (res.deletedCount || 0) > 0;

      if (deleted) {
        // Cancel all pending reminders for this event
        await ReminderRepository.cancelEventReminders(userId, eventId);
      }
      return deleted;
    }

    const initialLength = memoryDb.events.length;
    memoryDb.events = memoryDb.events.filter((e) => !(e._id === eventId && e.userId === userId));
    const deleted = memoryDb.events.length < initialLength;

    if (deleted) {
      await ReminderRepository.cancelEventReminders(userId, eventId);
    }
    return deleted;
  }
}

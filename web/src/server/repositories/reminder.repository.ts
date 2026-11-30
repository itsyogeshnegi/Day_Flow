import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { ReminderModel, IReminderDocument } from "@/server/models/Reminder";
import { memoryDb } from "./memoryStore";
import { IReminder, ReminderStatus } from "@/types";

function normalizeReminder(doc: any): IReminder {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    eventId: doc.eventId.toString(),
    eventTitle: doc.eventTitle,
    eventStartAt: doc.eventStartAt ? new Date(doc.eventStartAt).toISOString() : null,
    scheduledAt: new Date(doc.scheduledAt).toISOString(),
    offsetMinutes: doc.offsetMinutes,
    status: doc.status as ReminderStatus,
    deliveredAt: doc.deliveredAt ? new Date(doc.deliveredAt).toISOString() : null,
    dismissedAt: doc.dismissedAt ? new Date(doc.dismissedAt).toISOString() : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export class ReminderRepository {
  /**
   * Synchronizes reminders for an event when created or updated.
   * Cancels obsolete scheduled reminders and generates new ones.
   */
  static async syncEventReminders(
    userId: string,
    eventId: string,
    eventTitle: string,
    startAt: Date | string | null,
    offsets: number[]
  ): Promise<void> {
    const startDate = startAt ? new Date(startAt) : null;
    const db = await connectToDatabase();

    if (db) {
      if (!startDate) {
        // If no start timestamp (e.g. all-day event without specific time), cancel scheduled reminders
        await ReminderModel.updateMany(
          { userId, eventId, status: "scheduled" },
          { $set: { status: "cancelled" } }
        ).exec();
        return;
      }

      // 1. Cancel scheduled reminders whose offsets are no longer in the list
      await ReminderModel.updateMany(
        {
          userId,
          eventId,
          status: "scheduled",
          offsetMinutes: { $nin: offsets },
        },
        { $set: { status: "cancelled" } }
      ).exec();

      // 2. Upsert reminders for current offsets
      for (const offset of offsets) {
        const scheduledAt = new Date(startDate.getTime() - offset * 60 * 1000);

        // Find existing reminder for this event & offset
        const existing = await ReminderModel.findOne({ userId, eventId, offsetMinutes: offset });

        if (!existing) {
          try {
            await ReminderModel.create({
              userId,
              eventId,
              eventTitle,
              eventStartAt: startDate,
              scheduledAt,
              offsetMinutes: offset,
              status: "scheduled",
            });
          } catch {
            // Ignore potential duplicate key race
          }
        } else if (existing.status === "scheduled" || existing.status === "cancelled") {
          // If scheduled or previously cancelled, update scheduled time & title, reactivate
          existing.eventTitle = eventTitle;
          existing.eventStartAt = startDate;
          existing.scheduledAt = scheduledAt;
          existing.status = "scheduled";
          await existing.save();
        }
      }
      return;
    }

    // In-Memory Fallback
    if (!startDate) {
      memoryDb.reminders.forEach((r) => {
        if (r.userId === userId && r.eventId === eventId && r.status === "scheduled") {
          r.status = "cancelled";
          r.updatedAt = new Date().toISOString();
        }
      });
      return;
    }

    // Cancel obsolete
    memoryDb.reminders.forEach((r) => {
      if (
        r.userId === userId &&
        r.eventId === eventId &&
        r.status === "scheduled" &&
        !offsets.includes(r.offsetMinutes)
      ) {
        r.status = "cancelled";
        r.updatedAt = new Date().toISOString();
      }
    });

    // Upsert
    offsets.forEach((offset) => {
      const scheduledAt = new Date(startDate.getTime() - offset * 60 * 1000).toISOString();
      const existing = memoryDb.reminders.find(
        (r) => r.userId === userId && r.eventId === eventId && r.offsetMinutes === offset
      );

      if (!existing) {
        memoryDb.reminders.push({
          _id: `reminder_${Date.now()}_${offset}`,
          userId,
          eventId,
          eventTitle,
          eventStartAt: startDate.toISOString(),
          scheduledAt,
          offsetMinutes: offset,
          status: "scheduled",
          deliveredAt: null,
          dismissedAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } else if (existing.status === "scheduled" || existing.status === "cancelled") {
        existing.eventTitle = eventTitle;
        existing.eventStartAt = startDate.toISOString();
        existing.scheduledAt = scheduledAt;
        existing.status = "scheduled";
        existing.updatedAt = new Date().toISOString();
      }
    });
  }

  /**
   * Cancels all scheduled reminders when an event is deleted.
   */
  static async cancelEventReminders(userId: string, eventId: string): Promise<void> {
    const db = await connectToDatabase();
    if (db) {
      await ReminderModel.updateMany(
        { userId, eventId, status: "scheduled" },
        { $set: { status: "cancelled" } }
      ).exec();
      return;
    }

    memoryDb.reminders.forEach((r) => {
      if (r.userId === userId && r.eventId === eventId && r.status === "scheduled") {
        r.status = "cancelled";
        r.updatedAt = new Date().toISOString();
      }
    });
  }

  /**
   * Fetches reminders that are scheduled and due (scheduledAt <= now).
   */
  static async findDueReminders(userId: string, now = new Date()): Promise<IReminder[]> {
    const db = await connectToDatabase();
    if (db) {
      const docs = await ReminderModel.find({
        userId,
        status: "scheduled",
        scheduledAt: { $lte: now },
      })
        .sort({ scheduledAt: -1 })
        .limit(20)
        .lean()
        .exec();

      return docs.map(normalizeReminder);
    }

    const nowIso = now.toISOString();
    return memoryDb.reminders
      .filter((r) => r.userId === userId && r.status === "scheduled" && r.scheduledAt <= nowIso)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
      .slice(0, 20);
  }

  /**
   * Marks a reminder as acknowledged / delivered.
   */
  static async acknowledgeReminder(userId: string, reminderId: string): Promise<IReminder | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(reminderId)) return null;

      const doc = await ReminderModel.findOneAndUpdate(
        { _id: reminderId, userId },
        { $set: { status: "delivered", deliveredAt: new Date() } },
        { new: true }
      )
        .lean()
        .exec();

      return doc ? normalizeReminder(doc) : null;
    }

    const item = memoryDb.reminders.find((r) => r._id === reminderId && r.userId === userId);
    if (!item) return null;

    item.status = "delivered";
    item.deliveredAt = new Date().toISOString();
    item.updatedAt = new Date().toISOString();
    return { ...item };
  }

  /**
   * Dismisses a reminder.
   */
  static async dismissReminder(userId: string, reminderId: string): Promise<IReminder | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(reminderId)) return null;

      const doc = await ReminderModel.findOneAndUpdate(
        { _id: reminderId, userId },
        { $set: { status: "dismissed", dismissedAt: new Date() } },
        { new: true }
      )
        .lean()
        .exec();

      return doc ? normalizeReminder(doc) : null;
    }

    const item = memoryDb.reminders.find((r) => r._id === reminderId && r.userId === userId);
    if (!item) return null;

    item.status = "dismissed";
    item.dismissedAt = new Date().toISOString();
    item.updatedAt = new Date().toISOString();
    return { ...item };
  }

  /**
   * Returns latest reminders for the user's notification center.
   */
  static async getUserReminders(userId: string, limit = 30): Promise<IReminder[]> {
    const db = await connectToDatabase();
    if (db) {
      const docs = await ReminderModel.find({
        userId,
        status: { $in: ["scheduled", "delivered"] },
      })
        .sort({ scheduledAt: -1 })
        .limit(limit)
        .lean()
        .exec();

      return docs.map(normalizeReminder);
    }

    return memoryDb.reminders
      .filter((r) => r.userId === userId && (r.status === "scheduled" || r.status === "delivered"))
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
      .slice(0, limit);
  }
}

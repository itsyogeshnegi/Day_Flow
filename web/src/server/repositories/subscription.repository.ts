import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { SubscriptionModel } from "@/server/models/Subscription";
import { ReminderRepository } from "./reminder.repository";
import { memoryDb } from "./memoryStore";
import { ISubscription, ISubscriptionSummary, SubscriptionBillingCycle } from "@/types";
import { CreateSubscriptionInput, UpdateSubscriptionInput } from "../validators/subscription.validator";

function normalizeSubscription(doc: any): ISubscription {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    kind: doc.kind === "emi" ? "emi" : "subscription",
    name: doc.name,
    provider: doc.provider || "",
    category: doc.category || "SaaS",
    amount: Number(doc.amount || 0),
    currency: doc.currency || "INR",
    billingCycle: doc.billingCycle || "monthly",
    startDateKey: doc.startDateKey,
    nextBillingDateKey: doc.nextBillingDateKey,
    endDateKey: doc.endDateKey || null,
    emiTotalInstallments:
      doc.emiTotalInstallments != null ? Number(doc.emiTotalInstallments) : null,
    emiPaidInstallments:
      doc.emiPaidInstallments != null ? Number(doc.emiPaidInstallments) : null,
    emiPrincipalAmount:
      doc.emiPrincipalAmount != null ? Number(doc.emiPrincipalAmount) : null,
    emiInterestRate:
      doc.emiInterestRate != null ? Number(doc.emiInterestRate) : null,
    reminderEnabled: doc.reminderEnabled !== false,
    reminderDaysBefore: Array.isArray(doc.reminderDaysBefore) ? doc.reminderDaysBefore : [1, 3],
    autoRenew: doc.autoRenew !== false,
    status: doc.status || "active",
    cardId: doc.cardId || null,
    paymentMethodLabel: doc.paymentMethodLabel || "",
    websiteUrl: doc.websiteUrl || "",
    notes: doc.notes || "",
    color: doc.color || "#6366f1",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

function advanceDateKeyByCycle(dateKey: string, cycle: SubscriptionBillingCycle): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (cycle === "weekly") {
    date.setUTCDate(date.getUTCDate() + 7);
  } else if (cycle === "monthly") {
    date.setUTCMonth(date.getUTCMonth() + 1);
  } else if (cycle === "quarterly") {
    date.setUTCMonth(date.getUTCMonth() + 3);
  } else if (cycle === "yearly") {
    date.setUTCFullYear(date.getUTCFullYear() + 1);
  } else {
    date.setUTCMonth(date.getUTCMonth() + 1);
  }
  return date.toISOString().split("T")[0];
}

async function syncSubscriptionReminders(sub: ISubscription): Promise<void> {
  const reminderKey = `sub_${sub._id}`;
  if (!sub.reminderEnabled || (sub.status !== "active" && sub.status !== "trial")) {
    await ReminderRepository.cancelEventReminders(sub.userId, reminderKey);
    return;
  }

  // Schedule at 09:00 AM UTC on the billing date, offset by reminderDaysBefore * 1440 mins
  const billingDateIso = `${sub.nextBillingDateKey}T09:00:00.000Z`;
  const offsetsMinutes = (sub.reminderDaysBefore || [1, 3]).map((days) => days * 1440);
  const reminderTitle =
    sub.kind === "emi"
      ? `EMI Due: ${sub.name} (${sub.currency} ${sub.amount})`
      : `Renewal: ${sub.name} (${sub.currency} ${sub.amount})`;
  await ReminderRepository.syncEventReminders(
    sub.userId,
    reminderKey,
    reminderTitle,
    billingDateIso,
    offsetsMinutes
  );
}

export class SubscriptionRepository {
  static async findSubscriptions(
    userId: string,
    filters?: { kind?: string; status?: string; category?: string; search?: string }
  ): Promise<ISubscription[]> {
    const db = await connectToDatabase();
    let list: ISubscription[] = [];

    if (db) {
      const query: any = { userId };
      if (filters?.kind === "emi") {
        query.kind = "emi";
      } else if (filters?.kind === "subscription") {
        query.$or = [{ kind: "subscription" }, { kind: { $exists: false } }];
      }
      if (filters?.status && filters.status !== "all") {
        query.status = filters.status;
      }
      if (filters?.category && filters.category !== "all") {
        query.category = filters.category;
      }
      const docs = await SubscriptionModel.find(query)
        .sort({ nextBillingDateKey: 1, createdAt: -1 })
        .lean()
        .exec();
      list = docs.map(normalizeSubscription);
    } else {
      list = memoryDb.subscriptions
        .filter((s) => s.userId === userId)
        .map(normalizeSubscription);

      if (filters?.kind && filters.kind !== "all") {
        list = list.filter((s) => s.kind === filters.kind);
      }
      if (filters?.status && filters.status !== "all") {
        list = list.filter((s) => s.status === filters.status);
      }
      if (filters?.category && filters.category !== "all") {
        list = list.filter((s) => s.category.toLowerCase() === filters.category!.toLowerCase());
      }
      list.sort((a, b) => a.nextBillingDateKey.localeCompare(b.nextBillingDateKey));
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.provider || "").toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          (s.notes || "").toLowerCase().includes(q)
      );
    }

    return list;
  }

  static async getSummary(userId: string): Promise<ISubscriptionSummary> {
    const all = await this.findSubscriptions(userId);
    const active = all.filter((s) => s.status === "active" || s.status === "trial");
    const paused = all.filter((s) => s.status === "paused");
    const cancelled = all.filter((s) => s.status === "cancelled");

    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const in7Days = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);

    let upcomingWithin7Days = 0;
    let monthlyNormalizedSpend = 0;
    let monthlySubscriptionSpend = 0;
    let monthlyEmiSpend = 0;
    let activeSubscriptionsCount = 0;
    let activeEmisCount = 0;
    let remainingEmiCommitment = 0;
    const currencyCounts: Record<string, number> = {};

    for (const sub of active) {
      currencyCounts[sub.currency] = (currencyCounts[sub.currency] || 0) + 1;

      const billingDate = new Date(`${sub.nextBillingDateKey}T00:00:00.000Z`);
      if (billingDate >= todayStart && billingDate <= in7Days) {
        upcomingWithin7Days++;
      }

      let normalizedMonthly = sub.amount;
      if (sub.billingCycle === "weekly") {
        normalizedMonthly = sub.amount * 4.33;
      } else if (sub.billingCycle === "monthly") {
        normalizedMonthly = sub.amount;
      } else if (sub.billingCycle === "quarterly") {
        normalizedMonthly = sub.amount / 3;
      } else if (sub.billingCycle === "yearly") {
        normalizedMonthly = sub.amount / 12;
      }

      monthlyNormalizedSpend += normalizedMonthly;

      if (sub.kind === "emi") {
        activeEmisCount++;
        monthlyEmiSpend += normalizedMonthly;
        if (sub.emiTotalInstallments != null) {
          const paid = sub.emiPaidInstallments ?? 0;
          const remainingCount = Math.max(0, sub.emiTotalInstallments - paid);
          remainingEmiCommitment += remainingCount * sub.amount;
        }
      } else {
        activeSubscriptionsCount++;
        monthlySubscriptionSpend += normalizedMonthly;
      }
    }

    const primaryCurrency =
      Object.entries(currencyCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "INR";

    return {
      totalActive: active.length,
      totalPaused: paused.length,
      totalCancelled: cancelled.length,
      upcomingWithin7Days,
      monthlyNormalizedSpend: Math.round(monthlyNormalizedSpend * 100) / 100,
      yearlyProjectedSpend: Math.round(monthlyNormalizedSpend * 12 * 100) / 100,
      primaryCurrency,
      monthlySubscriptionSpend: Math.round(monthlySubscriptionSpend * 100) / 100,
      monthlyEmiSpend: Math.round(monthlyEmiSpend * 100) / 100,
      activeSubscriptionsCount,
      activeEmisCount,
      remainingEmiCommitment: Math.round(remainingEmiCommitment * 100) / 100,
    };
  }

  static async findById(userId: string, id: string): Promise<ISubscription | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await SubscriptionModel.findOne({ _id: id, userId }).lean().exec();
      return doc ? normalizeSubscription(doc) : null;
    }

    const found = memoryDb.subscriptions.find((s) => s._id === id && s.userId === userId);
    return found ? normalizeSubscription(found) : null;
  }

  static async createSubscription(
    userId: string,
    input: CreateSubscriptionInput
  ): Promise<ISubscription> {
    const db = await connectToDatabase();
    let created: ISubscription;

    if (db) {
      const doc = await SubscriptionModel.create({ ...input, userId });
      created = normalizeSubscription(doc.toObject());
    } else {
      const now = new Date().toISOString();
      created = normalizeSubscription({
        ...input,
        _id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId,
        createdAt: now,
        updatedAt: now,
      });
      memoryDb.subscriptions.unshift(created);
    }

    await syncSubscriptionReminders(created);
    return created;
  }

  static async updateSubscription(
    userId: string,
    id: string,
    input: UpdateSubscriptionInput
  ): Promise<ISubscription | null> {
    const db = await connectToDatabase();
    let updated: ISubscription | null = null;

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updateData: any = { ...input };
      delete updateData.userId;
      delete updateData._id;

      const doc = await SubscriptionModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .lean()
        .exec();

      if (!doc) return null;
      updated = normalizeSubscription(doc);
    } else {
      const index = memoryDb.subscriptions.findIndex((s) => s._id === id && s.userId === userId);
      if (index === -1) return null;
      const existing = memoryDb.subscriptions[index];
      const payload: any = { ...input };
      delete payload.userId;
      delete payload._id;

      updated = normalizeSubscription({
        ...existing,
        ...payload,
        updatedAt: new Date().toISOString(),
      });
      memoryDb.subscriptions[index] = updated;
    }

    await syncSubscriptionReminders(updated);
    return updated;
  }

  static async advanceBillingCycle(userId: string, id: string): Promise<ISubscription | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const nextDateKey = advanceDateKeyByCycle(existing.nextBillingDateKey, existing.billingCycle);

    if (existing.kind === "emi") {
      const total = existing.emiTotalInstallments ?? null;
      const currentPaid = existing.emiPaidInstallments ?? 0;
      const nextPaid = total != null ? Math.min(total, currentPaid + 1) : currentPaid + 1;
      const isCompleted = total != null && nextPaid >= total;

      return this.updateSubscription(userId, id, {
        emiPaidInstallments: nextPaid,
        nextBillingDateKey: isCompleted ? existing.nextBillingDateKey : nextDateKey,
        status: isCompleted ? "completed" : existing.status,
      });
    }

    return this.updateSubscription(userId, id, { nextBillingDateKey: nextDateKey });
  }

  static async deleteSubscription(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    let deleted = false;

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await SubscriptionModel.deleteOne({ _id: id, userId }).exec();
      deleted = (res.deletedCount || 0) > 0;
    } else {
      const initialLength = memoryDb.subscriptions.length;
      memoryDb.subscriptions = memoryDb.subscriptions.filter(
        (s) => !(s._id === id && s.userId === userId)
      );
      deleted = memoryDb.subscriptions.length < initialLength;
    }

    if (deleted) {
      await ReminderRepository.cancelEventReminders(userId, `sub_${id}`);
    }

    return deleted;
  }
}

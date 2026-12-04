import { connectToDatabase } from "@/server/db/mongodb";
import { PushSubscriptionModel } from "@/server/models/PushSubscription";
import { memoryDb } from "./memoryStore";

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
  deviceLabel?: string;
}

export interface IPushSubscriptionRecord {
  _id: string;
  userId: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
  deviceLabel?: string;
  createdAt: string;
}

function normalize(doc: any): IPushSubscriptionRecord {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    endpoint: doc.endpoint,
    keys: {
      p256dh: doc.keys?.p256dh || "",
      auth: doc.keys?.auth || "",
    },
    userAgent: doc.userAgent || "",
    deviceLabel: doc.deviceLabel || "Mobile / Browser",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

export class PushSubscriptionRepository {
  static async upsertSubscription(
    userId: string,
    input: PushSubscriptionInput
  ): Promise<IPushSubscriptionRecord> {
    const db = await connectToDatabase();
    if (db) {
      const doc = await PushSubscriptionModel.findOneAndUpdate(
        { userId, endpoint: input.endpoint },
        {
          $set: {
            keys: input.keys,
            userAgent: input.userAgent || "",
            deviceLabel: input.deviceLabel || "Mobile / Browser",
          },
        },
        { upsert: true, new: true, runValidators: true }
      )
        .lean()
        .exec();
      return normalize(doc);
    }

    const idx = memoryDb.pushSubscriptions.findIndex(
      (s) => s.userId === userId && s.endpoint === input.endpoint
    );
    const now = new Date().toISOString();
    if (idx >= 0) {
      memoryDb.pushSubscriptions[idx] = {
        ...memoryDb.pushSubscriptions[idx],
        ...input,
        updatedAt: now,
      };
      return normalize(memoryDb.pushSubscriptions[idx]);
    }
    const created = {
      _id: `push_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    memoryDb.pushSubscriptions.push(created);
    return normalize(created);
  }

  static async findByUserId(userId: string): Promise<IPushSubscriptionRecord[]> {
    const db = await connectToDatabase();
    if (db) {
      const docs = await PushSubscriptionModel.find({ userId }).lean().exec();
      return docs.map(normalize);
    }
    return memoryDb.pushSubscriptions.filter((s) => s.userId === userId).map(normalize);
  }

  static async findAll(): Promise<IPushSubscriptionRecord[]> {
    const db = await connectToDatabase();
    if (db) {
      const docs = await PushSubscriptionModel.find({}).lean().exec();
      return docs.map(normalize);
    }
    return memoryDb.pushSubscriptions.map(normalize);
  }

  static async removeSubscription(userId: string, endpoint: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      const res = await PushSubscriptionModel.deleteOne({ userId, endpoint }).exec();
      return (res.deletedCount || 0) > 0;
    }
    const prev = memoryDb.pushSubscriptions.length;
    memoryDb.pushSubscriptions = memoryDb.pushSubscriptions.filter(
      (s) => !(s.userId === userId && s.endpoint === endpoint)
    );
    return memoryDb.pushSubscriptions.length < prev;
  }

  static async removeByEndpoint(endpoint: string): Promise<void> {
    const db = await connectToDatabase();
    if (db) {
      await PushSubscriptionModel.deleteMany({ endpoint }).exec();
      return;
    }
    memoryDb.pushSubscriptions = memoryDb.pushSubscriptions.filter(
      (s) => s.endpoint !== endpoint
    );
  }
}

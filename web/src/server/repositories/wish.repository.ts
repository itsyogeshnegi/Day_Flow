import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { WishModel } from "@/server/models/Wish";
import { memoryDb } from "./memoryStore";
import { escapeRegex } from "@/server/utils/crypto";
import { clampQueryLimit } from "@/server/utils/query-bounds";
import { IWish, IWishSummary } from "@/types";
import {
  CreateWishInput,
  UpdateWishInput,
  WishQueryInput,
} from "../validators/wish.validator";

function normalizeWish(doc: any): IWish {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    title: doc.title,
    type: doc.type === "big" ? "big" : "small",
    description: doc.description || "",
    url: doc.url || "",
    startedDateKey: doc.startedDateKey,
    status: doc.status || "dreaming",
    priority: doc.priority || "medium",
    estimatedCost:
      doc.estimatedCost != null && !Number.isNaN(Number(doc.estimatedCost))
        ? Number(doc.estimatedCost)
        : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export class WishRepository {
  static async findWishes(
    userId: string,
    query: Partial<WishQueryInput> = {}
  ): Promise<IWish[]> {
    const db = await connectToDatabase();

    if (db) {
      const filter: Record<string, any> = { userId };
      if (query.type && query.type !== "all") {
        filter.type = query.type;
      }
      if (query.status && query.status !== "all") {
        filter.status = query.status;
      }
      if (query.search?.trim()) {
        const regex = new RegExp(escapeRegex(query.search.trim()), "i");
        filter.$or = [{ title: regex }, { description: regex }];
      }

      const docs = await WishModel.find(filter)
        .sort({ startedDateKey: -1, createdAt: -1 })
        .limit(clampQueryLimit(250, 250, 300))
        .lean()
        .exec();
      return docs.map(normalizeWish);
    }

    const searchLower = query.search?.trim().toLowerCase();
    return memoryDb.wishes
      .filter((w) => w.userId === userId)
      .filter((w) => !query.type || query.type === "all" || w.type === query.type)
      .filter((w) => !query.status || query.status === "all" || w.status === query.status)
      .filter((w) => {
        if (!searchLower) return true;
        return (
          w.title.toLowerCase().includes(searchLower) ||
          (w.description || "").toLowerCase().includes(searchLower)
        );
      })
      .sort(
        (a, b) =>
          b.startedDateKey.localeCompare(a.startedDateKey) ||
          b.createdAt.localeCompare(a.createdAt)
      )
      .map(normalizeWish);
  }

  static async getSummary(userId: string): Promise<IWishSummary> {
    const all = await this.findWishes(userId);
    let bigWishes = 0;
    let smallWishes = 0;
    let achievedWishes = 0;
    let activeBigWishes = 0;
    let activeSmallWishes = 0;

    for (const w of all) {
      if (w.status === "achieved") achievedWishes++;
      if (w.type === "big") {
        bigWishes++;
        if (w.status !== "achieved") activeBigWishes++;
      } else {
        smallWishes++;
        if (w.status !== "achieved") activeSmallWishes++;
      }
    }

    return {
      totalWishes: all.length,
      bigWishes,
      smallWishes,
      achievedWishes,
      activeBigWishes,
      activeSmallWishes,
    };
  }

  static async createWish(userId: string, data: CreateWishInput): Promise<IWish> {
    const db = await connectToDatabase();

    if (db) {
      const created = await WishModel.create({
        userId,
        title: data.title,
        type: data.type || "small",
        description: data.description || "",
        url: data.url || "",
        startedDateKey: data.startedDateKey,
        status: data.status || "dreaming",
        priority: data.priority || "medium",
        estimatedCost: data.estimatedCost ?? null,
      });
      return normalizeWish(created.toObject());
    }

    const now = new Date().toISOString();
    const entry = normalizeWish({
      _id: new mongoose.Types.ObjectId().toString(),
      userId,
      title: data.title,
      type: data.type || "small",
      description: data.description || "",
      url: data.url || "",
      startedDateKey: data.startedDateKey,
      status: data.status || "dreaming",
      priority: data.priority || "medium",
      estimatedCost: data.estimatedCost ?? null,
      createdAt: now,
      updatedAt: now,
    });
    memoryDb.wishes.unshift(entry);
    return entry;
  }

  static async updateWish(
    userId: string,
    id: string,
    data: UpdateWishInput
  ): Promise<IWish | null> {
    const db = await connectToDatabase();

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await WishModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: data },
        { new: true }
      )
        .lean()
        .exec();
      return updated ? normalizeWish(updated) : null;
    }

    const idx = memoryDb.wishes.findIndex((w) => w._id === id && w.userId === userId);
    if (idx === -1) return null;
    const updated = normalizeWish({
      ...memoryDb.wishes[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    });
    memoryDb.wishes[idx] = updated;
    return updated;
  }

  static async deleteWish(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await WishModel.deleteOne({ _id: id, userId }).exec();
      return res.deletedCount > 0;
    }

    const before = memoryDb.wishes.length;
    memoryDb.wishes = memoryDb.wishes.filter((w) => !(w._id === id && w.userId === userId));
    return memoryDb.wishes.length < before;
  }
}

import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { ShoppingListModel } from "@/server/models/ShoppingList";
import { memoryDb } from "./memoryStore";
import { escapeRegex } from "@/server/utils/crypto";
import { clampQueryLimit } from "@/server/utils/query-bounds";
import { IShoppingItem, IShoppingList, IShoppingSummary } from "@/types";
import {
  CreateShoppingListInput,
  ShoppingQueryInput,
  UpdateShoppingListInput,
} from "../validators/shopping.validator";

function normalizeItem(item: any): IShoppingItem {
  return {
    _id: item._id ? item._id.toString() : new mongoose.Types.ObjectId().toString(),
    name: String(item.name || ""),
    quantity: item.quantity ? String(item.quantity) : "",
    estimatedPrice:
      item.estimatedPrice != null && !Number.isNaN(Number(item.estimatedPrice))
        ? Number(item.estimatedPrice)
        : null,
    checked: Boolean(item.checked),
  };
}

function normalizeList(doc: any): IShoppingList {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    title: doc.title,
    dateKey: doc.dateKey,
    category: doc.category || "groceries",
    items: Array.isArray(doc.items) ? doc.items.map(normalizeItem) : [],
    notes: doc.notes || "",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

function isListCompleted(list: IShoppingList): boolean {
  return list.items.length > 0 && list.items.every((i) => i.checked);
}

export class ShoppingRepository {
  static async findLists(
    userId: string,
    query: Partial<ShoppingQueryInput> = {}
  ): Promise<IShoppingList[]> {
    const db = await connectToDatabase();
    let lists: IShoppingList[] = [];

    if (db) {
      const filter: Record<string, any> = { userId };
      if (query.category && query.category !== "all") {
        filter.category = query.category;
      }
      if (query.search?.trim()) {
        const regex = new RegExp(escapeRegex(query.search.trim()), "i");
        filter.$or = [{ title: regex }, { "items.name": regex }];
      }

      const docs = await ShoppingListModel.find(filter)
        .sort({ dateKey: -1, createdAt: -1 })
        .limit(clampQueryLimit(200, 200, 250))
        .lean()
        .exec();
      lists = docs.map(normalizeList);
    } else {
      const searchLower = query.search?.trim().toLowerCase();
      lists = memoryDb.shoppingLists
        .filter((l) => l.userId === userId)
        .filter((l) => !query.category || query.category === "all" || l.category === query.category)
        .filter((l) => {
          if (!searchLower) return true;
          return (
            l.title.toLowerCase().includes(searchLower) ||
            l.items.some((it) => it.name.toLowerCase().includes(searchLower))
          );
        })
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.createdAt.localeCompare(a.createdAt))
        .map(normalizeList);
    }

    if (query.status === "completed") {
      return lists.filter(isListCompleted);
    }
    if (query.status === "active") {
      return lists.filter((l) => !isListCompleted(l));
    }
    return lists;
  }

  static async getSummary(userId: string): Promise<IShoppingSummary> {
    const all = await this.findLists(userId);
    let completedLists = 0;
    let totalItems = 0;
    let checkedItems = 0;
    let estimatedTotal = 0;

    for (const list of all) {
      if (isListCompleted(list)) completedLists++;
      for (const item of list.items) {
        totalItems++;
        if (item.checked) checkedItems++;
        if (item.estimatedPrice != null) estimatedTotal += Number(item.estimatedPrice);
      }
    }

    return {
      totalLists: all.length,
      activeLists: all.length - completedLists,
      completedLists,
      totalItems,
      checkedItems,
      estimatedTotal: Math.round(estimatedTotal * 100) / 100,
    };
  }

  static async createList(
    userId: string,
    data: CreateShoppingListInput
  ): Promise<IShoppingList> {
    const db = await connectToDatabase();
    const preparedItems = (data.items || []).map((item) => ({
      _id: item._id && mongoose.Types.ObjectId.isValid(item._id)
        ? new mongoose.Types.ObjectId(item._id)
        : new mongoose.Types.ObjectId(),
      name: item.name,
      quantity: item.quantity || "",
      estimatedPrice: item.estimatedPrice ?? null,
      checked: Boolean(item.checked),
    }));

    if (db) {
      const created = await ShoppingListModel.create({
        userId,
        title: data.title,
        dateKey: data.dateKey,
        category: data.category || "groceries",
        items: preparedItems,
        notes: data.notes || "",
      });
      return normalizeList(created.toObject());
    }

    const now = new Date().toISOString();
    const entry: IShoppingList = normalizeList({
      _id: new mongoose.Types.ObjectId().toString(),
      userId,
      title: data.title,
      dateKey: data.dateKey,
      category: data.category || "groceries",
      items: preparedItems,
      notes: data.notes || "",
      createdAt: now,
      updatedAt: now,
    });
    memoryDb.shoppingLists.unshift(entry);
    return entry;
  }

  static async updateList(
    userId: string,
    id: string,
    data: UpdateShoppingListInput
  ): Promise<IShoppingList | null> {
    const db = await connectToDatabase();

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updatePayload: Record<string, any> = { ...data };
      if (data.items) {
        updatePayload.items = data.items.map((item) => ({
          _id:
            item._id && mongoose.Types.ObjectId.isValid(item._id)
              ? new mongoose.Types.ObjectId(item._id)
              : new mongoose.Types.ObjectId(),
          name: item.name,
          quantity: item.quantity || "",
          estimatedPrice: item.estimatedPrice ?? null,
          checked: Boolean(item.checked),
        }));
      }
      const updated = await ShoppingListModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updatePayload },
        { new: true }
      )
        .lean()
        .exec();
      return updated ? normalizeList(updated) : null;
    }

    const idx = memoryDb.shoppingLists.findIndex((l) => l._id === id && l.userId === userId);
    if (idx === -1) return null;
    const current = memoryDb.shoppingLists[idx];
    const updated = normalizeList({
      ...current,
      ...data,
      items: data.items ? data.items.map(normalizeItem) : current.items,
      updatedAt: new Date().toISOString(),
    });
    memoryDb.shoppingLists[idx] = updated;
    return updated;
  }

  static async toggleItem(
    userId: string,
    listId: string,
    itemId: string,
    checked: boolean
  ): Promise<IShoppingList | null> {
    const db = await connectToDatabase();

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(listId) || !mongoose.Types.ObjectId.isValid(itemId)) {
        return null;
      }
      const updated = await ShoppingListModel.findOneAndUpdate(
        { _id: listId, userId, "items._id": itemId },
        { $set: { "items.$.checked": checked } },
        { new: true }
      )
        .lean()
        .exec();
      return updated ? normalizeList(updated) : null;
    }

    const idx = memoryDb.shoppingLists.findIndex((l) => l._id === listId && l.userId === userId);
    if (idx === -1) return null;
    const list = memoryDb.shoppingLists[idx];
    const nextItems = list.items.map((it) =>
      it._id === itemId ? { ...it, checked } : it
    );
    const updated = normalizeList({
      ...list,
      items: nextItems,
      updatedAt: new Date().toISOString(),
    });
    memoryDb.shoppingLists[idx] = updated;
    return updated;
  }

  static async addItem(
    userId: string,
    listId: string,
    item: { name: string; quantity?: string; estimatedPrice?: number | null }
  ): Promise<IShoppingList | null> {
    const db = await connectToDatabase();
    const newItem = {
      _id: new mongoose.Types.ObjectId(),
      name: item.name,
      quantity: item.quantity || "",
      estimatedPrice: item.estimatedPrice ?? null,
      checked: false,
    };

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(listId)) return null;
      const updated = await ShoppingListModel.findOneAndUpdate(
        { _id: listId, userId },
        { $push: { items: newItem } },
        { new: true }
      )
        .lean()
        .exec();
      return updated ? normalizeList(updated) : null;
    }

    const idx = memoryDb.shoppingLists.findIndex((l) => l._id === listId && l.userId === userId);
    if (idx === -1) return null;
    const list = memoryDb.shoppingLists[idx];
    const updated = normalizeList({
      ...list,
      items: [...list.items, normalizeItem(newItem)],
      updatedAt: new Date().toISOString(),
    });
    memoryDb.shoppingLists[idx] = updated;
    return updated;
  }

  static async removeItem(
    userId: string,
    listId: string,
    itemId: string
  ): Promise<IShoppingList | null> {
    const db = await connectToDatabase();

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(listId) || !mongoose.Types.ObjectId.isValid(itemId)) {
        return null;
      }
      const updated = await ShoppingListModel.findOneAndUpdate(
        { _id: listId, userId },
        { $pull: { items: { _id: new mongoose.Types.ObjectId(itemId) } } },
        { new: true }
      )
        .lean()
        .exec();
      return updated ? normalizeList(updated) : null;
    }

    const idx = memoryDb.shoppingLists.findIndex((l) => l._id === listId && l.userId === userId);
    if (idx === -1) return null;
    const list = memoryDb.shoppingLists[idx];
    const updated = normalizeList({
      ...list,
      items: list.items.filter((it) => it._id !== itemId),
      updatedAt: new Date().toISOString(),
    });
    memoryDb.shoppingLists[idx] = updated;
    return updated;
  }

  static async deleteList(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await ShoppingListModel.deleteOne({ _id: id, userId }).exec();
      return res.deletedCount > 0;
    }

    const before = memoryDb.shoppingLists.length;
    memoryDb.shoppingLists = memoryDb.shoppingLists.filter(
      (l) => !(l._id === id && l.userId === userId)
    );
    return memoryDb.shoppingLists.length < before;
  }
}

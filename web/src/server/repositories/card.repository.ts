import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { CardModel } from "@/server/models/Card";
import { memoryDb } from "./memoryStore";
import { ISavedCard } from "@/types";
import { CreateCardInput, UpdateCardInput } from "../validators/card.validator";
import { decryptSensitive, encryptSensitive } from "@/server/utils/crypto";

function normalizeCard(doc: any): ISavedCard {
  const decryptedNumber = decryptSensitive(String(doc.cardNumber || ""));
  const rawNumber = decryptedNumber.replace(/\s+/g, "");
  const last4 = doc.last4 || rawNumber.slice(-4);
  const decryptedCvv = doc.cvv ? decryptSensitive(String(doc.cvv)) : "";
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    nickname: doc.nickname,
    cardholderName: doc.cardholderName,
    bankName: doc.bankName,
    cardType: doc.cardType || "credit",
    network: doc.network || "visa",
    cardNumber: rawNumber,
    last4,
    expiryMonth: doc.expiryMonth,
    expiryYear: doc.expiryYear,
    cvv: decryptedCvv,
    billingCycleDay: doc.billingCycleDay ?? null,
    creditLimit: doc.creditLimit ?? null,
    color: doc.color || "#4F46E5",
    isDefault: !!doc.isDefault,
    notes: doc.notes || "",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export class CardRepository {
  static async findCards(
    userId: string,
    filters?: { cardType?: string; search?: string }
  ): Promise<ISavedCard[]> {
    const db = await connectToDatabase();
    let list: ISavedCard[] = [];

    if (db) {
      const query: any = { userId };
      if (filters?.cardType && filters.cardType !== "all") {
        query.cardType = filters.cardType;
      }
      const docs = await CardModel.find(query)
        .sort({ isDefault: -1, createdAt: -1 })
        .lean()
        .exec();
      list = docs.map(normalizeCard);
    } else {
      list = memoryDb.cards
        .filter((c) => c.userId === userId)
        .map(normalizeCard);

      if (filters?.cardType && filters.cardType !== "all") {
        list = list.filter((c) => c.cardType === filters.cardType);
      }

      list.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (c) =>
          c.nickname.toLowerCase().includes(q) ||
          c.bankName.toLowerCase().includes(q) ||
          c.cardholderName.toLowerCase().includes(q) ||
          c.last4.includes(q)
      );
    }

    return list;
  }

  static async findById(userId: string, id: string): Promise<ISavedCard | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await CardModel.findOne({ _id: id, userId }).lean().exec();
      return doc ? normalizeCard(doc) : null;
    }

    const found = memoryDb.cards.find((c) => c._id === id && c.userId === userId);
    return found ? normalizeCard(found) : null;
  }

  static async createCard(userId: string, input: CreateCardInput): Promise<ISavedCard> {
    const cleanNumber = input.cardNumber.replace(/\s+/g, "");
    const last4 = cleanNumber.slice(-4);
    const db = await connectToDatabase();

    if (db) {
      if (input.isDefault) {
        await CardModel.updateMany({ userId }, { $set: { isDefault: false } }).exec();
      }
      const doc = await CardModel.create({
        ...input,
        userId,
        cardNumber: encryptSensitive(cleanNumber),
        cvv: input.cvv ? encryptSensitive(input.cvv) : "",
        last4,
      });
      return normalizeCard(doc.toObject());
    }

    if (input.isDefault) {
      memoryDb.cards.forEach((c) => {
        if (c.userId === userId) c.isDefault = false;
      });
    }

    const now = new Date().toISOString();
    const created = normalizeCard({
      ...input,
      _id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      cardNumber: cleanNumber,
      last4,
      createdAt: now,
      updatedAt: now,
    });
    memoryDb.cards.unshift(created);
    return created;
  }

  static async updateCard(
    userId: string,
    id: string,
    input: UpdateCardInput
  ): Promise<ISavedCard | null> {
    const db = await connectToDatabase();
    const updateData: any = { ...input };
    delete updateData.userId;
    delete updateData._id;

    if (updateData.cardNumber) {
      const cleanNumber = String(updateData.cardNumber).replace(/\s+/g, "");
      updateData.last4 = cleanNumber.slice(-4);
      if (db) {
        updateData.cardNumber = encryptSensitive(cleanNumber);
      } else {
        updateData.cardNumber = cleanNumber;
      }
    }
    if (updateData.cvv !== undefined && db) {
      updateData.cvv = updateData.cvv ? encryptSensitive(String(updateData.cvv)) : "";
    }

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      if (updateData.isDefault) {
        await CardModel.updateMany({ userId }, { $set: { isDefault: false } }).exec();
      }
      const doc = await CardModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .lean()
        .exec();

      return doc ? normalizeCard(doc) : null;
    }

    const index = memoryDb.cards.findIndex((c) => c._id === id && c.userId === userId);
    if (index === -1) return null;

    if (updateData.isDefault) {
      memoryDb.cards.forEach((c) => {
        if (c.userId === userId) c.isDefault = false;
      });
    }

    const existing = memoryDb.cards[index];
    const updated = normalizeCard({
      ...existing,
      ...updateData,
      updatedAt: new Date().toISOString(),
    });
    memoryDb.cards[index] = updated;
    return updated;
  }

  static async deleteCard(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await CardModel.deleteOne({ _id: id, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    const initialLength = memoryDb.cards.length;
    memoryDb.cards = memoryDb.cards.filter((c) => !(c._id === id && c.userId === userId));
    return memoryDb.cards.length < initialLength;
  }
}

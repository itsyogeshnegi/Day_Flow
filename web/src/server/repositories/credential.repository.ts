import mongoose from "mongoose";
import { connectToDatabase } from "@/server/db/mongodb";
import { CredentialModel } from "@/server/models/Credential";
import { memoryDb } from "./memoryStore";
import { ICredential } from "@/types";
import { CreateCredentialInput, UpdateCredentialInput } from "../validators/credential.validator";
import { decryptSensitive, encryptSensitive } from "@/server/utils/crypto";

function normalizeCredential(
  doc: any,
  options?: { includeSecret?: boolean }
): ICredential {
  const decryptedUser = decryptSensitive(String(doc.usernameOrId || ""));
  const decryptedNotes = doc.notes ? decryptSensitive(String(doc.notes)) : "";
  const decryptedPassword = options?.includeSecret
    ? decryptSensitive(String(doc.password || ""))
    : undefined;

  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    platform: doc.platform,
    label: doc.label || "",
    category: doc.category || "work",
    usernameOrId: decryptedUser,
    ...(options?.includeSecret ? { password: decryptedPassword } : {}),
    maskedPassword: "••••••••••••",
    hasPassword: Boolean(doc.password),
    websiteUrl: doc.websiteUrl || "",
    notes: decryptedNotes,
    color: doc.color || "#6366f1",
    isFavorite: Boolean(doc.isFavorite),
    lastRotatedAt: doc.lastRotatedAt
      ? new Date(doc.lastRotatedAt).toISOString()
      : undefined,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}

export class CredentialRepository {
  static async findCredentials(
    userId: string,
    filters?: { category?: string; search?: string }
  ): Promise<ICredential[]> {
    const db = await connectToDatabase();
    let list: ICredential[] = [];

    if (db) {
      const query: any = { userId };
      if (filters?.category && filters.category !== "all") {
        query.category = filters.category;
      }
      const docs = await CredentialModel.find(query)
        .sort({ isFavorite: -1, updatedAt: -1 })
        .lean()
        .exec();
      list = docs.map((d) => normalizeCredential(d, { includeSecret: false }));
    } else {
      list = memoryDb.credentials
        .filter((c) => c.userId === userId)
        .map((d) => normalizeCredential(d, { includeSecret: false }));

      if (filters?.category && filters.category !== "all") {
        list = list.filter((c) => c.category === filters.category);
      }

      list.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (c) =>
          c.platform.toLowerCase().includes(q) ||
          (c.label || "").toLowerCase().includes(q) ||
          c.usernameOrId.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
      );
    }

    return list;
  }

  static async findById(
    userId: string,
    id: string,
    options?: { includeSecret?: boolean }
  ): Promise<ICredential | null> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await CredentialModel.findOne({ _id: id, userId }).lean().exec();
      return doc ? normalizeCredential(doc, options) : null;
    }

    const found = memoryDb.credentials.find((c) => c._id === id && c.userId === userId);
    return found ? normalizeCredential(found, options) : null;
  }

  static async createCredential(
    userId: string,
    input: CreateCredentialInput
  ): Promise<ICredential> {
    const db = await connectToDatabase();
    const encryptedUser = encryptSensitive(input.usernameOrId);
    const encryptedPass = encryptSensitive(input.password);
    const encryptedNotes = input.notes ? encryptSensitive(input.notes) : "";

    if (db) {
      const doc = await CredentialModel.create({
        ...input,
        userId,
        usernameOrId: encryptedUser,
        password: encryptedPass,
        notes: encryptedNotes,
        lastRotatedAt: new Date(),
      });
      return normalizeCredential(doc.toObject(), { includeSecret: false });
    }

    const now = new Date().toISOString();
    const raw = {
      ...input,
      _id: `cred_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      usernameOrId: encryptedUser,
      password: encryptedPass,
      notes: encryptedNotes,
      lastRotatedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    memoryDb.credentials.unshift(raw);
    return normalizeCredential(raw, { includeSecret: false });
  }

  static async updateCredential(
    userId: string,
    id: string,
    input: UpdateCredentialInput
  ): Promise<ICredential | null> {
    const db = await connectToDatabase();
    const updateData: any = { ...input };
    delete updateData.userId;
    delete updateData._id;

    if (typeof input.usernameOrId === "string") {
      updateData.usernameOrId = encryptSensitive(input.usernameOrId);
    }
    if (typeof input.password === "string" && input.password.length > 0) {
      updateData.password = encryptSensitive(input.password);
      updateData.lastRotatedAt = new Date();
    } else {
      delete updateData.password;
    }
    if (typeof input.notes === "string") {
      updateData.notes = input.notes ? encryptSensitive(input.notes) : "";
    }

    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await CredentialModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .lean()
        .exec();

      return doc ? normalizeCredential(doc, { includeSecret: false }) : null;
    }

    const index = memoryDb.credentials.findIndex((c) => c._id === id && c.userId === userId);
    if (index === -1) return null;

    const existing = memoryDb.credentials[index];
    const updatedRaw = {
      ...existing,
      ...updateData,
      lastRotatedAt: updateData.lastRotatedAt
        ? new Date(updateData.lastRotatedAt).toISOString()
        : existing.lastRotatedAt,
      updatedAt: new Date().toISOString(),
    };
    memoryDb.credentials[index] = updatedRaw;
    return normalizeCredential(updatedRaw, { includeSecret: false });
  }

  static async deleteCredential(userId: string, id: string): Promise<boolean> {
    const db = await connectToDatabase();
    if (db) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await CredentialModel.deleteOne({ _id: id, userId }).exec();
      return (res.deletedCount || 0) > 0;
    }

    const initialLength = memoryDb.credentials.length;
    memoryDb.credentials = memoryDb.credentials.filter(
      (c) => !(c._id === id && c.userId === userId)
    );
    return memoryDb.credentials.length < initialLength;
  }
}

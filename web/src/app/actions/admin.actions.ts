"use server";

import crypto from "crypto";
import { z } from "zod";
import { requireAdmin, PRIMARY_ADMIN_EMAIL } from "@/lib/admin";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";
import { hashPassword } from "@/lib/session";
import { decryptSensitive, encryptSensitive } from "@/server/utils/crypto";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { serialize } from "./_action-utils";

const createManagedUserSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
  role: z.enum(["user", "admin"]).optional().default("user"),
});

const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
});

export async function listAdminUsersAction() {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) {
    throw new Error(adminCheck.error);
  }

  const db = await connectToDatabase();
  if (db) {
    const users = await UserModel.find({})
      .select("userId name email role createdAt +adminProvisionedPasswordEnc")
      .sort({ createdAt: -1 })
      .lean();

    return serialize(
      users.map((u: any) => ({
        _id: u._id.toString(),
        userId: u.userId,
        name: u.name || "DayFlow User",
        email: u.email,
        role: u.role || "user",
        provisionedPassword: u.adminProvisionedPasswordEnc
          ? decryptSensitive(u.adminProvisionedPasswordEnc)
          : null,
        createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
      }))
    );
  }

  return serialize(
    memoryDb.users.map((u: any) => ({
      _id: u._id,
      userId: u.userId,
      name: u.name || "DayFlow User",
      email: u.email,
      role: u.role || "user",
      provisionedPassword: u.adminProvisionedPasswordEnc
        ? decryptSensitive(u.adminProvisionedPasswordEnc)
        : null,
      createdAt: u.createdAt,
    }))
  );
}

export async function createAdminUserAction(input: {
  name: string;
  email: string;
  password: string;
  role?: "user" | "admin";
}) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) {
    throw new Error(adminCheck.error);
  }

  const rateLimit = checkRateLimit(`${adminCheck.user.userId}:admin_create_user`, 30, 60 * 1000);
  if (!rateLimit.success) {
    throw new Error("Rate limit exceeded. Please try again in a minute.");
  }

  const parsed = createManagedUserSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  const { name, email, password, role } = parsed.data;
  const userId = `user_${crypto.randomBytes(10).toString("hex")}`;
  const passwordHash = hashPassword(password);
  const adminProvisionedPasswordEnc = encryptSensitive(password);

  const defaultFocusSettings = {
    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    longBreakInterval: 4,
    autoStartBreaks: false,
    autoStartFocus: false,
    soundEnabled: true,
    notificationEnabled: true,
    dailyFocusGoalMinutes: 100,
  };

  const db = await connectToDatabase();
  if (db) {
    const existing = await UserModel.findOne({ email }).select("_id").lean();
    if (existing) {
      throw new Error("An account with this email already exists.");
    }

    const created = await UserModel.create({
      userId,
      name,
      email,
      passwordHash,
      adminProvisionedPasswordEnc,
      role,
      avatarUrl: "",
      timezone: "Asia/Kolkata",
      theme: "system",
      focusSettings: defaultFocusSettings,
    });

    return serialize({
      _id: created._id.toString(),
      userId: created.userId,
      name: created.name,
      email: created.email,
      role: created.role || "user",
      provisionedPassword: password,
      createdAt: created.createdAt
        ? new Date(created.createdAt).toISOString()
        : new Date().toISOString(),
    });
  }

  if (memoryDb.users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error("An account with this email already exists.");
  }

  const memUser: any = {
    _id: `user_${Date.now()}`,
    userId,
    name,
    email,
    passwordHash,
    adminProvisionedPasswordEnc,
    role,
    avatarUrl: "",
    timezone: "Asia/Kolkata",
    theme: "system",
    focusSettings: defaultFocusSettings,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  memoryDb.users.unshift(memUser);

  return serialize({
    _id: memUser._id,
    userId: memUser.userId,
    name: memUser.name,
    email: memUser.email,
    role: memUser.role,
    provisionedPassword: password,
    createdAt: memUser.createdAt,
  });
}

export async function resetAdminUserPasswordAction(targetUserId: string, password: string) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) {
    throw new Error(adminCheck.error);
  }

  const parsed = resetPasswordSchema.safeParse({ password });
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  const passwordHash = hashPassword(parsed.data.password);
  const adminProvisionedPasswordEnc = encryptSensitive(parsed.data.password);

  const db = await connectToDatabase();
  if (db) {
    const updated = await UserModel.findOneAndUpdate(
      { userId: targetUserId },
      { $set: { passwordHash, adminProvisionedPasswordEnc } },
      { new: true }
    )
      .select("userId name email role createdAt")
      .lean();

    if (!updated) {
      throw new Error("User not found");
    }

    return serialize({
      userId: updated.userId,
      name: updated.name,
      email: updated.email,
      role: updated.role || "user",
      provisionedPassword: parsed.data.password,
    });
  }

  const idx = memoryDb.users.findIndex((u) => u.userId === targetUserId);
  if (idx === -1) {
    throw new Error("User not found");
  }
  const memUser: any = memoryDb.users[idx];
  memUser.passwordHash = passwordHash;
  memUser.adminProvisionedPasswordEnc = adminProvisionedPasswordEnc;
  memUser.updatedAt = new Date().toISOString();

  return serialize({
    userId: memUser.userId,
    name: memUser.name,
    email: memUser.email,
    role: memUser.role || "user",
    provisionedPassword: parsed.data.password,
  });
}

export async function deleteAdminUserAction(targetUserId: string) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) {
    throw new Error(adminCheck.error);
  }

  if (targetUserId === adminCheck.user.userId) {
    throw new Error("You cannot delete your own admin account.");
  }

  const db = await connectToDatabase();
  if (db) {
    const target = await UserModel.findOne({ userId: targetUserId })
      .select("userId email role")
      .lean();
    if (!target) {
      throw new Error("User not found");
    }
    if (target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL || target.role === "admin") {
      throw new Error("Admin accounts cannot be deleted.");
    }
    await UserModel.deleteOne({ userId: targetUserId });
    return { deleted: true };
  }

  const target = memoryDb.users.find((u) => u.userId === targetUserId);
  if (!target) {
    throw new Error("User not found");
  }
  if (target.email.toLowerCase() === PRIMARY_ADMIN_EMAIL || target.role === "admin") {
    throw new Error("Admin accounts cannot be deleted.");
  }
  memoryDb.users = memoryDb.users.filter((u) => u.userId !== targetUserId);
  return { deleted: true };
}

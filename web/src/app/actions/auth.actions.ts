"use server";

import { cookies } from "next/headers";
import { currentUser } from "@clerk/nextjs/server";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";
import { IUser } from "@/types";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "@/lib/session";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getSessionExpiryAction(): Promise<{
  expiresAt: number | null;
  maxAgeSeconds: number;
}> {
  try {
    const cookieToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
    if (!cookieToken) {
      return { expiresAt: null, maxAgeSeconds: SESSION_MAX_AGE_SECONDS };
    }
    const session = verifySessionToken(cookieToken);
    if (!session) {
      return { expiresAt: 0, maxAgeSeconds: SESSION_MAX_AGE_SECONDS };
    }
    const absoluteExp = Math.min(session.exp, session.iat + SESSION_MAX_AGE_SECONDS);
    return {
      expiresAt: absoluteExp * 1000,
      maxAgeSeconds: SESSION_MAX_AGE_SECONDS,
    };
  } catch {
    return { expiresAt: null, maxAgeSeconds: SESSION_MAX_AGE_SECONDS };
  }
}

async function resolveClerkProfile() {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return null;
    const fullName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim();
    const primaryEmail =
      clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
      clerkUser.emailAddresses?.[0]?.emailAddress;
    return {
      name: fullName || clerkUser.username || undefined,
      email: primaryEmail || undefined,
      avatarUrl: clerkUser.imageUrl || undefined,
    };
  } catch {
    return null;
  }
}

export async function getMeAction(): Promise<IUser> {
  const user = await requireAuthUser();
  const clerkProfile = await resolveClerkProfile();

  const db = await connectToDatabase();
  if (db) {
    let dbUser: any = await UserModel.findOne({ userId: user.userId })
      .select("-passwordHash -adminProvisionedPasswordEnc")
      .lean();

    if (!dbUser) {
      const created = await UserModel.create({
        userId: user.userId,
        email: clerkProfile?.email || user.email || "user@dayflow.dev",
        name: clerkProfile?.name || user.name || "DayFlow User",
        avatarUrl: clerkProfile?.avatarUrl || "",
        timezone: "Asia/Kolkata",
        theme: "system",
        focusSettings: {
          focusDuration: 25,
          shortBreakDuration: 5,
          longBreakDuration: 15,
          longBreakInterval: 4,
          autoStartBreaks: false,
          autoStartFocus: false,
          soundEnabled: true,
          notificationEnabled: true,
          dailyFocusGoalMinutes: 100,
        },
      });
      const obj = created.toObject();
      delete obj.passwordHash;
      delete obj.adminProvisionedPasswordEnc;
      dbUser = obj;
    }

    return serialize(dbUser) as unknown as IUser;
  }

  let userData = memoryDb.users.find((u) => u.userId === user.userId);
  if (!userData) {
    userData = {
      _id: `user_${Date.now()}`,
      userId: user.userId,
      email: clerkProfile?.email || user.email || "user@dayflow.dev",
      name: clerkProfile?.name || user.name || "DayFlow User",
      avatarUrl: clerkProfile?.avatarUrl || "",
      timezone: "Asia/Kolkata",
      theme: "system",
      focusSettings: {
        focusDuration: 25,
        shortBreakDuration: 5,
        longBreakDuration: 15,
        longBreakInterval: 4,
        autoStartBreaks: false,
        autoStartFocus: false,
        soundEnabled: true,
        notificationEnabled: true,
        dailyFocusGoalMinutes: 100,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memoryDb.users.push(userData);
  }

  return serialize(userData);
}

export async function updateMeAction(updates: {
  name?: string;
  email?: string;
  avatarUrl?: string;
  timezone?: string;
  theme?: "light" | "dark" | "system";
}): Promise<IUser> {
  const user = await requireAuthUser();

  const updateFields: Record<string, any> = {};
  if (typeof updates.name === "string" && updates.name.trim()) {
    updateFields.name = updates.name.trim().slice(0, 100);
  }
  if (typeof updates.email === "string" && updates.email.trim()) {
    updateFields.email = updates.email.trim().slice(0, 150);
  }
  if (typeof updates.avatarUrl === "string") {
    updateFields.avatarUrl = updates.avatarUrl.trim().slice(0, 500);
  }
  if (typeof updates.timezone === "string" && updates.timezone.trim()) {
    updateFields.timezone = updates.timezone.trim().slice(0, 60);
  }
  if (updates.theme === "light" || updates.theme === "dark" || updates.theme === "system") {
    updateFields.theme = updates.theme;
  }

  const db = await connectToDatabase();
  if (db) {
    const updated = await UserModel.findOneAndUpdate(
      { userId: user.userId },
      { $set: updateFields },
      { new: true }
    )
      .select("-passwordHash -adminProvisionedPasswordEnc")
      .lean();

    if (!updated) {
      throw new Error("User profile not found");
    }
    return serialize(updated) as unknown as IUser;
  }

  const idx = memoryDb.users.findIndex((u) => u.userId === user.userId);
  if (idx === -1) {
    throw new Error("User profile not found");
  }
  memoryDb.users[idx] = {
    ...memoryDb.users[idx],
    ...updateFields,
    updatedAt: new Date().toISOString(),
  };
  return serialize(memoryDb.users[idx]);
}

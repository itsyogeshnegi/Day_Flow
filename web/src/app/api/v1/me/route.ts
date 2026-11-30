import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";

export const dynamic = "force-dynamic";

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

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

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
        dbUser = created.toObject();
      }
      return NextResponse.json({ success: true, data: dbUser });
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

    return NextResponse.json({ success: true, data: userData });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Request body is required" }, { status: 400 });
    }

    const updateData: any = {};
    if (typeof body.name === "string") updateData.name = body.name.trim();
    if (typeof body.email === "string") updateData.email = body.email.trim();
    if (typeof body.avatarUrl === "string") updateData.avatarUrl = body.avatarUrl.trim();
    if (typeof body.timezone === "string") updateData.timezone = body.timezone.trim();
    if (body.theme !== undefined) updateData.theme = body.theme;
    if (body.focusSettings !== undefined) updateData.focusSettings = body.focusSettings;

    const db = await connectToDatabase();
    if (db) {
      const clerkProfile = await resolveClerkProfile();
      const setOnInsert: any = { userId: user.userId };
      if (!updateData.email) {
        setOnInsert.email = clerkProfile?.email || user.email || "user@dayflow.dev";
      }
      if (!updateData.name) {
        setOnInsert.name = clerkProfile?.name || user.name || "DayFlow User";
      }

      const updated = await UserModel.findOneAndUpdate(
        { userId: user.userId },
        { $set: updateData, $setOnInsert: setOnInsert },
        { new: true, upsert: true }
      )
        .select("-passwordHash -adminProvisionedPasswordEnc")
        .lean();
      return NextResponse.json({ success: true, data: updated });
    }

    let existing = memoryDb.users.find((u) => u.userId === user.userId);
    if (!existing) {
      existing = {
        _id: `user_${Date.now()}`,
        userId: user.userId,
        email: updateData.email || user.email || "user@dayflow.dev",
        name: updateData.name || user.name || "DayFlow User",
        avatarUrl: updateData.avatarUrl || "",
        timezone: "Asia/Kolkata",
        theme: "system",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      memoryDb.users.push(existing);
    }
    Object.assign(existing, updateData, { updatedAt: new Date().toISOString() });
    return NextResponse.json({ success: true, data: existing });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

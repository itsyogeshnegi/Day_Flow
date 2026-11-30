import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";
import { hashPassword } from "@/lib/session";
import { decryptSensitive, encryptSensitive } from "@/server/utils/crypto";
import { checkRateLimit } from "@/server/utils/rate-limit";

export const dynamic = "force-dynamic";

const createManagedUserSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
  role: z.enum(["user", "admin"]).optional().default("user"),
});

export async function GET(req: NextRequest) {
  try {
    const adminCheck = await requireAdmin(req);
    if (!adminCheck.ok) {
      return NextResponse.json(
        { success: false, error: adminCheck.error },
        { status: adminCheck.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const db = await connectToDatabase();
    if (db) {
      const users = await UserModel.find({})
        .select("userId name email role createdAt +adminProvisionedPasswordEnc")
        .sort({ createdAt: -1 })
        .lean();

      const sanitized = users.map((u: any) => ({
        _id: u._id.toString(),
        userId: u.userId,
        name: u.name || "DayFlow User",
        email: u.email,
        role: u.role || "user",
        provisionedPassword: u.adminProvisionedPasswordEnc
          ? decryptSensitive(u.adminProvisionedPasswordEnc)
          : null,
        createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
      }));

      return NextResponse.json(
        { success: true, data: sanitized },
        { status: 200, headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
      );
    }

    const memList = memoryDb.users.map((u: any) => ({
      _id: u._id,
      userId: u.userId,
      name: u.name || "DayFlow User",
      email: u.email,
      role: u.role || "user",
      provisionedPassword: u.adminProvisionedPasswordEnc
        ? decryptSensitive(u.adminProvisionedPasswordEnc)
        : null,
      createdAt: u.createdAt,
    }));

    return NextResponse.json(
      { success: true, data: memList },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/v1/admin/users error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load accounts" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const adminCheck = await requireAdmin(req);
    if (!adminCheck.ok) {
      return NextResponse.json(
        { success: false, error: adminCheck.error },
        { status: adminCheck.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rl = checkRateLimit(`${adminCheck.user.userId}:admin_create_user`, 20, 60 * 1000);
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: "Too many requests. Please wait a moment." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Request body is required" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const parsed = createManagedUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { name, email, password, role } = parsed.data;
    const passwordHash = await hashPassword(password);
    const adminProvisionedPasswordEnc = encryptSensitive(password);
    const userId = `user_${crypto.randomUUID()}`;

    const db = await connectToDatabase();
    if (db) {
      const existing = await UserModel.findOne({ email }).lean();
      if (existing) {
        return NextResponse.json(
          { success: false, error: "An account with this email already exists" },
          { status: 409, headers: { "Cache-Control": "no-store" } }
        );
      }

      const created = await UserModel.create({
        userId,
        name,
        email,
        passwordHash,
        adminProvisionedPasswordEnc,
        role,
        timezone: "Asia/Kolkata",
        theme: "system",
      });

      return NextResponse.json(
        {
          success: true,
          data: {
            _id: created._id.toString(),
            userId: created.userId,
            name: created.name,
            email: created.email,
            role: created.role,
            provisionedPassword: password,
            createdAt: created.createdAt.toISOString(),
          },
        },
        { status: 201, headers: { "Cache-Control": "no-store" } }
      );
    }

    const existsMem = memoryDb.users.find((u) => u.email.toLowerCase() === email);
    if (existsMem) {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists" },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    const now = new Date().toISOString();
    const newMem: any = {
      _id: `user_${Date.now()}`,
      userId,
      name,
      email,
      passwordHash,
      adminProvisionedPasswordEnc,
      role,
      timezone: "Asia/Kolkata",
      theme: "system",
      createdAt: now,
      updatedAt: now,
    };
    memoryDb.users.unshift(newMem);

    return NextResponse.json(
      {
        success: true,
        data: {
          _id: newMem._id,
          userId: newMem.userId,
          name: newMem.name,
          email: newMem.email,
          role: newMem.role,
          provisionedPassword: password,
          createdAt: now,
        },
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("POST /api/v1/admin/users error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create account" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

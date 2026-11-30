import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { checkRateLimit } from "@/server/utils/rate-limit";
import {
  getSessionCookieOptions,
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/session";

export const dynamic = "force-dynamic";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200),
});

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    const rl = checkRateLimit(`auth_register:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: "Too many registration attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": Math.ceil(rl.resetMs / 1000).toString(),
          },
        }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid request payload" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { name, email, password } = parsed.data;
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, error: "Database connection required for registration" },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const existing = await UserModel.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists" },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    const passwordHash = await hashPassword(password);
    const userId = `user_${crypto.randomUUID()}`;

    // Always force role: "user" on self-registration (prevent privilege escalation)
    const created = await UserModel.create({
      userId,
      email,
      name,
      passwordHash,
      role: "user",
      timezone: "Asia/Kolkata",
      theme: "system",
    });

    const token = signSessionToken({
      userId: created.userId,
      email: created.email,
      role: "user",
    });

    const response = NextResponse.json(
      {
        success: true,
        data: {
          userId: created.userId,
          email: created.email,
          name: created.name,
          role: "user",
        },
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { success: false, error: "Registration failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

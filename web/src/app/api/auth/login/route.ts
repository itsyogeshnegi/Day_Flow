import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyBotId } from "@/lib/botid";
import { connectToDatabase } from "@/server/db/mongodb";
import { UserModel } from "@/server/models/User";
import { memoryDb } from "@/server/repositories/memoryStore";
import { checkRateLimit } from "@/server/utils/rate-limit";
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifyPassword,
} from "@/lib/session";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required").max(200),
});

export async function POST(req: NextRequest) {
  try {
    const verification = await verifyBotId();
    if (verification.isBot) {
      return NextResponse.json(
        { success: false, error: "Access denied" },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid request payload" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { email, password } = parsed.data;

    // Brute-force protection: 10 attempts per 15 minutes per IP + email
    const rl = checkRateLimit(`auth_login:${ip}:${email}`, 10, 15 * 60 * 1000);
    if (!rl.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many sign-in attempts. Please try again later.",
        },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": Math.ceil(rl.resetMs / 1000).toString(),
          },
        }
      );
    }

    const db = await connectToDatabase();
    let userRecord: {
      userId: string;
      email: string;
      name?: string;
      role?: "admin" | "user";
      passwordHash?: string;
    } | null = null;

    if (db) {
      userRecord = await UserModel.findOne({ email })
        .select("+passwordHash")
        .lean();
    } else {
      userRecord = (memoryDb.users.find((u) => u.email.toLowerCase() === email) as any) || null;
    }

    if (!userRecord || !userRecord.passwordHash) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const isValid = await verifyPassword(password, userRecord.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const role = userRecord.role === "admin" ? "admin" : "user";
    const token = signSessionToken({
      userId: userRecord.userId,
      email: userRecord.email,
      role,
    });
    const sessionExpiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;

    const response = NextResponse.json(
      {
        success: true,
        data: {
          userId: userRecord.userId,
          email: userRecord.email,
          name: userRecord.name || "DayFlow User",
          role,
          sessionExpiresAt,
          token,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { success: false, error: "Authentication failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

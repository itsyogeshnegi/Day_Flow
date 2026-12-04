import { NextRequest } from "next/server";
import crypto from "crypto";
import { getAuthenticatedUser } from "@/lib/auth";
import { WebPushService } from "@/server/services/web-push.service";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

function hasValidCronSecret(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) return false;
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return false;
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function handleDispatch(req: NextRequest) {
  try {
    const isCron = hasValidCronSecret(req);
    let targetUserId: string | undefined;

    if (!isCron) {
      const user = await getAuthenticatedUser(req);
      if (!user) return errorResponse("Unauthorized", 401);
      targetUserId = user.userId;
    }

    const result = await WebPushService.dispatchDueReminders(targetUserId);
    return successResponse(result);
  } catch (error: any) {
    console.error("Push dispatch error:", error);
    return errorResponse(error.message || "Failed to dispatch push notifications", 500);
  }
}

export async function GET(req: NextRequest) {
  return handleDispatch(req);
}

export async function POST(req: NextRequest) {
  return handleDispatch(req);
}

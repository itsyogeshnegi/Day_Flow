import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { isWebPushConfigured, WebPushService } from "@/server/services/web-push.service";
import { checkRateLimit } from "@/server/utils/rate-limit";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse("Unauthorized", 401);

    const rl = checkRateLimit(`${user.userId}:push_test`, 10, 60 * 1000);
    if (!rl.success) {
      return errorResponse("Too many test notifications. Please wait a minute.", 429);
    }

    if (!isWebPushConfigured()) {
      return errorResponse("Web Push VAPID keys are not configured on the server.", 503);
    }

    const result = await WebPushService.sendToUser(user.userId, {
      title: "DayFlow Push Active",
      body: "Lock-screen notifications are working on this device!",
      url: "/today",
      tag: "dayflow-test",
    });

    if (result.sent === 0) {
      return errorResponse(
        "No active push subscription found for your account. Enable Phone Push on this device first.",
        400
      );
    }

    return successResponse(result);
  } catch (error: any) {
    console.error("POST /api/v1/push/test error:", error);
    return errorResponse(error.message || "Failed to send test push", 500);
  }
}

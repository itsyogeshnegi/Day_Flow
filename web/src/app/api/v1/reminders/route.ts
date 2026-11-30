import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { ReminderRepository } from "@/server/repositories/reminder.repository";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "30", 10);

    const reminders = await ReminderRepository.getUserReminders(user.userId, limit);
    return successResponse(reminders);
  } catch (error: any) {
    console.error("GET /api/v1/reminders error:", error);
    return errorResponse(error.message || "Failed to fetch reminders", 500);
  }
}

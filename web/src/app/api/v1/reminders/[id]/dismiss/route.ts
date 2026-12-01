import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { ReminderRepository } from "@/server/repositories/reminder.repository";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: reminderId } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const dismissed = await ReminderRepository.dismissReminder(user.userId, reminderId);
    if (!dismissed) {
      return errorResponse("Reminder not found", 404);
    }

    return successResponse(dismissed);
  } catch (error: any) {
    console.error(`POST /api/v1/reminders/${reminderId}/dismiss error:`, error);
    return errorResponse(error.message || "Failed to dismiss reminder", 500);
  }
}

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

    const acknowledged = await ReminderRepository.acknowledgeReminder(user.userId, reminderId);
    if (!acknowledged) {
      return errorResponse("Reminder not found", 404);
    }

    return successResponse(acknowledged);
  } catch (error: any) {
    console.error(`POST /api/v1/reminders/${reminderId}/acknowledge error:`, error);
    return errorResponse(error.message || "Failed to acknowledge reminder", 500);
  }
}

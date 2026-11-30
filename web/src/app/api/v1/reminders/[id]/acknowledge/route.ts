import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { ReminderRepository } from "@/server/repositories/reminder.repository";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const reminderId = params.id;
    const acknowledged = await ReminderRepository.acknowledgeReminder(user.userId, reminderId);
    if (!acknowledged) {
      return errorResponse("Reminder not found", 404);
    }

    return successResponse(acknowledged);
  } catch (error: any) {
    console.error(`POST /api/v1/reminders/${params.id}/acknowledge error:`, error);
    return errorResponse(error.message || "Failed to acknowledge reminder", 500);
  }
}

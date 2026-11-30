import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { ReminderRepository } from "@/server/repositories/reminder.repository";
import { dueRemindersQuerySchema } from "@/server/validators/reminder.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const parsed = dueRemindersQuerySchema.safeParse({
      now: searchParams.get("now") || undefined,
    });

    const now = parsed.success && parsed.data.now ? new Date(parsed.data.now) : new Date();

    const dueReminders = await ReminderRepository.findDueReminders(user.userId, now);
    return successResponse(dueReminders);
  } catch (error: any) {
    console.error("GET /api/v1/reminders/due error:", error);
    return errorResponse(error.message || "Failed to fetch due reminders", 500);
  }
}

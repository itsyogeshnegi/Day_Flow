import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { CalendarService } from "@/server/services/calendar.service";
import { calendarQuerySchema } from "@/server/validators/calendar.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const parsed = calendarQuerySchema.safeParse({
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      timezone: searchParams.get("timezone") || "Asia/Kolkata",
      includeTasks: searchParams.get("includeTasks") || undefined,
      includeEvents: searchParams.get("includeEvents") || undefined,
      category: searchParams.get("category") || undefined,
    });

    if (!parsed.success) {
      return errorResponse(
        "Invalid calendar query parameters",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const entries = await CalendarService.getCalendarFeed(user.userId, parsed.data);
    return successResponse(entries);
  } catch (error: any) {
    console.error("GET /api/v1/calendar error:", error);
    return errorResponse(error.message || "Failed to load calendar feed", 500);
  }
}

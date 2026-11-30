import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { TaskService } from "@/server/services/task.service";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const timezone = searchParams.get("timezone") || "Asia/Kolkata";

    const summary = await TaskService.getTaskSummary(user.userId, timezone);

    return successResponse(summary);
  } catch (error: any) {
    console.error("GET /api/v1/tasks/summary error:", error);
    return errorResponse(error.message || "Failed to fetch task summary", 500);
  }
}

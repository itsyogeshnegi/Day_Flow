import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { TaskService } from "@/server/services/task.service";
import { successResponse, errorResponse } from "@/server/utils/api-response";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: taskId } = await params;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    if (!taskId) {
      return errorResponse("Task ID is required", 400);
    }

    const reopened = await TaskService.reopenTask(user.userId, taskId);
    if (!reopened) {
      return errorResponse("Task not found", 404);
    }

    return successResponse(reopened);
  } catch (error: any) {
    console.error(`POST /api/v1/tasks/${taskId}/reopen error:`, error);
    return errorResponse(error.message || "Failed to reopen task", 500);
  }
}

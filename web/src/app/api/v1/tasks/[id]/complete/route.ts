import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { TaskService } from "@/server/services/task.service";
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

    const taskId = params.id;
    if (!taskId) {
      return errorResponse("Task ID is required", 400);
    }

    const completed = await TaskService.completeTask(user.userId, taskId);
    if (!completed) {
      return errorResponse("Task not found", 404);
    }

    return successResponse(completed);
  } catch (error: any) {
    console.error(`POST /api/v1/tasks/${params.id}/complete error:`, error);
    return errorResponse(error.message || "Failed to complete task", 500);
  }
}

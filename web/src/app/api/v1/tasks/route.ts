import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { TaskService } from "@/server/services/task.service";
import { createTaskSchema, taskQuerySchema } from "@/server/validators/task.validator";
import { successResponse, errorResponse } from "@/server/utils/api-response";
import { checkRateLimit } from "@/server/utils/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const parsedQuery = taskQuerySchema.safeParse({
      search: searchParams.get("search") || undefined,
      status: searchParams.get("status") || undefined,
      priority: searchParams.get("priority") || undefined,
      category: searchParams.get("category") || undefined,
      tag: searchParams.get("tag") || undefined,
      view: searchParams.get("view") || "all",
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      sortBy: searchParams.get("sortBy") || "createdAt",
      sortOrder: searchParams.get("sortOrder") || "desc",
      page: searchParams.get("page") || "1",
      limit: searchParams.get("limit") || "20",
      timezone: searchParams.get("timezone") || "Asia/Kolkata",
    });

    if (!parsedQuery.success) {
      return errorResponse(
        "Invalid query parameters",
        400,
        parsedQuery.error.flatten().fieldErrors
      );
    }

    const result = await TaskService.listTasks(user.userId, parsedQuery.data);

    return successResponse(result.tasks, result.pagination);
  } catch (error: any) {
    console.error("GET /api/v1/tasks error:", error);
    return errorResponse(error.message || "Failed to fetch tasks", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const rateLimit = checkRateLimit(`${user.userId}:create_task`, 120, 60 * 1000);
    if (!rateLimit.success) {
      return errorResponse("Rate limit exceeded. Please slow down.", 429);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorResponse("Request body is required", 400);
    }

    // Explicit security protection: strip any forged userId in body
    delete (body as any).userId;
    delete (body as any)._id;

    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues.map((e) => e.message).join(", "),
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const newTask = await TaskService.createTask(user.userId, parsed.data);
    return successResponse(newTask, undefined, 201);
  } catch (error: any) {
    console.error("POST /api/v1/tasks error:", error);
    return errorResponse(error.message || "Failed to create task", 500);
  }
}

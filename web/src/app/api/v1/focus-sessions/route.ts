import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { FocusSessionRepository } from "@/server/repositories/focus-session.repository";
import { FocusSessionService } from "@/server/services/focus-session.service";
import { startFocusSessionSchema, focusQuerySchema } from "@/server/validators/focus.validator";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const queryParams: any = {};
    if (searchParams.get("mode")) queryParams.mode = searchParams.get("mode");
    if (searchParams.get("status")) queryParams.status = searchParams.get("status");
    if (searchParams.get("taskId")) queryParams.taskId = searchParams.get("taskId");
    if (searchParams.get("startDate")) queryParams.startDate = searchParams.get("startDate");
    if (searchParams.get("endDate")) queryParams.endDate = searchParams.get("endDate");
    if (searchParams.get("limit")) queryParams.limit = searchParams.get("limit");
    if (searchParams.get("page")) queryParams.page = searchParams.get("page");

    const parsed = focusQuerySchema.safeParse(queryParams);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((e) => e.message).join(", ") },
        { status: 400 }
      );
    }

    const result = await FocusSessionRepository.findSessions(user.userId, parsed.data);
    return NextResponse.json({
      success: true,
      data: result.sessions,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch focus sessions" },
      { status: error.statusCode || 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = startFocusSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((e) => e.message).join(", ") },
        { status: 400 }
      );
    }

    const session = await FocusSessionService.startSession(user.userId, parsed.data);
    return NextResponse.json({ success: true, data: session }, { status: 201 });
  } catch (error: any) {
    const status = error.statusCode || (error.code === "CONFLICT" ? 409 : 500);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to start focus session" },
      { status }
    );
  }
}

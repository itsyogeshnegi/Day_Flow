import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { FocusSessionService } from "@/server/services/focus-session.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const [activeSession, cycleInfo] = await Promise.all([
      FocusSessionService.getActiveSession(user.userId),
      FocusSessionService.getCycleInfo(user.userId),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        session: activeSession,
        cycleInfo,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch active session" },
      { status: error.statusCode || 500 }
    );
  }
}

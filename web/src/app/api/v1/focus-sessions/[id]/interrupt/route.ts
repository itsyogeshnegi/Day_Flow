import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { FocusSessionService } from "@/server/services/focus-session.service";
import { sessionActionSchema } from "@/server/validators/focus.validator";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    let notes: string | undefined;
    try {
      const body = await req.json();
      const parsed = sessionActionSchema.safeParse(body);
      if (parsed.success && parsed.data.notes) {
        notes = parsed.data.notes;
      }
    } catch {
      // Body is optional
    }

    const session = await FocusSessionService.interruptSession(user.userId, id, notes);
    return NextResponse.json({ success: true, data: session });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to interrupt focus session" },
      { status: error.statusCode || 500 }
    );
  }
}

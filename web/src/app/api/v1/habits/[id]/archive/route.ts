import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { HabitService } from "@/server/services/habit.service";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const archived = await HabitService.archiveHabit(user.userId, params.id);
    if (!archived) {
      return NextResponse.json({ success: false, error: "Habit not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: archived });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to archive habit" }, { status: 500 });
  }
}

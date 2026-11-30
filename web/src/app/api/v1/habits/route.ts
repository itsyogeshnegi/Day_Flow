import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { HabitService } from "@/server/services/habit.service";
import { createHabitSchema, habitQuerySchema } from "@/server/validators/habit.validator";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const queryObj: Record<string, string> = {};
    searchParams.forEach((val, key) => {
      queryObj[key] = val;
    });

    const parsedQuery = habitQuerySchema.safeParse(queryObj);
    const filters = parsedQuery.success ? parsedQuery.data : undefined;

    const habits = await HabitService.listHabits(user.userId, filters);
    return NextResponse.json({ success: true, data: habits });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to list habits" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = createHabitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues.map((e) => e.message).join(", "),
        },
        { status: 400 }
      );
    }

    const habit = await HabitService.createHabit(user.userId, parsed.data);
    return NextResponse.json({ success: true, data: habit }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to create habit" }, { status: 500 });
  }
}

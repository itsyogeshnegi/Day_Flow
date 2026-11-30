import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { AnalyticsService } from "@/server/services/analytics.service";
import { analyticsQuerySchema } from "@/server/validators/analytics.validator";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const parsed = analyticsQuerySchema.safeParse({
      period: searchParams.get("period") || undefined,
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      timezone: searchParams.get("timezone") || user.timezone || "Asia/Kolkata",
    });

    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid parameters" }, { status: 400 });
    }

    const comparison = await AnalyticsService.getPeriodComparison(user.userId, parsed.data);
    return NextResponse.json({ success: true, data: comparison });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

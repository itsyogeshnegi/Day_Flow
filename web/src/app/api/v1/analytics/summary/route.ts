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
      compare: searchParams.get("compare") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid analytics parameters", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const summary = await AnalyticsService.getAnalyticsSummary(user.userId, parsed.data);
    return NextResponse.json({ success: true, data: summary });
  } catch (error: any) {
    console.error("Error generating analytics summary:", error);
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 });
  }
}

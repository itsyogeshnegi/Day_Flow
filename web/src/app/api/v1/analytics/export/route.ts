import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { AnalyticsService } from "@/server/services/analytics.service";
import { analyticsExportSchema } from "@/server/validators/analytics.validator";
import { checkRateLimit } from "@/server/utils/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const rateLimit = checkRateLimit(`${user.userId}:export`, 10, 60 * 1000);
    if (!rateLimit.success) {
      return NextResponse.json(
        { success: false, error: "Too many export requests. Please try again shortly." },
        {
          status: 429,
          headers: {
            "Retry-After": Math.ceil(rateLimit.resetMs / 1000).toString(),
            "X-RateLimit-Limit": rateLimit.limit.toString(),
            "X-RateLimit-Remaining": rateLimit.remaining.toString(),
          },
        }
      );
    }

    const { searchParams } = new URL(req.url);
    const parsed = analyticsExportSchema.safeParse({
      period: searchParams.get("period") || undefined,
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      timezone: searchParams.get("timezone") || user.timezone || "Asia/Kolkata",
      type: searchParams.get("type") || undefined,
      format: searchParams.get("format") || "csv",
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid export parameters", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const csvContent = await AnalyticsService.exportAnalytics(user.userId, parsed.data);
    const filename = `dayflow-analytics-${parsed.data.type}-${parsed.data.period}-${new Date().toISOString().split("T")[0]}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    console.error("Export error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

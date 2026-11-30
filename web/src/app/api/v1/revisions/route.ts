import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { RevisionService } from "@/server/services/revision.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const reviewStatus = searchParams.get("reviewStatus") as any;
    const dueOnly = searchParams.get("dueOnly") === "true";
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 20;
    const page = searchParams.get("page") ? parseInt(searchParams.get("page")!, 10) : 1;

    const result = await RevisionService.getRevisionItems(user.userId, {
      reviewStatus,
      dueOnly,
      limit,
      page,
    });

    return NextResponse.json({
      success: true,
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch revision queue" },
      { status: error.statusCode || 500 }
    );
  }
}

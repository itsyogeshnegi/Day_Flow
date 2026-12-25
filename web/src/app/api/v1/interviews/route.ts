import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { InterviewRepository } from "@/server/repositories/interview.repository";
import {
  createInterviewSchema,
  interviewQuerySchema,
} from "@/server/validators/interview.validator";
import {
  bumpDomainVersion,
  stableCacheKey,
  withVersionedCache,
} from "@/server/cache/redis";
import { logError } from "@/server/utils/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const parsed = interviewQuerySchema.safeParse({
      status: sp.get("status") || "all",
      sourceType: sp.get("sourceType") || "all",
      search: sp.get("search") || undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid query parameters" }, { status: 400 });
    }

    const key = stableCacheKey("interviews:list", parsed.data as Record<string, unknown>);
    const data = await withVersionedCache(user.userId, "interviews", key, async () => {
      const [interviews, summary] = await Promise.all([
        InterviewRepository.findInterviews(user.userId, parsed.data),
        InterviewRepository.getSummary(user.userId),
      ]);
      return { interviews, summary };
    });

    return NextResponse.json({ success: true, data });
  } catch (err) {
    logError("GET /api/v1/interviews failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to load interviews" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }
    const clean = { ...(body as Record<string, any>) };
    delete clean.userId;
    delete clean._id;

    const parsed = createInterviewSchema.safeParse(clean);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400 }
      );
    }

    const created = await InterviewRepository.createInterview(user.userId, parsed.data);
    await bumpDomainVersion(user.userId, "interviews");
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    logError("POST /api/v1/interviews failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to create interview" }, { status: 500 });
  }
}

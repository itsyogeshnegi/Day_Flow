import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { InterviewRepository } from "@/server/repositories/interview.repository";
import { updateInterviewSchema } from "@/server/validators/interview.validator";
import { bumpDomainVersion } from "@/server/cache/redis";
import { logError } from "@/server/utils/logger";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }
    const clean = { ...(body as Record<string, any>) };
    delete clean.userId;
    delete clean._id;

    const parsed = updateInterviewSchema.safeParse(clean);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400 }
      );
    }

    const updated = await InterviewRepository.updateInterview(user.userId, id, parsed.data);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Interview not found" }, { status: 404 });
    }
    await bumpDomainVersion(user.userId, "interviews");
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    logError("PATCH /api/v1/interviews/[id] failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to update interview" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await InterviewRepository.deleteInterview(user.userId, id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Interview not found" }, { status: 404 });
    }
    await bumpDomainVersion(user.userId, "interviews");
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (err) {
    logError("DELETE /api/v1/interviews/[id] failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to delete interview" }, { status: 500 });
  }
}

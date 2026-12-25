import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { FitnessRepository } from "@/server/repositories/fitness.repository";
import {
  createExerciseEntrySchema,
  createFoodEntrySchema,
  dateKeyRegex,
  upsertFitnessGoalSchema,
} from "@/server/validators/fitness.validator";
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
    const dateKey =
      req.nextUrl.searchParams.get("dateKey") || new Date().toISOString().split("T")[0];
    if (!dateKeyRegex.test(dateKey)) {
      return NextResponse.json({ success: false, error: "Invalid dateKey (YYYY-MM-DD)" }, { status: 400 });
    }

    const key = stableCacheKey("fitness:dashboard", { dateKey });
    const data = await withVersionedCache(user.userId, "fitness", key, () =>
      FitnessRepository.getDashboardForDate(user.userId, dateKey)
    );
    return NextResponse.json({ success: true, data });
  } catch (err) {
    logError("GET /api/v1/fitness failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to load fitness log" }, { status: 500 });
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
    const payload = body as Record<string, any>;

    if (payload.action === "saveGoal") {
      const parsed = upsertFitnessGoalSchema.safeParse(payload.goal);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
          { status: 400 }
        );
      }
      const goal = await FitnessRepository.upsertGoal(user.userId, parsed.data);
      await bumpDomainVersion(user.userId, "fitness");
      return NextResponse.json({ success: true, data: goal });
    }

    if (payload.action === "addFood") {
      const clean = { ...(payload.entry || {}) };
      delete clean.userId;
      delete clean._id;
      const parsed = createFoodEntrySchema.safeParse(clean);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
          { status: 400 }
        );
      }
      const created = await FitnessRepository.createFoodEntry(user.userId, parsed.data);
      await bumpDomainVersion(user.userId, "fitness");
      return NextResponse.json({ success: true, data: created }, { status: 201 });
    }

    if (payload.action === "addExercise") {
      const clean = { ...(payload.entry || {}) };
      delete clean.userId;
      delete clean._id;
      const parsed = createExerciseEntrySchema.safeParse(clean);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
          { status: 400 }
        );
      }
      const created = await FitnessRepository.createExerciseEntry(user.userId, parsed.data);
      await bumpDomainVersion(user.userId, "fitness");
      return NextResponse.json({ success: true, data: created }, { status: 201 });
    }

    if (payload.action === "deleteFood" && typeof payload.id === "string") {
      const deleted = await FitnessRepository.deleteFoodEntry(user.userId, payload.id);
      if (!deleted) {
        return NextResponse.json({ success: false, error: "Food entry not found" }, { status: 404 });
      }
      await bumpDomainVersion(user.userId, "fitness");
      return NextResponse.json({ success: true, data: { deleted: true } });
    }

    if (payload.action === "deleteExercise" && typeof payload.id === "string") {
      const deleted = await FitnessRepository.deleteExerciseEntry(user.userId, payload.id);
      if (!deleted) {
        return NextResponse.json({ success: false, error: "Exercise entry not found" }, { status: 404 });
      }
      await bumpDomainVersion(user.userId, "fitness");
      return NextResponse.json({ success: true, data: { deleted: true } });
    }

    return NextResponse.json({ success: false, error: "Unsupported fitness action" }, { status: 400 });
  } catch (err) {
    logError("POST /api/v1/fitness failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to save fitness entry" }, { status: 500 });
  }
}

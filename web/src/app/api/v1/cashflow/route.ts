import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { CashflowRepository } from "@/server/repositories/cashflow.repository";
import {
  createCashflowEntrySchema,
  monthKeyRegex,
  updateCashflowEntrySchema,
  upsertCashflowPlanSchema,
} from "@/server/validators/cashflow.validator";
import {
  bumpDomainVersion,
  stableCacheKey,
  withVersionedCache,
} from "@/server/cache/redis";
import { logError } from "@/server/utils/logger";

export const dynamic = "force-dynamic";

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const monthKey = req.nextUrl.searchParams.get("monthKey") || currentMonthKey();
    if (!monthKeyRegex.test(monthKey)) {
      return NextResponse.json({ success: false, error: "Invalid monthKey (YYYY-MM)" }, { status: 400 });
    }

    const key = stableCacheKey("cashflow:dashboard", { monthKey });
    const data = await withVersionedCache(user.userId, "cashflow", key, () =>
      CashflowRepository.getDashboard(user.userId, monthKey)
    );
    return NextResponse.json({ success: true, data });
  } catch (err) {
    logError("GET /api/v1/cashflow failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to load cashflow" }, { status: 500 });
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

    if (payload.action === "savePlan") {
      const parsed = upsertCashflowPlanSchema.safeParse(payload.plan);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
          { status: 400 }
        );
      }
      const plan = await CashflowRepository.upsertPlan(user.userId, parsed.data);
      await bumpDomainVersion(user.userId, "cashflow");
      return NextResponse.json({ success: true, data: plan });
    }

    if (payload.action === "updateEntry" && typeof payload.id === "string") {
      const clean = { ...(payload.entry || {}) };
      delete clean.userId;
      delete clean._id;
      const parsed = updateCashflowEntrySchema.safeParse(clean);
      if (!parsed.success) {
        return NextResponse.json(
          { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
          { status: 400 }
        );
      }
      const updated = await CashflowRepository.updateEntry(user.userId, payload.id, parsed.data);
      if (!updated) {
        return NextResponse.json({ success: false, error: "Entry not found" }, { status: 404 });
      }
      await bumpDomainVersion(user.userId, "cashflow");
      return NextResponse.json({ success: true, data: updated });
    }

    if (payload.action === "deleteEntry" && typeof payload.id === "string") {
      const deleted = await CashflowRepository.deleteEntry(user.userId, payload.id);
      if (!deleted) {
        return NextResponse.json({ success: false, error: "Entry not found" }, { status: 404 });
      }
      await bumpDomainVersion(user.userId, "cashflow");
      return NextResponse.json({ success: true, data: { deleted: true } });
    }

    const clean = { ...(payload.entry || payload) };
    delete clean.userId;
    delete clean._id;
    const parsed = createCashflowEntrySchema.safeParse(clean);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map((i) => i.message).join(", ") },
        { status: 400 }
      );
    }
    const created = await CashflowRepository.createEntry(user.userId, parsed.data);
    await bumpDomainVersion(user.userId, "cashflow");
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err) {
    logError("POST /api/v1/cashflow failed", err, { userId: user.userId });
    return NextResponse.json({ success: false, error: "Failed to save cashflow" }, { status: 500 });
  }
}

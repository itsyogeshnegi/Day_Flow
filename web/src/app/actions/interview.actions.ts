"use server";

import { InterviewRepository } from "@/server/repositories/interview.repository";
import {
  createInterviewSchema,
  updateInterviewSchema,
  interviewQuerySchema,
} from "@/server/validators/interview.validator";
import { requireAuthUser, serialize } from "./_action-utils";
import { bumpDomainVersion, stableCacheKey, withVersionedCache } from "@/server/cache/redis";

export async function getInterviewsAction(params?: {
  status?: string;
  sourceType?: string;
  search?: string;
}) {
  const user = await requireAuthUser();
  const parsed = interviewQuerySchema.safeParse({
    status: params?.status || "all",
    sourceType: params?.sourceType || "all",
    search: params?.search || undefined,
  });
  if (!parsed.success) {
    throw new Error("Invalid interview query parameters");
  }

  const key = stableCacheKey("interviews:list", parsed.data as Record<string, unknown>);
  return withVersionedCache(user.userId, "interviews", key, async () => {
    const [interviews, summary] = await Promise.all([
      InterviewRepository.findInterviews(user.userId, parsed.data),
      InterviewRepository.getSummary(user.userId),
    ]);

    return serialize({ interviews, summary });
  });
}

export async function createInterviewAction(payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;

  const parsed = createInterviewSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }

  const created = await InterviewRepository.createInterview(user.userId, parsed.data);
  await bumpDomainVersion(user.userId, "interviews");
  return serialize(created);
}

export async function updateInterviewAction(id: string, payload: Record<string, any>) {
  const user = await requireAuthUser();
  const clean = { ...payload };
  delete clean.userId;
  delete clean._id;

  const parsed = updateInterviewSchema.safeParse(clean);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }

  const updated = await InterviewRepository.updateInterview(user.userId, id, parsed.data);
  if (!updated) throw new Error("Interview not found");
  await bumpDomainVersion(user.userId, "interviews");
  return serialize(updated);
}

export async function advanceInterviewRoundAction(
  id: string,
  nextRound: { roundName: string; dateKey: string; time?: string; notes?: string }
) {
  const user = await requireAuthUser();
  if (!nextRound?.roundName?.trim()) {
    throw new Error("Next round name is required");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextRound?.dateKey || "")) {
    throw new Error("Interview date must be in YYYY-MM-DD format");
  }

  const updated = await InterviewRepository.advanceToNextRound(user.userId, id, {
    roundName: nextRound.roundName.trim(),
    dateKey: nextRound.dateKey,
    time: nextRound.time?.trim() || "",
    notes: nextRound.notes?.trim() || "",
  });
  if (!updated) throw new Error("Interview not found");
  await bumpDomainVersion(user.userId, "interviews");
  return serialize(updated);
}

export async function deleteInterviewAction(id: string) {
  const user = await requireAuthUser();
  const deleted = await InterviewRepository.deleteInterview(user.userId, id);
  if (!deleted) throw new Error("Interview not found");
  await bumpDomainVersion(user.userId, "interviews");
  return { deleted: true };
}

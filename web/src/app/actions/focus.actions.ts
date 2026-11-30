"use server";

import { FocusSessionService } from "@/server/services/focus-session.service";
import { FocusStatsService } from "@/server/services/focus-stats.service";
import { FocusSessionRepository } from "@/server/repositories/focus-session.repository";
import {
  startFocusSessionSchema,
  focusQuerySchema,
  updateFocusSettingsSchema,
  StartFocusSessionInput,
  FocusQueryInput,
  UpdateFocusSettingsInput,
} from "@/server/validators/focus.validator";
import { requireAuthUser, serialize } from "./_action-utils";

export async function getActiveFocusSessionAction() {
  const user = await requireAuthUser();
  const [session, cycleInfo] = await Promise.all([
    FocusSessionService.getActiveSession(user.userId),
    FocusSessionService.getCycleInfo(user.userId),
  ]);
  return serialize({ session, cycleInfo });
}

export async function startFocusSessionAction(input: StartFocusSessionInput) {
  const user = await requireAuthUser();
  const parsed = startFocusSessionSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const session = await FocusSessionService.startSession(user.userId, parsed.data);
  return serialize(session);
}

export async function pauseFocusSessionAction(sessionId: string) {
  const user = await requireAuthUser();
  const session = await FocusSessionService.pauseSession(user.userId, sessionId);
  return serialize(session);
}

export async function resumeFocusSessionAction(sessionId: string) {
  const user = await requireAuthUser();
  const session = await FocusSessionService.resumeSession(user.userId, sessionId);
  return serialize(session);
}

export async function completeFocusSessionAction(sessionId: string, notes?: string) {
  const user = await requireAuthUser();
  const session = await FocusSessionService.completeSession(user.userId, sessionId, notes);
  return serialize(session);
}

export async function interruptFocusSessionAction(sessionId: string, notes?: string) {
  const user = await requireAuthUser();
  const session = await FocusSessionService.interruptSession(user.userId, sessionId, notes);
  return serialize(session);
}

export async function skipFocusBreakAction(sessionId: string) {
  const user = await requireAuthUser();
  const session = await FocusSessionService.skipBreak(user.userId, sessionId);
  return serialize(session);
}

export async function getFocusHistoryAction(filter?: FocusQueryInput) {
  const user = await requireAuthUser();
  const parsed = focusQuerySchema.safeParse(filter || {});
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const result = await FocusSessionRepository.findSessions(user.userId, parsed.data);
  return serialize({
    sessions: result.sessions,
    total: result.total,
    page: result.page,
    limit: result.limit,
  });
}

export async function getFocusStatsAction() {
  const user = await requireAuthUser();
  const stats = await FocusStatsService.getFocusStats(user.userId);
  return serialize(stats);
}

export async function getFocusSettingsAction() {
  const user = await requireAuthUser();
  const settings = await FocusSessionRepository.getUserFocusSettings(user.userId);
  return serialize(settings);
}

export async function updateFocusSettingsAction(input: UpdateFocusSettingsInput) {
  const user = await requireAuthUser();
  const parsed = updateFocusSettingsSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }
  const updated = await FocusSessionRepository.updateUserFocusSettings(user.userId, parsed.data);
  return serialize(updated);
}

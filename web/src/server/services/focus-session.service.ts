import { FocusSessionRepository } from "../repositories/focus-session.repository";
import { FocusTimerService } from "./focus-timer.service";
import { IFocusSession, IFocusSettings, FocusMode } from "@/types";
import { StartFocusSessionInput } from "../validators/focus.validator";

export class FocusSessionService {
  /**
   * Retrieves active session if one exists, reconciling expired timers.
   */
  static async getActiveSession(userId: string): Promise<IFocusSession | null> {
    return FocusSessionRepository.findActiveSession(userId);
  }

  /**
   * Starts a new session if no active session exists.
   */
  static async startSession(
    userId: string,
    input: StartFocusSessionInput
  ): Promise<IFocusSession> {
    return FocusSessionRepository.createSession(userId, input);
  }

  /**
   * Pauses a running session.
   */
  static async pauseSession(userId: string, sessionId: string): Promise<IFocusSession> {
    const session = await FocusSessionRepository.findById(sessionId, userId);
    if (!session) {
      const err = new Error("Session not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }

    const now = new Date();
    const paused = FocusTimerService.handlePause(session, now);

    return FocusSessionRepository.updateSession(sessionId, userId, {
      status: paused.status,
      remainingSeconds: paused.remainingSeconds,
      actualDurationSeconds: paused.actualDurationSeconds,
      pausedAt: paused.pausedAt ? new Date(paused.pausedAt) : null,
      endsAt: null,
      completedAt: paused.completedAt ? new Date(paused.completedAt) : null,
      endedAt: paused.endedAt ? new Date(paused.endedAt) : null,
    } as any);
  }

  /**
   * Resumes a paused session.
   */
  static async resumeSession(userId: string, sessionId: string): Promise<IFocusSession> {
    const session = await FocusSessionRepository.findById(sessionId, userId);
    if (!session) {
      const err = new Error("Session not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }

    const now = new Date();
    const resumed = FocusTimerService.handleResume(session, now);

    return FocusSessionRepository.updateSession(sessionId, userId, {
      status: resumed.status,
      currentRunStartedAt: resumed.currentRunStartedAt ? new Date(resumed.currentRunStartedAt) : now,
      endsAt: resumed.endsAt ? new Date(resumed.endsAt) : null,
      pausedAt: null,
      completedAt: resumed.completedAt ? new Date(resumed.completedAt) : null,
      remainingSeconds: resumed.remainingSeconds,
      actualDurationSeconds: resumed.actualDurationSeconds,
    } as any);
  }

  /**
   * Completes a running or paused session.
   */
  static async completeSession(
    userId: string,
    sessionId: string,
    notes?: string
  ): Promise<IFocusSession> {
    const session = await FocusSessionRepository.findById(sessionId, userId);
    if (!session) {
      const err = new Error("Session not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }

    const now = new Date();
    const completed = FocusTimerService.handleComplete(session, now, notes);

    return FocusSessionRepository.updateSession(sessionId, userId, {
      status: completed.status,
      remainingSeconds: 0,
      actualDurationSeconds: completed.actualDurationSeconds,
      accumulatedDurationSeconds: completed.accumulatedDurationSeconds,
      completionType: completed.completionType,
      completedAt: completed.completedAt ? new Date(completed.completedAt) : now,
      endedAt: completed.endedAt ? new Date(completed.endedAt) : now,
      endsAt: null,
      notes: completed.notes || "",
    } as any);
  }

  /**
   * Finishes a session early, recording elapsed duration.
   */
  static async finishEarly(
    userId: string,
    sessionId: string,
    notes?: string
  ): Promise<IFocusSession> {
    return this.completeSession(userId, sessionId, notes);
  }

  /**
   * Interrupts a session, recording elapsed duration.
   */
  static async interruptSession(
    userId: string,
    sessionId: string,
    notes?: string
  ): Promise<IFocusSession> {
    const session = await FocusSessionRepository.findById(sessionId, userId);
    if (!session) {
      const err = new Error("Session not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }

    const now = new Date();
    const interrupted = FocusTimerService.handleInterrupt(session, now, notes);

    return FocusSessionRepository.updateSession(sessionId, userId, {
      status: interrupted.status,
      remainingSeconds: 0,
      actualDurationSeconds: interrupted.actualDurationSeconds,
      completedAt: interrupted.completedAt ? new Date(interrupted.completedAt) : now,
      endedAt: interrupted.endedAt ? new Date(interrupted.endedAt) : now,
      endsAt: null,
      notes: interrupted.notes || "",
    } as any);
  }

  /**
   * Skips a break session.
   */
  static async skipBreak(userId: string, sessionId: string): Promise<IFocusSession> {
    const session = await FocusSessionRepository.findById(sessionId, userId);
    if (!session) {
      const err = new Error("Session not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }

    const now = new Date();
    const skipped = FocusTimerService.handleSkipBreak(session, now);

    return FocusSessionRepository.updateSession(sessionId, userId, {
      status: skipped.status,
      remainingSeconds: 0,
      actualDurationSeconds: 0,
      completedAt: skipped.completedAt ? new Date(skipped.completedAt) : now,
      endedAt: skipped.endedAt ? new Date(skipped.endedAt) : now,
      endsAt: null,
    } as any);
  }

  /**
   * Retrieves cycle information and next recommended mode.
   */
  static async getCycleInfo(userId: string): Promise<{
    cycleNumber: number;
    sequenceInCycle: number;
    totalInCycle: number;
    nextRecommendedMode: FocusMode;
  }> {
    const settings = await FocusSessionRepository.getUserFocusSettings(userId);
    const active = await FocusSessionRepository.findActiveSession(userId);

    if (active) {
      return {
        cycleNumber: active.cycleNumber,
        sequenceInCycle: active.sequenceInCycle,
        totalInCycle: settings.longBreakInterval,
        nextRecommendedMode: active.mode,
      };
    }

    const history = await FocusSessionRepository.findSessions(userId, { limit: 1, page: 1 });
    const last = history.sessions[0];

    if (!last) {
      return {
        cycleNumber: 1,
        sequenceInCycle: 1,
        totalInCycle: settings.longBreakInterval,
        nextRecommendedMode: "focus",
      };
    }

    const next = FocusTimerService.determineNextCycleState(
      last.mode,
      last.cycleNumber || 1,
      last.sequenceInCycle || 1,
      settings.longBreakInterval
    );

    return {
      cycleNumber: next.nextCycleNumber,
      sequenceInCycle: next.nextSequenceInCycle,
      totalInCycle: settings.longBreakInterval,
      nextRecommendedMode: next.nextRecommendedMode,
    };
  }
}

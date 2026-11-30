import { IFocusSession, FocusMode, FocusStatus } from "@/types";

export interface SessionTimestampState {
  status: FocusStatus;
  mode: FocusMode;
  plannedDurationSeconds: number;
  remainingSeconds: number;
  actualDurationSeconds: number;
  accumulatedDurationSeconds?: number;
  startedAt: string | Date;
  currentRunStartedAt?: string | Date | null;
  endsAt?: string | Date | null;
  pausedAt?: string | Date | null;
  completedAt?: string | Date | null;
  endedAt?: string | Date | null;
  completionType?: "natural" | "early" | null;
  notes?: string;
}

export class FocusTimerService {
  /**
   * Calculates the authoritative remaining seconds for a session at timestamp `now`.
   * Never relies on interval decrements.
   */
  static calculateRemainingSeconds(
    session: SessionTimestampState,
    now: Date = new Date()
  ): number {
    if (session.status === "paused") {
      return Math.max(0, session.remainingSeconds);
    }

    if (session.status === "running") {
      if (!session.endsAt) {
        return Math.max(0, session.remainingSeconds);
      }
      const endsAtMs = new Date(session.endsAt).getTime();
      const nowMs = now.getTime();
      const diffMs = endsAtMs - nowMs;
      return Math.max(0, Math.ceil(diffMs / 1000));
    }

    // completed, interrupted, skipped, abandoned
    return 0;
  }

  /**
   * Returns true if a running session has passed its expiration time.
   */
  static isSessionExpired(
    session: SessionTimestampState,
    now: Date = new Date()
  ): boolean {
    if (session.status !== "running" || !session.endsAt) {
      return false;
    }
    const endsAtMs = new Date(session.endsAt).getTime();
    return endsAtMs <= now.getTime();
  }

  /**
   * Automatically reconciles an expired running session to completed status.
   * Survives browser tab throttle and closures.
   */
  static reconcileIfExpired<T extends SessionTimestampState>(
    session: T,
    now: Date = new Date()
  ): boolean {
    if (this.isSessionExpired(session, now)) {
      const completionTime = session.endsAt ? new Date(session.endsAt) : now;
      session.status = "completed";
      session.remainingSeconds = 0;
      session.actualDurationSeconds = session.plannedDurationSeconds;
      session.accumulatedDurationSeconds = session.plannedDurationSeconds;
      session.completionType = "natural";
      session.completedAt = completionTime;
      session.endedAt = completionTime;
      session.endsAt = null;
      return true;
    }
    return false;
  }

  /**
   * Handles pausing a running session.
   * Freezes remaining seconds and clears active endsAt.
   */
  static handlePause<T extends SessionTimestampState>(
    session: T,
    now: Date = new Date()
  ): T {
    if (session.status === "paused") {
      return session; // idempotent
    }
    if (session.status !== "running") {
      throw new Error(`Cannot pause session in status '${session.status}'`);
    }

    // First check if it expired before the pause command was received
    if (this.reconcileIfExpired(session, now)) {
      return session;
    }

    const remaining = this.calculateRemainingSeconds(session, now);
    session.remainingSeconds = remaining;
    session.actualDurationSeconds = Math.max(0, session.plannedDurationSeconds - remaining);
    session.pausedAt = now;
    session.endsAt = null;
    session.status = "paused";

    return session;
  }

  /**
   * Handles resuming a paused session.
   * Recalculates endsAt based on remaining seconds.
   */
  static handleResume<T extends SessionTimestampState>(
    session: T,
    now: Date = new Date()
  ): T {
    if (session.status === "running") {
      return session; // idempotent
    }
    if (session.status !== "paused") {
      throw new Error(`Cannot resume session in status '${session.status}'`);
    }

    if (session.remainingSeconds <= 0) {
      session.status = "completed";
      session.remainingSeconds = 0;
      session.actualDurationSeconds = session.plannedDurationSeconds;
      session.completedAt = now;
      session.endedAt = now;
      session.endsAt = null;
      return session;
    }

    session.currentRunStartedAt = now;
    session.endsAt = new Date(now.getTime() + session.remainingSeconds * 1000);
    session.pausedAt = null;
    session.status = "running";

    return session;
  }

  /**
   * Natural completion or explicit finish early.
   */
  static handleComplete<T extends SessionTimestampState>(
    session: T,
    now: Date = new Date(),
    notes?: string
  ): T {
    if (session.status === "completed") {
      return session; // idempotent
    }
    if (session.status !== "running" && session.status !== "paused") {
      throw new Error(`Cannot complete session in status '${session.status}'`);
    }

    const remaining = this.calculateRemainingSeconds(session, now);
    // If completed naturally (remaining == 0), actual duration = planned.
    // If finished early, record actual elapsed seconds.
    const actual = remaining <= 0
      ? session.plannedDurationSeconds
      : Math.min(session.plannedDurationSeconds, Math.max(1, session.plannedDurationSeconds - remaining));

    session.remainingSeconds = 0;
    session.actualDurationSeconds = actual;
    session.accumulatedDurationSeconds = actual;
    session.completionType = remaining <= 0 ? "natural" : "early";
    session.status = "completed";
    session.completedAt = now;
    session.endedAt = now;
    session.endsAt = null;
    if (notes !== undefined) {
      session.notes = notes;
    }

    return session;
  }

  /**
   * Finishes session early, explicitly recording partial duration.
   */
  static handleFinishEarly<T extends SessionTimestampState>(
    session: T,
    now: Date = new Date(),
    notes?: string
  ): T {
    return this.handleComplete(session, now, notes);
  }

  /**
   * Handles interrupting a session.
   * Records actual elapsed time without marking it completed.
   */
  static handleInterrupt<T extends SessionTimestampState>(
    session: T,
    now: Date = new Date(),
    notes?: string
  ): T {
    if (session.status === "interrupted") {
      return session; // idempotent
    }
    if (session.status !== "running" && session.status !== "paused") {
      throw new Error(`Cannot interrupt session in status '${session.status}'`);
    }

    const remaining = this.calculateRemainingSeconds(session, now);
    const actual = Math.min(
      session.plannedDurationSeconds,
      Math.max(0, session.plannedDurationSeconds - remaining)
    );

    session.remainingSeconds = 0;
    session.actualDurationSeconds = actual;
    session.status = "interrupted";
    session.completedAt = now;
    session.endedAt = now;
    session.endsAt = null;
    if (notes !== undefined) {
      session.notes = notes;
    }

    return session;
  }

  /**
   * Handles skipping a break session.
   */
  static handleSkipBreak<T extends SessionTimestampState>(
    session: T,
    now: Date = new Date()
  ): T {
    if (session.mode === "focus") {
      throw new Error("Cannot skip a focus session. Use interrupt or complete instead.");
    }
    if (session.status !== "running" && session.status !== "paused") {
      throw new Error(`Cannot skip break in status '${session.status}'`);
    }

    session.remainingSeconds = 0;
    session.actualDurationSeconds = 0;
    session.status = "skipped";
    session.completedAt = now;
    session.endedAt = now;
    session.endsAt = null;

    return session;
  }

  /**
   * Computes cycle progress and next recommended mode based on completed focus sessions in current cycle.
   */
  static determineNextCycleState(
    lastCompletedMode: FocusMode,
    currentCycleNumber: number,
    currentSequenceInCycle: number,
    longBreakInterval: number = 4
  ): {
    nextCycleNumber: number;
    nextSequenceInCycle: number;
    nextRecommendedMode: FocusMode;
  } {
    if (lastCompletedMode === "long_break") {
      // Completed long break -> new cycle begins!
      return {
        nextCycleNumber: currentCycleNumber + 1,
        nextSequenceInCycle: 1,
        nextRecommendedMode: "focus",
      };
    }

    if (lastCompletedMode === "focus") {
      // If we just completed the 4th (or longBreakInterval) focus session -> long break!
      if (currentSequenceInCycle >= longBreakInterval) {
        return {
          nextCycleNumber: currentCycleNumber,
          nextSequenceInCycle: currentSequenceInCycle,
          nextRecommendedMode: "long_break",
        };
      }
      // Otherwise -> short break
      return {
        nextCycleNumber: currentCycleNumber,
        nextSequenceInCycle: currentSequenceInCycle,
        nextRecommendedMode: "short_break",
      };
    }

    // Completed short break -> next focus session in cycle
    return {
      nextCycleNumber: currentCycleNumber,
      nextSequenceInCycle: Math.min(longBreakInterval, currentSequenceInCycle + 1),
      nextRecommendedMode: "focus",
    };
  }
}

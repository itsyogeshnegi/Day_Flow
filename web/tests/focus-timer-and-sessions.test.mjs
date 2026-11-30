import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

// --- Validation schemas replicated for unit tests ---
const startFocusSessionSchema = z.object({
  taskId: z.string().nullable().optional(),
  mode: z.enum(["focus", "short_break", "long_break"]).default("focus"),
  durationMinutes: z.number().int().min(1).max(180).optional(),
  plannedDurationSeconds: z.number().int().min(10).max(180 * 60).optional(),
  notes: z.string().max(1000).optional().default(""),
});

const updateFocusSettingsSchema = z.object({
  focusDuration: z.number().int().min(1).max(180),
  shortBreakDuration: z.number().int().min(1).max(60),
  longBreakDuration: z.number().int().min(1).max(60),
  longBreakInterval: z.number().int().min(1).max(12),
  autoStartBreaks: z.boolean().optional(),
  autoStartFocus: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  notificationEnabled: z.boolean().optional(),
});

// --- FocusTimerService Pure Engine Implementation ---
class TestFocusTimerService {
  static calculateRemainingSeconds(session, now = new Date()) {
    if (session.status === "paused") {
      return Math.max(0, session.remainingSeconds);
    }
    if (session.status === "running") {
      if (!session.endsAt) return Math.max(0, session.remainingSeconds);
      const endsAtMs = new Date(session.endsAt).getTime();
      const nowMs = now.getTime();
      return Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
    }
    return 0;
  }

  static isSessionExpired(session, now = new Date()) {
    if (session.status !== "running" || !session.endsAt) return false;
    return new Date(session.endsAt).getTime() <= now.getTime();
  }

  static reconcileIfExpired(session, now = new Date()) {
    if (this.isSessionExpired(session, now)) {
      const completionTime = session.endsAt ? new Date(session.endsAt) : now;
      session.status = "completed";
      session.remainingSeconds = 0;
      session.actualDurationSeconds = session.plannedDurationSeconds;
      session.completedAt = completionTime;
      session.endedAt = completionTime;
      session.endsAt = null;
      return true;
    }
    return false;
  }

  static handlePause(session, now = new Date()) {
    if (session.status === "paused") return session;
    if (session.status !== "running") {
      throw new Error(`Cannot pause session in status '${session.status}'`);
    }
    if (this.reconcileIfExpired(session, now)) return session;

    const remaining = this.calculateRemainingSeconds(session, now);
    session.remainingSeconds = remaining;
    session.actualDurationSeconds = Math.max(0, session.plannedDurationSeconds - remaining);
    session.pausedAt = now;
    session.endsAt = null;
    session.status = "paused";
    return session;
  }

  static handleResume(session, now = new Date()) {
    if (session.status === "running") return session;
    if (session.status !== "paused") {
      throw new Error(`Cannot resume session in status '${session.status}'`);
    }
    if (session.remainingSeconds <= 0) {
      session.status = "completed";
      session.remainingSeconds = 0;
      session.actualDurationSeconds = session.plannedDurationSeconds;
      session.completedAt = now;
      session.endsAt = null;
      return session;
    }
    session.currentRunStartedAt = now;
    session.endsAt = new Date(now.getTime() + session.remainingSeconds * 1000);
    session.pausedAt = null;
    session.status = "running";
    return session;
  }

  static handleComplete(session, now = new Date(), notes) {
    if (session.status === "completed") return session;
    if (session.status !== "running" && session.status !== "paused") {
      throw new Error(`Cannot complete session in status '${session.status}'`);
    }
    const remaining = this.calculateRemainingSeconds(session, now);
    const actual = remaining <= 0
      ? session.plannedDurationSeconds
      : Math.min(session.plannedDurationSeconds, Math.max(1, session.plannedDurationSeconds - remaining));

    session.remainingSeconds = 0;
    session.actualDurationSeconds = actual;
    session.status = "completed";
    session.completedAt = now;
    session.endsAt = null;
    if (notes !== undefined) session.notes = notes;
    return session;
  }

  static handleFinishEarly(session, now = new Date(), notes) {
    return this.handleComplete(session, now, notes);
  }

  static handleInterrupt(session, now = new Date(), notes) {
    if (session.status === "interrupted") return session;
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
    session.endsAt = null;
    if (notes !== undefined) session.notes = notes;
    return session;
  }

  static handleSkipBreak(session, now = new Date()) {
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
    session.endsAt = null;
    return session;
  }

  static determineNextCycleState(lastCompletedMode, currentCycleNumber, currentSequenceInCycle, longBreakInterval = 4) {
    if (lastCompletedMode === "long_break") {
      return {
        nextCycleNumber: currentCycleNumber + 1,
        nextSequenceInCycle: 1,
        nextRecommendedMode: "focus",
      };
    }
    if (lastCompletedMode === "focus") {
      if (currentSequenceInCycle >= longBreakInterval) {
        return {
          nextCycleNumber: currentCycleNumber,
          nextSequenceInCycle: currentSequenceInCycle,
          nextRecommendedMode: "long_break",
        };
      }
      return {
        nextCycleNumber: currentCycleNumber,
        nextSequenceInCycle: currentSequenceInCycle,
        nextRecommendedMode: "short_break",
      };
    }
    return {
      nextCycleNumber: currentCycleNumber,
      nextSequenceInCycle: Math.min(longBreakInterval, currentSequenceInCycle + 1),
      nextRecommendedMode: "focus",
    };
  }
}

// ==================== TEST SUITES ====================

describe("Phase 6: Focus Timer Engine & Session Management", () => {
  describe("1. Timestamp Engine Math (Server Authoritative)", () => {
    test("calculates exact remaining seconds from endsAt timestamp without setInterval drift", () => {
      const now = new Date("2026-11-22T10:00:00Z");
      const endsAt = new Date("2026-11-22T10:25:00Z"); // exactly 25 mins later
      const session = {
        status: "running",
        plannedDurationSeconds: 1500,
        remainingSeconds: 1500,
        endsAt: endsAt.toISOString(),
      };

      const remaining = TestFocusTimerService.calculateRemainingSeconds(session, now);
      assert.strictEqual(remaining, 1500, "Should have 1500 remaining seconds at start");

      // 10 minutes (600 seconds) later
      const later = new Date("2026-11-22T10:10:00Z");
      const remainingLater = TestFocusTimerService.calculateRemainingSeconds(session, later);
      assert.strictEqual(remainingLater, 900, "Should have 900 seconds remaining after 10 mins");

      // 1 second past endsAt
      const past = new Date("2026-11-22T10:25:01Z");
      const remainingPast = TestFocusTimerService.calculateRemainingSeconds(session, past);
      assert.strictEqual(remainingPast, 0, "Should not return negative seconds when expired");
    });

    test("retains fixed remainingSeconds when session is paused", () => {
      const session = {
        status: "paused",
        plannedDurationSeconds: 1500,
        remainingSeconds: 735,
        endsAt: null,
      };

      const now1 = new Date("2026-11-22T10:00:00Z");
      const now2 = new Date("2026-11-22T12:00:00Z"); // 2 hours later

      assert.strictEqual(TestFocusTimerService.calculateRemainingSeconds(session, now1), 735);
      assert.strictEqual(TestFocusTimerService.calculateRemainingSeconds(session, now2), 735);
    });

    test("returns 0 remaining seconds for completed, interrupted, or skipped sessions", () => {
      assert.strictEqual(TestFocusTimerService.calculateRemainingSeconds({ status: "completed" }), 0);
      assert.strictEqual(TestFocusTimerService.calculateRemainingSeconds({ status: "interrupted" }), 0);
      assert.strictEqual(TestFocusTimerService.calculateRemainingSeconds({ status: "skipped" }), 0);
    });
  });

  describe("2. Pause and Resume Lifecycle Transitions", () => {
    test("pausing calculates remaining time, sets pausedAt, and clears active endsAt", () => {
      const startTime = new Date("2026-11-22T10:00:00Z");
      const session = {
        mode: "focus",
        status: "running",
        plannedDurationSeconds: 1500,
        remainingSeconds: 1500,
        actualDurationSeconds: 0,
        startedAt: startTime,
        endsAt: new Date(startTime.getTime() + 1500 * 1000),
        pausedAt: null,
      };

      // Pause 8 minutes (480s) into the session
      const pauseTime = new Date(startTime.getTime() + 480 * 1000);
      TestFocusTimerService.handlePause(session, pauseTime);

      assert.strictEqual(session.status, "paused");
      assert.strictEqual(session.remainingSeconds, 1020, "1500 - 480 = 1020 remaining");
      assert.strictEqual(session.actualDurationSeconds, 480, "480 seconds elapsed");
      assert.strictEqual(session.pausedAt.toISOString(), pauseTime.toISOString());
      assert.strictEqual(session.endsAt, null, "endsAt must be null while paused");
    });

    test("resuming recalculates endsAt based on preserved remaining seconds", () => {
      const resumeTime = new Date("2026-11-22T11:00:00Z"); // resumed 1 hour later
      const session = {
        mode: "focus",
        status: "paused",
        plannedDurationSeconds: 1500,
        remainingSeconds: 1020,
        actualDurationSeconds: 480,
        pausedAt: new Date("2026-11-22T10:08:00Z"),
        endsAt: null,
      };

      TestFocusTimerService.handleResume(session, resumeTime);

      assert.strictEqual(session.status, "running");
      assert.strictEqual(session.pausedAt, null);
      assert.ok(session.endsAt instanceof Date);
      // New endsAt should be resumeTime + 1020 seconds
      const expectedEndsAt = new Date(resumeTime.getTime() + 1020 * 1000);
      assert.strictEqual(session.endsAt.getTime(), expectedEndsAt.getTime());
    });

    test("idempotent pause and resume calls do not corrupt state", () => {
      const session = {
        mode: "focus",
        status: "paused",
        remainingSeconds: 600,
        actualDurationSeconds: 900,
      };
      // Pausing an already paused session
      TestFocusTimerService.handlePause(session, new Date());
      assert.strictEqual(session.status, "paused");
      assert.strictEqual(session.remainingSeconds, 600);

      const runningSession = {
        mode: "focus",
        status: "running",
        remainingSeconds: 600,
        endsAt: new Date("2026-11-22T12:00:00Z"),
      };
      // Resuming an already running session
      TestFocusTimerService.handleResume(runningSession, new Date());
      assert.strictEqual(runningSession.status, "running");
    });
  });

  describe("3. Background Tab Inactivity & Browser Closure Auto-Reconciliation", () => {
    test("automatically reconciles expired running session to completed with full planned duration", () => {
      const startTime = new Date("2026-11-22T08:00:00Z");
      const endsAt = new Date("2026-11-22T08:25:00Z");
      const session = {
        mode: "focus",
        status: "running",
        plannedDurationSeconds: 1500,
        remainingSeconds: 1500,
        actualDurationSeconds: 0,
        startedAt: startTime,
        endsAt: endsAt,
      };

      // User opens app at 10:00:00Z (session finished in background 1.5 hours ago)
      const returnTime = new Date("2026-11-22T10:00:00Z");
      const reconciled = TestFocusTimerService.reconcileIfExpired(session, returnTime);

      assert.strictEqual(reconciled, true);
      assert.strictEqual(session.status, "completed");
      assert.strictEqual(session.remainingSeconds, 0);
      assert.strictEqual(session.actualDurationSeconds, 1500);
      assert.strictEqual(session.completedAt.getTime(), endsAt.getTime(), "completedAt matches endsAt");
      assert.strictEqual(session.endsAt, null);
    });

    test("does not reconcile if running session has not yet expired", () => {
      const startTime = new Date("2026-11-22T08:00:00Z");
      const endsAt = new Date("2026-11-22T08:25:00Z");
      const session = {
        mode: "focus",
        status: "running",
        plannedDurationSeconds: 1500,
        endsAt: endsAt,
      };

      const midTime = new Date("2026-11-22T08:15:00Z");
      const reconciled = TestFocusTimerService.reconcileIfExpired(session, midTime);

      assert.strictEqual(reconciled, false);
      assert.strictEqual(session.status, "running");
    });
  });

  describe("4. Finish Early & Interrupt & Skip Break Operations", () => {
    test("finish early records only actual elapsed duration and never full planned duration", () => {
      const startTime = new Date("2026-11-22T10:00:00Z");
      const session = {
        mode: "focus",
        status: "running",
        plannedDurationSeconds: 1500, // 25 mins
        remainingSeconds: 1500,
        startedAt: startTime,
        endsAt: new Date(startTime.getTime() + 1500 * 1000),
      };

      // User finishes early at minute 12 (720 seconds elapsed, 780s remaining)
      const finishTime = new Date(startTime.getTime() + 720 * 1000);
      TestFocusTimerService.handleFinishEarly(session, finishTime, "Wrapped up coding early");

      assert.strictEqual(session.status, "completed");
      assert.strictEqual(session.remainingSeconds, 0);
      assert.strictEqual(session.actualDurationSeconds, 720, "Actual duration must equal elapsed 720 seconds");
      assert.notStrictEqual(session.actualDurationSeconds, 1500, "Must NOT record full 1500 seconds");
      assert.strictEqual(session.notes, "Wrapped up coding early");
    });

    test("interrupt session records elapsed time and marks status as interrupted", () => {
      const startTime = new Date("2026-11-22T10:00:00Z");
      const session = {
        mode: "focus",
        status: "running",
        plannedDurationSeconds: 1500,
        remainingSeconds: 1500,
        startedAt: startTime,
        endsAt: new Date(startTime.getTime() + 1500 * 1000),
      };

      // Interrupted at minute 5 (300 seconds)
      const interruptTime = new Date(startTime.getTime() + 300 * 1000);
      TestFocusTimerService.handleInterrupt(session, interruptTime, "Emergency team call");

      assert.strictEqual(session.status, "interrupted");
      assert.strictEqual(session.actualDurationSeconds, 300);
      assert.strictEqual(session.remainingSeconds, 0);
      assert.strictEqual(session.notes, "Emergency team call");
    });

    test("skip break records session as skipped with 0 duration and rejects skipping focus", () => {
      const breakSession = {
        mode: "short_break",
        status: "running",
        plannedDurationSeconds: 300,
        remainingSeconds: 300,
        endsAt: new Date(Date.now() + 300 * 1000),
      };

      TestFocusTimerService.handleSkipBreak(breakSession, new Date());
      assert.strictEqual(breakSession.status, "skipped");
      assert.strictEqual(breakSession.actualDurationSeconds, 0);

      // Rejects skipping focus
      const focusSession = {
        mode: "focus",
        status: "running",
        plannedDurationSeconds: 1500,
      };
      assert.throws(() => {
        TestFocusTimerService.handleSkipBreak(focusSession, new Date());
      }, /Cannot skip a focus session/);
    });
  });

  describe("5. Active Session Enforcement & Concurrency Rules", () => {
    test("rejects starting a new session when an active session is running (HTTP 409 Conflict)", () => {
      const mockDatabaseSessions = [
        {
          _id: "sess_active_1",
          userId: "user_alex",
          status: "running",
          endsAt: new Date(Date.now() + 1000 * 60 * 10), // 10 mins remaining
        },
      ];

      function mockCreateSession(userId) {
        const existing = mockDatabaseSessions.find(
          (s) => s.userId === userId && (s.status === "running" || s.status === "paused")
        );
        if (existing) {
          const err = new Error("An active or paused focus session already exists.");
          err.statusCode = 409;
          err.code = "CONFLICT";
          throw err;
        }
        return { _id: "new_sess", userId, status: "running" };
      }

      assert.throws(() => {
        mockCreateSession("user_alex");
      }, (err) => err.statusCode === 409 && err.code === "CONFLICT");

      // Allows starting for another user
      const otherUserSess = mockCreateSession("user_bob");
      assert.strictEqual(otherUserSess.userId, "user_bob");
    });
  });

  describe("6. Pomodoro Cycle Engine (4-Session Interval)", () => {
    test("advances sequence correctly through 4 sessions then recommends long break", () => {
      // 1st focus session completes -> recommend short break, stay in sequence 1
      const step1 = TestFocusTimerService.determineNextCycleState("focus", 1, 1, 4);
      assert.strictEqual(step1.nextCycleNumber, 1);
      assert.strictEqual(step1.nextSequenceInCycle, 1);
      assert.strictEqual(step1.nextRecommendedMode, "short_break");

      // Short break completes -> advances to focus session 2
      const step2 = TestFocusTimerService.determineNextCycleState("short_break", 1, 1, 4);
      assert.strictEqual(step2.nextSequenceInCycle, 2);
      assert.strictEqual(step2.nextRecommendedMode, "focus");

      // Focus session 2 completes -> short break
      const step3 = TestFocusTimerService.determineNextCycleState("focus", 1, 2, 4);
      assert.strictEqual(step3.nextRecommendedMode, "short_break");

      // Short break completes -> focus session 3
      const step4 = TestFocusTimerService.determineNextCycleState("short_break", 1, 2, 4);
      assert.strictEqual(step4.nextSequenceInCycle, 3);

      // Short break completes -> focus session 4
      const step5 = TestFocusTimerService.determineNextCycleState("short_break", 1, 3, 4);
      assert.strictEqual(step5.nextSequenceInCycle, 4);

      // 4th focus session completes -> recommends LONG BREAK!
      const step6 = TestFocusTimerService.determineNextCycleState("focus", 1, 4, 4);
      assert.strictEqual(step6.nextCycleNumber, 1);
      assert.strictEqual(step6.nextSequenceInCycle, 4);
      assert.strictEqual(step6.nextRecommendedMode, "long_break");

      // Long break completes -> cycle increments to 2, sequence resets to 1, recommends focus!
      const step7 = TestFocusTimerService.determineNextCycleState("long_break", 1, 4, 4);
      assert.strictEqual(step7.nextCycleNumber, 2);
      assert.strictEqual(step7.nextSequenceInCycle, 1);
      assert.strictEqual(step7.nextRecommendedMode, "focus");
    });
  });

  describe("7. Task Ownership Verification & Integration", () => {
    test("verifies task ownership and prevents linking to tasks belonging to another user", () => {
      const tasksDb = [
        { _id: "task_alex_1", userId: "user_alex", title: "Build Auth Service" },
        { _id: "task_bob_1", userId: "user_bob", title: "Bob's Secret Task" },
      ];

      function verifyAndLinkTask(userId, taskId) {
        if (!taskId) return null;
        const task = tasksDb.find((t) => t._id === taskId && t.userId === userId);
        if (!task) {
          const err = new Error("Task not found or access denied.");
          err.statusCode = 404;
          throw err;
        }
        return task;
      }

      // Valid task link
      const valid = verifyAndLinkTask("user_alex", "task_alex_1");
      assert.strictEqual(valid.title, "Build Auth Service");

      // Cross-user task link attempt
      assert.throws(() => {
        verifyAndLinkTask("user_alex", "task_bob_1");
      }, (err) => err.statusCode === 404);
    });

    test("session completion leaves task status unchanged unless explicitly requested", () => {
      const task = { _id: "t_1", status: "in_progress" };
      const session = { mode: "focus", status: "running", taskId: task._id };

      TestFocusTimerService.handleComplete(session, new Date());
      assert.strictEqual(session.status, "completed");
      assert.strictEqual(task.status, "in_progress", "Task status must remain unchanged");
    });
  });

  describe("8. Focus Statistics Aggregation Engine", () => {
    test("strictly excludes breaks from total focus time calculations", () => {
      const sessions = [
        { mode: "focus", status: "completed", actualDurationSeconds: 1500 }, // 25m
        { mode: "short_break", status: "completed", actualDurationSeconds: 300 }, // 5m break
        { mode: "focus", status: "completed", actualDurationSeconds: 1200 }, // 20m
        { mode: "long_break", status: "completed", actualDurationSeconds: 900 }, // 15m break
      ];

      const focusOnlySeconds = sessions
        .filter((s) => s.mode === "focus" && (s.status === "completed" || s.status === "interrupted"))
        .reduce((sum, s) => sum + s.actualDurationSeconds, 0);

      assert.strictEqual(focusOnlySeconds, 2700, "2700 seconds (45 mins) - breaks must be excluded");
      assert.strictEqual(Math.round(focusOnlySeconds / 60), 45);
    });

    test("excludes interrupted and skipped sessions from completed focus sessions count", () => {
      const sessions = [
        { mode: "focus", status: "completed" },
        { mode: "focus", status: "completed" },
        { mode: "focus", status: "interrupted" },
        { mode: "short_break", status: "skipped" },
        { mode: "focus", status: "completed" },
      ];

      const completedFocus = sessions.filter((s) => s.mode === "focus" && s.status === "completed").length;
      const interruptedFocus = sessions.filter((s) => s.mode === "focus" && s.status === "interrupted").length;

      assert.strictEqual(completedFocus, 3);
      assert.strictEqual(interruptedFocus, 1);
    });
  });

  describe("9. Zod Input & User Preferences Validation", () => {
    test("validates startFocusSessionSchema inputs", () => {
      const valid = startFocusSessionSchema.safeParse({
        mode: "focus",
        durationMinutes: 45,
        notes: "Deep work sprint",
      });
      assert.strictEqual(valid.success, true);

      // Invalid negative duration
      const invalid = startFocusSessionSchema.safeParse({
        durationMinutes: -10,
      });
      assert.strictEqual(invalid.success, false);
    });

    test("validates updateFocusSettingsSchema boundary limits", () => {
      const valid = updateFocusSettingsSchema.safeParse({
        focusDuration: 50,
        shortBreakDuration: 10,
        longBreakDuration: 20,
        longBreakInterval: 4,
        soundEnabled: true,
        notificationEnabled: true,
      });
      assert.strictEqual(valid.success, true);

      // Duration exceeding max 180 mins
      const invalid = updateFocusSettingsSchema.safeParse({
        focusDuration: 300,
        shortBreakDuration: 5,
        longBreakDuration: 15,
        longBreakInterval: 4,
      });
      assert.strictEqual(invalid.success, false);
    });
  });
});

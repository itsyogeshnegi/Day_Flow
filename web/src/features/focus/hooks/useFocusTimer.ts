"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { IFocusSession } from "../types/focus.types";

interface UseFocusTimerProps {
  session: IFocusSession | null;
  soundEnabled?: boolean;
  notificationEnabled?: boolean;
  onExpire?: () => void;
}

/**
 * Plays a pleasant synthesizer chime via Web Audio API.
 * No external mp3 asset required; works offline and reliably.
 */
function playCompletionChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 arpeggio

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);

      gain.gain.setValueAtTime(0, ctx.currentTime + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + idx * 0.12 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.7);
    });
  } catch (e) {
    console.warn("Could not play audio chime:", e);
  }
}

/**
 * Triggers a browser desktop notification if permission granted.
 */
function triggerBrowserNotification(title: string, body: string) {
  try {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/favicon.ico",
      });
    }
  } catch (e) {
    console.warn("Could not trigger browser notification:", e);
  }
}

export function useFocusTimer({
  session,
  soundEnabled = true,
  notificationEnabled = true,
  onExpire,
}: UseFocusTimerProps) {
  // Current remaining seconds computed directly from server timestamps
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (!session) return 25 * 60;
    if (session.status === "paused") return session.remainingSeconds;
    if (session.status === "running" && session.endsAt) {
      const diffMs = new Date(session.endsAt).getTime() - Date.now();
      return Math.max(0, Math.ceil(diffMs / 1000));
    }
    return session.remainingSeconds;
  });

  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const hasNotifiedRef = useRef(false);

  // Recalculate remaining seconds from authoritative endsAt timestamp
  const syncRemainingTime = useCallback(() => {
    if (!session) return;

    if (session.status === "paused") {
      setRemainingSeconds(session.remainingSeconds);
      return;
    }

    if (session.status === "running" && session.endsAt) {
      const endsAtMs = new Date(session.endsAt).getTime();
      const nowMs = Date.now();
      const diffSeconds = Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
      setRemainingSeconds(diffSeconds);

      if (diffSeconds === 0 && !hasNotifiedRef.current) {
        hasNotifiedRef.current = true;
        if (soundEnabled) playCompletionChime();
        if (notificationEnabled) {
          const modeLabel =
            session.mode === "focus"
              ? "Focus session completed!"
              : session.mode === "short_break"
              ? "Short break finished!"
              : "Long break finished!";
          triggerBrowserNotification("DayFlow Focus Timer", modeLabel);
        }
        if (onExpireRef.current) {
          onExpireRef.current();
        }
      }
    } else {
      setRemainingSeconds(session.remainingSeconds);
    }
  }, [session, soundEnabled, notificationEnabled]);

  // Sync on session update
  useEffect(() => {
    hasNotifiedRef.current = false;
    syncRemainingTime();
  }, [session, syncRemainingTime]);

  // Timer ticker and background tab recovery
  useEffect(() => {
    if (!session || session.status !== "running") return;

    // Run tick every 500ms to keep display sharp and responsive
    const interval = setInterval(() => {
      syncRemainingTime();
    }, 500);

    // Instant recovery when user switches back to this tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncRemainingTime();
      }
    };

    const handleFocus = () => {
      syncRemainingTime();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [session, syncRemainingTime]);

  // Document title ticker
  useEffect(() => {
    if (!session || session.status !== "running") {
      document.title = "Focus | DayFlow";
      return;
    }

    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    const modeName =
      session.mode === "focus"
        ? "Focus"
        : session.mode === "short_break"
        ? "Short Break"
        : "Long Break";

    document.title = `(${formatted}) ${modeName} • DayFlow`;

    return () => {
      document.title = "Focus | DayFlow";
    };
  }, [remainingSeconds, session]);

  // Format helpers
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const planned = session?.plannedDurationSeconds || 25 * 60;
  const elapsed = Math.max(0, planned - remainingSeconds);
  const progressRatio = planned > 0 ? Math.min(1, Math.max(0, elapsed / planned)) : 0;
  const progressPercent = Math.round(progressRatio * 100);

  return {
    remainingSeconds,
    formattedTime,
    minutes,
    seconds,
    progressRatio,
    progressPercent,
    elapsedSeconds: elapsed,
    syncRemainingTime,
  };
}

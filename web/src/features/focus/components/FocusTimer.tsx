"use client";

import React, { useState } from "react";
import { TimerProgressRing } from "./TimerProgressRing";
import { FocusControls } from "./FocusControls";
import { FocusModeSelector } from "./FocusModeSelector";
import { FocusTaskSelector } from "./FocusTaskSelector";
import { FocusSettingsModal } from "./FocusSettings";
import { useActiveFocusSession, useFocusSettings } from "../hooks/useFocusSession";
import { useFocusMutations } from "../hooks/useFocusMutations";
import { useFocusTimer } from "../hooks/useFocusTimer";
import { FocusMode, FocusStatus } from "../types/focus.types";
import { ITask } from "@/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { Settings } from "lucide-react";

interface FocusTimerProps {
  tasks: ITask[];
}

export function FocusTimer({ tasks }: FocusTimerProps) {
  const { toast } = useToast();
  const [confirmAction, setConfirmAction] = useState<"finish" | "interrupt" | null>(null);
  const { data: activeData, isLoading: isActiveLoading } = useActiveFocusSession();
  const { data: settingsData } = useFocusSettings();

  const activeSession = activeData?.session || null;
  const cycleInfo = activeData?.cycleInfo || {
    cycleNumber: 1,
    sequenceInCycle: 1,
    totalInCycle: 4,
    nextRecommendedMode: "focus" as FocusMode,
  };

  const settings = settingsData || {
    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    longBreakInterval: 4,
    autoStartBreaks: false,
    autoStartFocus: false,
    soundEnabled: true,
    notificationEnabled: true,
  };

  const [selectedMode, setSelectedMode] = useState<FocusMode>("focus");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const mutations = useFocusMutations();

  // If a session is active, its mode takes precedence
  const effectiveMode = activeSession ? activeSession.mode : selectedMode;
  const effectiveStatus: FocusStatus | "idle" = activeSession ? activeSession.status : "idle";
  const effectiveTaskId = activeSession ? activeSession.taskId || null : selectedTaskId;
  const effectiveTaskTitle = activeSession?.taskTitle || tasks.find((t) => t._id === selectedTaskId)?.title || null;

  // Real timestamp timer hook
  const timer = useFocusTimer({
    session: activeSession,
    soundEnabled: settings.soundEnabled,
    notificationEnabled: settings.notificationEnabled,
    onExpire: () => {
      if (activeSession) {
        mutations.completeSession({ sessionId: activeSession._id });
      }
    },
  });

  // Calculate default display time when idle
  const idleDurationMinutes =
    effectiveMode === "focus"
      ? settings.focusDuration
      : effectiveMode === "short_break"
      ? settings.shortBreakDuration
      : settings.longBreakDuration;

  const displayTime = activeSession
    ? timer.formattedTime
    : `${String(idleDurationMinutes).padStart(2, "0")}:00`;

  const displayProgress = activeSession ? timer.progressRatio : 0;

  // Actions
  const handleStart = async () => {
    try {
      await mutations.startSession({
        mode: effectiveMode,
        taskId: selectedTaskId || null,
        durationMinutes: idleDurationMinutes,
      });
    } catch (err: any) {
      toast({
        title: "Could not start session",
        description: err.message || "Failed to start focus session.",
        type: "error",
      });
    }
  };

  const handlePause = async () => {
    if (!activeSession) return;
    try {
      await mutations.pauseSession(activeSession._id);
    } catch (err: any) {
      toast({
        title: "Pause failed",
        description: err.message || "Could not pause focus session.",
        type: "error",
      });
    }
  };

  const handleResume = async () => {
    if (!activeSession) return;
    try {
      await mutations.resumeSession(activeSession._id);
    } catch (err: any) {
      toast({
        title: "Resume failed",
        description: err.message || "Could not resume focus session.",
        type: "error",
      });
    }
  };

  const handleFinishEarly = () => {
    if (!activeSession) return;
    setConfirmAction("finish");
  };

  const handleInterrupt = () => {
    if (!activeSession) return;
    setConfirmAction("interrupt");
  };

  const executeConfirmedAction = async () => {
    if (!activeSession || !confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);
    try {
      if (action === "finish") {
        await mutations.finishEarly({ sessionId: activeSession._id });
        toast({
          title: "Focus session saved",
          description: "Elapsed focus time has been recorded.",
          type: "success",
        });
      } else {
        await mutations.interruptSession({ sessionId: activeSession._id });
        toast({
          title: "Session interrupted",
          description: "Elapsed time was saved to your session log.",
          type: "info",
        });
      }
    } catch (err: any) {
      toast({
        title: "Action failed",
        description: err.message || "Could not update focus session.",
        type: "error",
      });
    }
  };

  const handleSkipBreak = async () => {
    if (!activeSession) return;
    try {
      await mutations.skipBreak(activeSession._id);
    } catch (err: any) {
      console.error("Skip break failed:", err);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 via-card/50 to-background p-4 sm:p-8 md:p-10 shadow-lg backdrop-blur-md max-w-full">
      {/* Top Bar: Settings Button */}
      <div className="w-full flex items-center justify-between mb-4">
        <FocusModeSelector
          currentMode={effectiveMode}
          status={effectiveStatus}
          focusDuration={settings.focusDuration}
          shortBreakDuration={settings.shortBreakDuration}
          longBreakDuration={settings.longBreakDuration}
          onSelectMode={(mode) => setSelectedMode(mode)}
          disabled={effectiveStatus === "running"}
        />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsSettingsOpen(true)}
          className="h-9 w-9 p-0 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          title="Timer preferences"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>

      {/* Circular Progress Countdown */}
      <TimerProgressRing
        formattedTime={displayTime}
        progressRatio={displayProgress}
        mode={effectiveMode}
        status={effectiveStatus}
        cycleNumber={cycleInfo.cycleNumber}
        sequenceInCycle={cycleInfo.sequenceInCycle}
        totalInCycle={cycleInfo.totalInCycle}
        taskTitle={effectiveTaskTitle}
      />

      {/* Task Selector (when idle or shows linked task) */}
      <div className="w-full max-w-sm mt-4 mb-6">
        <FocusTaskSelector
          tasks={tasks}
          selectedTaskId={effectiveTaskId}
          onSelectTask={(id) => setSelectedTaskId(id)}
          disabled={effectiveStatus === "running" || effectiveStatus === "paused"}
        />
      </div>

      {/* Control Actions */}
      <FocusControls
        status={effectiveStatus}
        mode={effectiveMode}
        onStart={handleStart}
        onPause={handlePause}
        onResume={handleResume}
        onFinishEarly={handleFinishEarly}
        onInterrupt={handleInterrupt}
        onSkipBreak={handleSkipBreak}
        isLoading={
          mutations.isStarting ||
          mutations.isPausing ||
          mutations.isResuming ||
          mutations.isCompleting ||
          mutations.isFinishingEarly ||
          mutations.isInterrupting ||
          mutations.isSkipping
        }
      />

      {/* Settings Modal */}
      <FocusSettingsModal
        settings={settings}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={(data) => mutations.updateSettings(data as any)}
      />

      {/* Styled Session Confirmation Modal */}
      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={
          confirmAction === "finish"
            ? "Finish Session Early?"
            : "Interrupt Focus Session?"
        }
        description={
          confirmAction === "finish"
            ? "Finish this session early and save the elapsed focus time to your analytics?"
            : "Interrupt this session? Elapsed time will be saved, but it will not count as a completed session."
        }
        confirmLabel={confirmAction === "finish" ? "Finish & Save" : "Interrupt Session"}
        variant={confirmAction === "finish" ? "default" : "destructive"}
        onConfirm={executeConfirmedAction}
      />
    </div>
  );
}

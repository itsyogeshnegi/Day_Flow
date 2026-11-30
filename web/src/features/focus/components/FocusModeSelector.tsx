"use client";

import React, { useState } from "react";
import { FocusMode, FocusStatus } from "../types/focus.types";
import { Sparkles, Coffee, Sunset } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface FocusModeSelectorProps {
  currentMode: FocusMode;
  status: FocusStatus | "idle";
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  onSelectMode: (mode: FocusMode) => void;
  disabled?: boolean;
}

export function FocusModeSelector({
  currentMode,
  status,
  focusDuration,
  shortBreakDuration,
  longBreakDuration,
  onSelectMode,
  disabled = false,
}: FocusModeSelectorProps) {
  const modes: Array<{ id: FocusMode; label: string; duration: number; icon: React.ReactNode }> = [
    {
      id: "focus",
      label: "Focus",
      duration: focusDuration,
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
    {
      id: "short_break",
      label: "Short Break",
      duration: shortBreakDuration,
      icon: <Coffee className="h-3.5 w-3.5" />,
    },
    {
      id: "long_break",
      label: "Long Break",
      duration: longBreakDuration,
      icon: <Sunset className="h-3.5 w-3.5" />,
    },
  ];

  const [pendingMode, setPendingMode] = useState<FocusMode | null>(null);

  const handleModeClick = (modeId: FocusMode) => {
    if (disabled) return;
    if (status !== "idle" && modeId !== currentMode) {
      setPendingMode(modeId);
      return;
    }
    onSelectMode(modeId);
  };

  return (
    <>
      <div className="flex items-center justify-center">
        <div className="inline-flex rounded-xl bg-secondary/60 p-1 border border-border/60 shadow-sm backdrop-blur">
          {modes.map((m) => {
            const isActive = currentMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeClick(m.id)}
                disabled={disabled}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-background text-foreground shadow-sm ring-1 ring-border/50"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/40"
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  isActive ? "bg-secondary text-foreground" : "bg-muted/40 text-muted-foreground"
                }`}>
                  {m.duration}m
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ConfirmDialog
        open={pendingMode !== null}
        onOpenChange={(open) => {
          if (!open) setPendingMode(null);
        }}
        title="Switch Focus Mode?"
        description="A session is currently in progress. Switching modes will abandon the current timer."
        confirmLabel="Switch Mode"
        onConfirm={() => {
          if (pendingMode) {
            onSelectMode(pendingMode);
            setPendingMode(null);
          }
        }}
      />
    </>
  );
}

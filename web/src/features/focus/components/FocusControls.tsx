"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, Square, SkipForward, AlertCircle } from "lucide-react";
import { FocusMode, FocusStatus } from "../types/focus.types";

interface FocusControlsProps {
  status: FocusStatus | "idle";
  mode: FocusMode;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onFinishEarly: () => void;
  onInterrupt: () => void;
  onSkipBreak: () => void;
  isLoading?: boolean;
}

export function FocusControls({
  status,
  mode,
  onStart,
  onPause,
  onResume,
  onFinishEarly,
  onInterrupt,
  onSkipBreak,
  isLoading = false,
}: FocusControlsProps) {
  const isBreak = mode === "short_break" || mode === "long_break";

  if (status === "idle") {
    return (
      <div className="flex items-center justify-center gap-3">
        <Button
          size="lg"
          onClick={onStart}
          disabled={isLoading}
          className="px-8 h-12 text-base font-semibold shadow-lg hover:shadow-primary/20 transition-all rounded-xl gap-2"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>{isBreak ? "Start Break" : "Start Focus"}</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {/* Pause / Resume button */}
      {status === "running" ? (
        <Button
          size="lg"
          variant="secondary"
          onClick={onPause}
          disabled={isLoading}
          className="px-6 h-12 text-sm font-semibold rounded-xl gap-2 shadow-sm"
        >
          <Pause className="h-4 w-4" />
          <span>Pause</span>
        </Button>
      ) : (
        <Button
          size="lg"
          onClick={onResume}
          disabled={isLoading}
          className="px-6 h-12 text-sm font-semibold rounded-xl gap-2 shadow-sm"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Resume</span>
        </Button>
      )}

      {/* Break: Skip Break */}
      {isBreak ? (
        <Button
          size="lg"
          variant="outline"
          onClick={onSkipBreak}
          disabled={isLoading}
          className="px-5 h-12 text-sm font-semibold rounded-xl gap-2"
        >
          <SkipForward className="h-4 w-4" />
          <span>Skip Break</span>
        </Button>
      ) : (
        <>
          {/* Focus: Finish Early */}
          <Button
            size="lg"
            variant="outline"
            onClick={onFinishEarly}
            disabled={isLoading}
            className="px-5 h-12 text-sm font-semibold rounded-xl gap-2 hover:bg-primary/10 hover:text-primary"
            title="Complete session now and save elapsed time"
          >
            <Square className="h-4 w-4" />
            <span>Finish Early</span>
          </Button>

          {/* Focus: Interrupt */}
          <Button
            size="lg"
            variant="ghost"
            onClick={onInterrupt}
            disabled={isLoading}
            className="px-4 h-12 text-sm font-medium rounded-xl gap-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Stop session without recording as completed"
          >
            <AlertCircle className="h-4 w-4" />
            <span>Interrupt</span>
          </Button>
        </>
      )}
    </div>
  );
}

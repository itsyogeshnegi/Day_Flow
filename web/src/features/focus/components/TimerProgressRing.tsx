"use client";

import React from "react";
import { FocusMode, FocusStatus } from "../types/focus.types";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Coffee, Sunset } from "lucide-react";

interface TimerProgressRingProps {
  formattedTime: string;
  progressRatio: number; // 0 to 1
  mode: FocusMode;
  status: FocusStatus | "idle";
  cycleNumber: number;
  sequenceInCycle: number;
  totalInCycle: number;
  taskTitle?: string | null;
}

const MODE_CONFIG: Record<
  FocusMode,
  { label: string; strokeColor: string; bgStroke: string; icon: React.ReactNode; glowColor: string }
> = {
  focus: {
    label: "Focus Session",
    strokeColor: "#6366f1", // primary indigo
    bgStroke: "rgba(99, 102, 241, 0.12)",
    icon: <Sparkles className="h-4 w-4 text-primary animate-pulse" />,
    glowColor: "rgba(99, 102, 241, 0.25)",
  },
  short_break: {
    label: "Short Break",
    strokeColor: "#10b981", // emerald
    bgStroke: "rgba(16, 185, 129, 0.12)",
    icon: <Coffee className="h-4 w-4 text-emerald-500" />,
    glowColor: "rgba(16, 185, 129, 0.25)",
  },
  long_break: {
    label: "Long Break",
    strokeColor: "#8b5cf6", // violet
    bgStroke: "rgba(139, 92, 246, 0.12)",
    icon: <Sunset className="h-4 w-4 text-purple-500" />,
    glowColor: "rgba(139, 92, 246, 0.25)",
  },
};

export function TimerProgressRing({
  formattedTime,
  progressRatio,
  mode,
  status,
  cycleNumber,
  sequenceInCycle,
  totalInCycle,
  taskTitle,
}: TimerProgressRingProps) {
  const size = 320;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Progress goes from 0 (empty or full remaining) to 1.
  // We offset stroke so progress clockwise decreases or increases smoothly.
  const strokeDashoffset = circumference - progressRatio * circumference;

  const currentMode = MODE_CONFIG[mode];

  return (
    <div className="relative flex flex-col items-center justify-center p-2 sm:p-4 max-w-full">
      {/* SVG Ring */}
      <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80 max-w-full">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full transform -rotate-90 drop-shadow-md transition-all duration-300"
        >
          {/* Background circle track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-muted/20"
          />
          {/* Animated active stroke */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={currentMode.strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 sm:p-6 select-none">
          {/* Mode Pill */}
          <div className="flex items-center gap-1.5 mb-1.5 sm:mb-2">
            <span className="p-1 rounded-full bg-background/80 shadow-sm border border-border/60">
              {currentMode.icon}
            </span>
            <Badge
              variant="outline"
              className="text-xs font-semibold tracking-wide uppercase px-2 sm:px-2.5 py-0.5"
            >
              {currentMode.label}
            </Badge>
          </div>

          {/* Large Countdown */}
          <span
            className="text-4xl sm:text-6xl font-extrabold tracking-tight font-mono text-foreground drop-shadow-sm"
            aria-live="polite"
          >
            {formattedTime}
          </span>

          {/* Status message */}
          <div className="mt-2 min-h-[22px]">
            {status === "paused" && (
              <Badge variant="secondary" className="text-[11px] font-medium bg-amber-500/10 text-amber-500 border-amber-500/20">
                Paused
              </Badge>
            )}
            {status === "running" && (
              <span className="text-xs text-muted-foreground font-medium animate-pulse">
                Keep the momentum going
              </span>
            )}
            {status === "idle" && (
              <span className="text-xs text-muted-foreground font-medium">
                Ready to focus
              </span>
            )}
          </div>

          {/* Linked Task Indicator */}
          {taskTitle && (
            <div className="mt-3 max-w-[200px] truncate rounded-md bg-secondary/40 px-2.5 py-1 text-[11px] text-muted-foreground border border-border/50">
              🎯 <span className="font-medium text-foreground">{taskTitle}</span>
            </div>
          )}
        </div>
      </div>

      {/* Cycle Sequence Indicator */}
      <div className="mt-4 flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-2">
          {Array.from({ length: totalInCycle }).map((_, idx) => {
            const isCompleted = idx + 1 < sequenceInCycle;
            const isCurrent = idx + 1 === sequenceInCycle;
            return (
              <div
                key={idx}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? "w-7 bg-primary ring-2 ring-primary/30"
                    : isCompleted
                    ? "w-2.5 bg-primary/70"
                    : "w-2.5 bg-muted-foreground/30"
                }`}
                title={`Session ${idx + 1} of ${totalInCycle}`}
              />
            );
          })}
        </div>
        <span className="text-[11px] font-medium text-muted-foreground">
          Cycle {cycleNumber} • Session {sequenceInCycle} of {totalInCycle}
        </span>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { PageHeader } from "@/components/ui/page-header";
import { FocusTimer } from "@/features/focus/components/FocusTimer";
import { FocusStats } from "@/features/focus/components/FocusStats";
import { FocusHistory } from "@/features/focus/components/FocusHistory";
import { useFocusStats, useFocusSessionHistory } from "@/features/focus/hooks/useFocusSession";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { Brain } from "lucide-react";

export default function FocusPage() {
  const { data: stats, isLoading: isStatsLoading } = useFocusStats();
  const { data: historyData, isLoading: isHistoryLoading } = useFocusSessionHistory({ limit: 10 });
  const { data: tasksData } = useTasks({ status: "in_progress" });
  const tasks = tasksData?.tasks || [];

  const sessions = historyData?.sessions || [];

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Header */}
      <PageHeader
        title="Focus Studio"
        description="Deep work sessions with automated Pomodoro cycles, task tracking, and distraction-free audio feedback."
      >
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
          <Brain className="h-3.5 w-3.5" />
          <span>Pomodoro Flow</span>
        </div>
      </PageHeader>

      {/* 2. Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Interactive Timer (7 cols on desktop) */}
        <div className="lg:col-span-7 xl:col-span-6 space-y-6">
          <FocusTimer tasks={tasks} />
        </div>

        {/* Right Column: Statistics & History (5 cols on desktop) */}
        <div className="lg:col-span-5 xl:col-span-6 space-y-6">
          <FocusStats stats={stats} isLoading={isStatsLoading} />
          <FocusHistory sessions={sessions} isLoading={isHistoryLoading} />
        </div>
      </div>
    </div>
  );
}

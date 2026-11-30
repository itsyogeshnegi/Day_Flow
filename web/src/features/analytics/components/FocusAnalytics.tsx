"use client";

import React from "react";
import {
  Zap,
  Clock,
  Target,
  AlertCircle,
  Hourglass,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { IFocusAnalytics } from "../types/analytics.types";

interface FocusAnalyticsProps {
  focus: IFocusAnalytics;
}

export function FocusAnalytics({ focus }: FocusAnalyticsProps) {
  const chartData = focus.dailyTrends.map((d) => ({
    name: d.dateKey.slice(5),
    fullDate: d.dateKey,
    "Focus Mins": d.focusMinutes,
    Completed: d.completedCount,
  }));

  const hours = (focus.totalFocusMinutes / 60).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Focus Metric Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-primary" />
            Total Deep Work
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {focus.totalFocusMinutes}m
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">{hours} focused hours logged</p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-emerald-500" />
            Completed Sessions
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {focus.completedSessionsCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {focus.naturallyCompletedCount} natural • {focus.earlyCompletedCount} early
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-blue-500" />
            Average Session
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {focus.averageDurationMinutes}m
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            Peak sprint: {focus.longestSessionMinutes}m
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
            Interrupted Work
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {focus.interruptedCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {focus.skippedCount} break intervals skipped
          </p>
        </div>
      </div>

      {/* Daily Focus Chart */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Hourglass className="h-4 w-4 text-primary" />
            Daily Deep Focus Duration
          </CardTitle>
          <CardDescription className="text-xs">
            Focused minutes recorded per day (breaks and paused times strictly excluded)
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {chartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
              No focus sessions logged in this period.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis
                    dataKey="name"
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar dataKey="Focus Mins" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Task-linked Focus & Mode Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Linked Tasks */}
        <Card className="border border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-500" />
              Focus Time by Linked Task
            </CardTitle>
            <CardDescription className="text-xs">
              Work allocation across specific engineering deliverables
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2.5">
            {focus.taskDistribution.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-3">
                No task-linked sessions recorded.
              </p>
            ) : (
              focus.taskDistribution.slice(0, 5).map((t, idx) => (
                <div
                  key={t.taskId || `unlinked-${idx}`}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-muted/20"
                >
                  <div className="space-y-0.5 truncate max-w-[70%]">
                    <span className="text-xs font-semibold text-foreground truncate block">
                      {t.taskTitle}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {t.sessionCount} session(s)
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-primary">
                    {t.minutes}m
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Mode Breakdown */}
        <Card className="border border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Time Allocation by Session Mode
            </CardTitle>
            <CardDescription className="text-xs">
              Work vs recovery intervals
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-3">
            {focus.modeDistribution.map((m) => {
              const total = focus.modeDistribution.reduce((acc, curr) => acc + curr.minutes, 0) || 1;
              const pct = Math.round((m.minutes / total) * 100);
              const isWork = m.mode === "focus";

              return (
                <div key={m.mode} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="capitalize text-foreground">
                      {m.mode.replace("_", " ")}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {m.minutes}m ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isWork ? "bg-indigo-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

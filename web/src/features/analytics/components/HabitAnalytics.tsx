"use client";

import React from "react";
import {
  Flame,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Award,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { IHabitAnalytics } from "../types/analytics.types";

interface HabitAnalyticsProps {
  habits: IHabitAnalytics;
}

export function HabitAnalytics({ habits }: HabitAnalyticsProps) {
  const getHeatmapColor = (rate: number, scheduled: number) => {
    if (scheduled === 0) return "bg-muted/30 border-border/40";
    if (rate === 100) return "bg-emerald-500 text-white border-emerald-600";
    if (rate >= 75) return "bg-emerald-400 text-white border-emerald-500";
    if (rate >= 50) return "bg-emerald-300 dark:bg-emerald-600 border-emerald-400";
    if (rate > 0) return "bg-emerald-200 dark:bg-emerald-800 border-emerald-300";
    return "bg-rose-500/20 text-rose-500 border-rose-500/30";
  };

  return (
    <div className="space-y-6">
      {/* Habit Metric Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            Habit Consistency
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {habits.consistencyPercentage}%
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {habits.completedDaysCount} of {habits.scheduledDaysCount} scheduled
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            Peak Streak Overall
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {habits.bestStreakOverall}d
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {habits.currentStreakOverall}d active high streak
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-blue-500" />
            Skipped Days
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {habits.skippedDaysCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Permitted rest breaks</p>
        </div>

        <div className="p-3.5 rounded-xl border border-border/80 bg-card shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            Missed Check-ins
          </span>
          <div className="mt-2 text-2xl font-bold font-mono text-foreground">
            {habits.missedDaysCount}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">Unscheduled days excluded</p>
        </div>
      </div>

      {/* Habit Discipline Heatmap */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Consistency Heatmap
              </CardTitle>
              <CardDescription className="text-xs">
                Daily check-in density across scheduled habits
              </CardDescription>
            </div>

            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <span>Missed</span>
              <div className="w-2.5 h-2.5 rounded-xs bg-rose-500/20 border border-rose-500/30" />
              <div className="w-2.5 h-2.5 rounded-xs bg-muted/40 border border-border/40" />
              <div className="w-2.5 h-2.5 rounded-xs bg-emerald-200" />
              <div className="w-2.5 h-2.5 rounded-xs bg-emerald-400" />
              <div className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              <span>100%</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-2">
          {habits.heatmapData.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No habit activity recorded in this period.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {habits.heatmapData.map((d) => (
                <div
                  key={d.dateKey}
                  title={`${d.dateKey}: ${d.completed}/${d.scheduled} habits (${d.completionRate}%)`}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md border flex flex-col items-center justify-center text-[10px] font-mono transition-transform hover:scale-110 cursor-pointer ${getHeatmapColor(
                    d.completionRate,
                    d.scheduled
                  )}`}
                >
                  <span className="text-[9px] font-bold opacity-80">{d.dateKey.slice(8)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Habit Breakdown Tables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Habits */}
        <Card className="border border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Award className="h-4 w-4 text-emerald-500" />
              Highest Consistency Routines
            </CardTitle>
            <CardDescription className="text-xs">
              Routines showing strongest discipline retention
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2.5">
            {habits.bestPerformingHabits.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-3">No active habits logged.</p>
            ) : (
              habits.bestPerformingHabits.map((h) => (
                <div
                  key={h.habitId}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-muted/20"
                >
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-foreground">{h.name}</span>
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span className="capitalize">{h.category}</span>
                      <span>•</span>
                      <span className="text-orange-500 font-bold">{h.streakCurrent}d streak</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs text-emerald-500 border-emerald-500/20 bg-emerald-500/10">
                    {h.consistencyPercentage}%
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Needs Improvement */}
        <Card className="border border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-amber-500" />
              Reinforcement Focus
            </CardTitle>
            <CardDescription className="text-xs">
              Routines with lower adherence requiring attention
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-1 space-y-2.5">
            {habits.habitsNeedingImprovement.length === 0 ? (
              <p className="text-xs text-muted-foreground italic py-3">
                All routines are meeting high consistency standards!
              </p>
            ) : (
              habits.habitsNeedingImprovement.map((h) => (
                <div
                  key={h.habitId}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-muted/20"
                >
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-foreground">{h.name}</span>
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span className="capitalize">{h.category}</span>
                      <span>•</span>
                      <span>{h.completedDays}/{h.scheduledDays} completed</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs text-amber-500 border-amber-500/20 bg-amber-500/10">
                    {h.consistencyPercentage}%
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

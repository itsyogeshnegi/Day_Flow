"use client";

import React from "react";
import { Sparkles, CheckCircle2, Flame, Zap, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { IProductivityScore } from "../types/analytics.types";

interface ProductivityScoreProps {
  scoreData: IProductivityScore;
}

export function ProductivityScore({ scoreData }: ProductivityScoreProps) {
  const { score, components, weights, explanation, dailyFocusGoalMinutes } = scoreData;

  const getScoreColor = (val: number) => {
    if (val >= 80) return "text-emerald-500 border-emerald-500";
    if (val >= 60) return "text-primary border-primary";
    if (val >= 40) return "text-amber-500 border-amber-500";
    return "text-rose-500 border-rose-500";
  };

  const getBadgeVariant = (val: number) => {
    if (val >= 80) return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
    if (val >= 60) return "bg-primary/10 text-primary border-primary/20";
    if (val >= 40) return "bg-amber-500/10 text-amber-500 border-amber-500/20";
    return "bg-rose-500/10 text-rose-500 border-rose-500/20";
  };

  return (
    <Card className="border border-border/80 shadow-xs overflow-hidden">
      <CardHeader className="p-4 pb-2 flex flex-row items-start justify-between">
        <div>
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Executive Productivity Score
          </CardTitle>
          <CardDescription className="text-xs">
            Normalized 0–100 composite index weighted across tasks, habits, and deep focus
          </CardDescription>
        </div>

        <span
          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getBadgeVariant(
            score
          )}`}
        >
          {score >= 80 ? "Optimal Velocity" : score >= 60 ? "Steady Momentum" : "Needs Attention"}
        </span>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Circular Score Gauge */}
          <div className="relative flex items-center justify-center shrink-0">
            <div
              className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center bg-muted/20 shadow-inner ${getScoreColor(
                score
              )}`}
            >
              <span className="text-3xl font-extrabold tracking-tight font-mono text-foreground">
                {score}
              </span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">
                Score
              </span>
            </div>
          </div>

          {/* Components Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
            {/* Task Deliverables */}
            <div className="p-3 rounded-xl border border-border/70 bg-card/60 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  Tasks ({weights.taskWeight}%)
                </span>
                <span className="font-mono font-bold text-foreground">
                  {components.taskScore !== null ? `${components.taskScore}%` : "N/A"}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-primary h-full transition-all duration-500 rounded-full"
                  style={{ width: `${components.taskScore ?? 0}%` }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground block">Completion eligible</span>
            </div>

            {/* Habit Disciplines */}
            <div className="p-3 rounded-xl border border-border/70 bg-card/60 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-orange-500" />
                  Habits ({weights.habitWeight}%)
                </span>
                <span className="font-mono font-bold text-foreground">
                  {components.habitScore !== null ? `${components.habitScore}%` : "N/A"}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-orange-500 h-full transition-all duration-500 rounded-full"
                  style={{ width: `${components.habitScore ?? 0}%` }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground block">Scheduled consistency</span>
            </div>

            {/* Deep Focus Goal */}
            <div className="p-3 rounded-xl border border-border/70 bg-card/60 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-indigo-500" />
                  Focus ({weights.focusWeight}%)
                </span>
                <span className="font-mono font-bold text-foreground">
                  {components.focusScore !== null ? `${components.focusScore}%` : "0%"}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-indigo-500 h-full transition-all duration-500 rounded-full"
                  style={{ width: `${components.focusScore ?? 0}%` }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground block">
                Target: {dailyFocusGoalMinutes}m/day
              </span>
            </div>
          </div>
        </div>

        {/* Mathematical Explanation */}
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/60 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
          <span className="leading-relaxed">{explanation}</span>
        </div>
      </CardContent>
    </Card>
  );
}

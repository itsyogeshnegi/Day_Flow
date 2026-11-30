"use client";

import React from "react";
import { IFocusStats } from "../types/focus.types";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, CheckCircle2, AlertCircle, Flame, Target, BarChart2 } from "lucide-react";

interface FocusStatsProps {
  stats: IFocusStats | undefined;
  isLoading?: boolean;
}

export function FocusStats({ stats, isLoading = false }: FocusStatsProps) {
  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse bg-card/50">
            <CardContent className="p-4 h-24" />
          </Card>
        ))}
      </div>
    );
  }

  const statItems = [
    {
      label: "Focus Today",
      value: `${stats.totalFocusTimeTodayMinutes}m`,
      sub: `${stats.totalFocusTimeTodaySeconds} seconds logged`,
      icon: <Clock className="h-4 w-4 text-primary" />,
    },
    {
      label: "Completed Sessions",
      value: stats.completedFocusSessionsToday.toString(),
      sub: `${stats.interruptedSessionsToday} interrupted`,
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
    },
    {
      label: "Avg Session",
      value: `${stats.averageCompletedDurationMinutes}m`,
      sub: `Longest: ${stats.longestFocusSessionMinutes}m`,
      icon: <Flame className="h-4 w-4 text-amber-500" />,
    },
    {
      label: "Task Sessions",
      value: stats.taskLinkedSessionsCount.toString(),
      sub: "Linked to deliverables",
      icon: <Target className="h-4 w-4 text-indigo-500" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statItems.map((item, idx) => (
          <Card
            key={idx}
            className="border-border/60 bg-card/60 backdrop-blur-sm transition-all hover:border-border"
          >
            <CardContent className="p-4 flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {item.label}
                </p>
                <p className="text-2xl font-bold tracking-tight text-foreground mt-1">
                  {item.value}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{item.sub}</p>
              </div>
              <div className="p-2 rounded-xl bg-secondary/80 border border-border/50">
                {item.icon}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 7-Day Consistency Sparkline/Bar Visual */}
      {stats.recentActivity && stats.recentActivity.length > 0 && (
        <Card className="border-border/60 bg-card/50 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">
                7-Day Focus Distribution
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground font-medium">
              Daily minutes
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-20 pt-2">
            {stats.recentActivity.map((day) => {
              const maxMinutes = Math.max(
                60,
                ...stats.recentActivity.map((d) => d.focusMinutes)
              );
              const heightPercent = Math.min(
                100,
                Math.max(8, Math.round((day.focusMinutes / maxMinutes) * 100))
              );
              const dayName = new Date(day.date).toLocaleDateString("en-US", {
                weekday: "narrow",
              });

              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center gap-1 group relative h-full justify-end"
                >
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full max-w-[28px] rounded-md transition-all duration-300 ${
                      day.focusMinutes > 0
                        ? "bg-primary/80 group-hover:bg-primary"
                        : "bg-muted/30"
                    }`}
                  />
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {dayName}
                  </span>

                  {/* Tooltip on hover */}
                  <div className="absolute -top-7 hidden group-hover:flex z-10 px-2 py-0.5 rounded bg-popover text-popover-foreground text-[10px] font-semibold border shadow whitespace-nowrap">
                    {day.focusMinutes}m ({day.sessionsCount} sessions)
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

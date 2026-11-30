"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight, Minus, ArrowRightLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { IPeriodComparison, MetricComparison } from "../types/analytics.types";

interface PeriodComparisonProps {
  comparison: IPeriodComparison;
  currentRangeLabel: string;
  previousRangeLabel: string;
}

export function PeriodComparison({
  comparison,
  currentRangeLabel,
  previousRangeLabel,
}: PeriodComparisonProps) {
  const metrics: { label: string; data: MetricComparison; unit?: string }[] = [
    { label: "Tasks Completed", data: comparison.tasksCompleted },
    { label: "Task Completion Rate", data: comparison.taskCompletionRate, unit: "%" },
    { label: "Total Focus Time", data: comparison.focusMinutes, unit: "m" },
    { label: "Completed Focus Sessions", data: comparison.completedFocusSessions },
    { label: "Habit Consistency", data: comparison.habitConsistency, unit: "%" },
    { label: "Overdue Tasks", data: comparison.overdueTasks },
    { label: "Productivity Score", data: comparison.productivityScore, unit: "/100" },
  ];

  return (
    <Card className="border border-border/80 shadow-xs overflow-hidden">
      <CardHeader className="p-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-primary" />
              Comparative Period Velocity
            </CardTitle>
            <CardDescription className="text-xs">
              Direct mathematical delta between current window and the preceding equivalent interval
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-lg border border-border/50">
            <span>{currentRangeLabel}</span>
            <span>vs</span>
            <span>{previousRangeLabel}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-2">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border/60 text-muted-foreground font-semibold">
                <th className="py-2.5 px-3">Metric</th>
                <th className="py-2.5 px-3 text-right">Current Period</th>
                <th className="py-2.5 px-3 text-right">Previous Period</th>
                <th className="py-2.5 px-3 text-right">Net Change</th>
                <th className="py-2.5 px-3 text-right">Velocity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 font-mono">
              {metrics.map((m) => {
                const diffSign = m.data.absoluteDiff > 0 ? "+" : "";
                const isImproved = m.data.direction === "improved";
                const isDeclined = m.data.direction === "declined";

                return (
                  <tr key={m.label} className="hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 px-3 font-sans font-medium text-foreground">
                      {m.label}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-foreground">
                      {m.data.current}
                      {m.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right text-muted-foreground">
                      {m.data.previous}
                      {m.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span
                        className={`font-semibold ${
                          isImproved
                            ? "text-emerald-500"
                            : isDeclined
                            ? "text-rose-500"
                            : "text-muted-foreground"
                        }`}
                      >
                        {diffSign}
                        {m.data.absoluteDiff}
                        {m.unit}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {m.data.isMeaningful ? (
                        <span
                          className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            isImproved
                              ? "bg-emerald-500/10 text-emerald-500"
                              : isDeclined
                              ? "bg-rose-500/10 text-rose-500"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isImproved ? (
                            <ArrowUpRight className="h-3 w-3 mr-0.5" />
                          ) : isDeclined ? (
                            <ArrowDownRight className="h-3 w-3 mr-0.5" />
                          ) : (
                            <Minus className="h-3 w-3 mr-0.5" />
                          )}
                          {diffSign}
                          {m.data.percentageDiff}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-[11px]">Baseline 0</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

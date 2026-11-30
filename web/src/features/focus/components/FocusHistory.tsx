"use client";

import React from "react";
import { IFocusSession } from "../types/focus.types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { History, Sparkles, Coffee, Sunset, Target } from "lucide-react";
import { formatTime } from "@/lib/utils";

interface FocusHistoryProps {
  sessions: IFocusSession[];
  isLoading?: boolean;
}

export function FocusHistory({ sessions, isLoading = false }: FocusHistoryProps) {
  if (isLoading) {
    return (
      <Card className="border-border/60 bg-card/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Recent Focus History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-secondary/40 rounded-xl animate-pulse" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (sessions.length === 0) {
    return (
      <Card className="border-border/60 bg-card/60">
        <CardContent className="py-8">
          <EmptyState
            icon={History}
            title="No focus sessions recorded"
            description="Start a focus timer to record deep work blocks and build your focus streak."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm font-semibold">Recent Focus History</CardTitle>
        </div>
        <span className="text-xs text-muted-foreground font-medium">
          {sessions.length} sessions
        </span>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border/40">
          {sessions.slice(0, 10).map((session) => {
            const dateStr = new Date(session.startedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
            const actualMinutes = Math.round(session.actualDurationSeconds / 60);
            const plannedMinutes = Math.round(session.plannedDurationSeconds / 60);

            const isFocus = session.mode === "focus";
            const isCompleted = session.status === "completed";
            const isInterrupted = session.status === "interrupted";
            const isSkipped = session.status === "skipped";

            return (
              <div
                key={session._id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors hover:bg-muted/10 px-2 rounded-lg"
              >
                {/* Left: Mode & Details */}
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-xl border mt-0.5 ${
                      isFocus
                        ? "bg-primary/10 border-primary/20 text-primary"
                        : session.mode === "short_break"
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                        : "bg-purple-500/10 border-purple-500/20 text-purple-500"
                    }`}
                  >
                    {isFocus ? (
                      <Sparkles className="h-3.5 w-3.5" />
                    ) : session.mode === "short_break" ? (
                      <Coffee className="h-3.5 w-3.5" />
                    ) : (
                      <Sunset className="h-3.5 w-3.5" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-foreground capitalize">
                        {session.mode.replace("_", " ")}
                      </span>
                      <Badge
                        variant={
                          isCompleted ? "default" : isInterrupted ? "destructive" : "secondary"
                        }
                        className="text-[10px] px-1.5 py-0 capitalize"
                      >
                        {session.status}
                      </Badge>
                      {session.taskTitle && (
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground max-w-[200px] truncate">
                          <Target className="h-3 w-3 text-primary shrink-0" />
                          <span className="truncate">{session.taskTitle}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                      <span>{dateStr}</span>
                      <span>•</span>
                      <span>Cycle {session.cycleNumber}</span>
                      {session.notes && (
                        <>
                          <span>•</span>
                          <span className="italic truncate max-w-[220px]">
                            &quot;{session.notes}&quot;
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Duration stats */}
                <div className="text-right sm:self-center shrink-0">
                  <div className="text-xs font-bold text-foreground">
                    {actualMinutes}m / {plannedMinutes}m
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {isCompleted
                      ? "100% completed"
                      : isInterrupted
                      ? "Finished early / interrupted"
                      : isSkipped
                      ? "Skipped break"
                      : `${Math.round((session.actualDurationSeconds / session.plannedDurationSeconds) * 100)}% elapsed`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

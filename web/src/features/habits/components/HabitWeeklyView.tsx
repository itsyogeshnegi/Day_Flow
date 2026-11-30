"use client";

import React from "react";
import { IHabitWithStatus } from "@/types";
import { CheckCircle2, Circle, Flame, SkipForward, RotateCcw } from "lucide-react";
import {
  getLocalDateKey,
  addDaysToDateKey,
  isHabitScheduledOnDate,
  compareDateKeys,
  getDayOfWeekFromDateKey,
} from "@/server/utils/date.utils";
import { useHabitLogs } from "../hooks/useHabits";

interface HabitWeeklyViewProps {
  habits: IHabitWithStatus[];
  onComplete: (habitId: string, dateKey: string) => void;
  onUndo: (habitId: string, dateKey: string) => void;
  onSelectHabit: (habit: IHabitWithStatus) => void;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function HabitWeeklyView({
  habits,
  onComplete,
  onUndo,
  onSelectHabit,
}: HabitWeeklyViewProps) {
  const todayKey = getLocalDateKey(new Date());

  // Compute 7 days of the current week starting from Sunday
  const currentDayOfWeek = getDayOfWeekFromDateKey(todayKey);
  const weekDays: Array<{ dateKey: string; dayName: string; dayNum: number; isToday: boolean }> = [];

  for (let i = 0; i < 7; i++) {
    const offset = i - currentDayOfWeek;
    const dateKey = addDaysToDateKey(todayKey, offset);
    const dayOfWeek = getDayOfWeekFromDateKey(dateKey);
    const dayNum = Number(dateKey.split("-")[2]);

    weekDays.push({
      dateKey,
      dayName: DAY_NAMES[dayOfWeek],
      dayNum,
      isToday: dateKey === todayKey,
    });
  }

  return (
    <div className="bg-card rounded-xl border border-border shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[11px] font-bold text-muted-foreground uppercase">
              <th className="py-3 px-4 min-w-[200px]">Habit Routine</th>
              <th className="py-3 px-2 text-center w-16">Streak</th>
              {weekDays.map((d) => (
                <th
                  key={d.dateKey}
                  className={`py-2 px-1 text-center min-w-[48px] ${
                    d.isToday ? "bg-primary/5 text-primary font-bold" : ""
                  }`}
                >
                  <p className="text-[10px] tracking-wider">{d.dayName}</p>
                  <span
                    className={`inline-flex items-center justify-center text-xs h-6 w-6 rounded-full mt-0.5 ${
                      d.isToday ? "bg-primary text-primary-foreground font-bold" : "text-foreground"
                    }`}
                  >
                    {d.dayNum}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {habits.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-muted-foreground italic">
                  No active habits established yet.
                </td>
              </tr>
            ) : (
              habits.map((habit) => (
                <HabitWeeklyRow
                  key={habit._id}
                  habit={habit}
                  weekDays={weekDays}
                  todayKey={todayKey}
                  onComplete={onComplete}
                  onUndo={onUndo}
                  onSelectHabit={onSelectHabit}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HabitWeeklyRow({
  habit,
  weekDays,
  todayKey,
  onComplete,
  onUndo,
  onSelectHabit,
}: {
  habit: IHabitWithStatus;
  weekDays: Array<{ dateKey: string; dayName: string; dayNum: number; isToday: boolean }>;
  todayKey: string;
  onComplete: (habitId: string, dateKey: string) => void;
  onUndo: (habitId: string, dateKey: string) => void;
  onSelectHabit: (habit: IHabitWithStatus) => void;
}) {
  const fromKey = weekDays[0].dateKey;
  const toKey = weekDays[6].dateKey;

  const { data: logs = [] } = useHabitLogs(habit._id, { from: fromKey, to: toKey });
  const logsMap = new Map(logs.map((l) => [l.dateKey, l.status]));

  return (
    <tr
      onClick={() => onSelectHabit(habit)}
      className="hover:bg-muted/30 transition-colors cursor-pointer group"
    >
      <td className="py-3 px-4 font-semibold text-foreground">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: habit.color || "#3b82f6" }}
          />
          <span className="truncate group-hover:text-primary transition-colors">
            {habit.name}
          </span>
        </div>
      </td>

      <td className="py-3 px-2 text-center">
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-500 font-bold text-[11px]">
          <Flame className="h-3 w-3 fill-current" />
          {habit.currentStreak || 0}
        </span>
      </td>

      {weekDays.map((d) => {
        const isScheduled = isHabitScheduledOnDate(habit, d.dateKey);
        const status = logsMap.get(d.dateKey);
        const isFuture = compareDateKeys(d.dateKey, todayKey) > 0;
        const isCompleted = status === "completed";
        const isSkipped = status === "skipped";

        return (
          <td
            key={d.dateKey}
            onClick={(e) => e.stopPropagation()}
            className={`py-2 px-1 text-center ${d.isToday ? "bg-primary/5" : ""}`}
          >
            {!isScheduled ? (
              <span className="text-muted-foreground/30 font-bold">•</span>
            ) : isCompleted ? (
              <button
                type="button"
                onClick={() => onUndo(habit._id, d.dateKey)}
                className="h-7 w-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center mx-auto hover:bg-emerald-600 transition-colors shadow-2xs"
                title="Completed. Click to undo."
              >
                <CheckCircle2 className="h-4 w-4" />
              </button>
            ) : isSkipped ? (
              <button
                type="button"
                onClick={() => onUndo(habit._id, d.dateKey)}
                className="h-7 w-7 rounded-lg bg-amber-500 text-white flex items-center justify-center mx-auto hover:bg-amber-600 transition-colors shadow-2xs"
                title="Skipped. Click to undo."
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            ) : isFuture ? (
              <span className="h-7 w-7 rounded-lg border border-border/60 flex items-center justify-center mx-auto text-muted-foreground/40 text-[10px]">
                –
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onComplete(habit._id, d.dateKey)}
                className="h-7 w-7 rounded-lg border border-border hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-muted-foreground hover:text-emerald-600 flex items-center justify-center mx-auto transition-colors"
                title="Pending. Click to complete."
              >
                <Circle className="h-3.5 w-3.5" />
              </button>
            )}
          </td>
        );
      })}
    </tr>
  );
}

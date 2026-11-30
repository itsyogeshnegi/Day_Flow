"use client";

import React from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ICalendarEntry } from "@/types";
import { formatDate, formatTime } from "@/lib/utils";
import {
  Calendar,
  Clock,
  MapPin,
  Tag,
  Bell,
  Trash2,
  Edit2,
  CheckCircle2,
  Layers,
} from "lucide-react";

interface EventDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: ICalendarEntry | null;
  onEdit: (entry: ICalendarEntry) => void;
  onDelete: (entry: ICalendarEntry) => void;
  onOpenTask?: (taskId: string) => void;
}

export function EventDetailDialog({
  open,
  onOpenChange,
  entry,
  onEdit,
  onDelete,
  onOpenTask,
}: EventDetailDialogProps) {
  if (!entry) return null;

  const isTask = entry.type === "task";

  // Format date range display
  const dateDisplay = (() => {
    if (entry.allDay) {
      if (entry.startDateKey && entry.endDateKey && entry.startDateKey !== entry.endDateKey) {
        return `${formatDate(entry.startDateKey)} – ${formatDate(entry.endDateKey)} (All Day)`;
      }
      return `${formatDate(entry.startAt || entry.startDateKey)} (All Day)`;
    }

    const startFormatted = entry.startAt ? `${formatDate(entry.startAt)} • ${formatTime(entry.startAt)}` : "";
    const endFormatted = entry.endAt ? formatTime(entry.endAt) : "";
    return `${startFormatted} – ${endFormatted}`;
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-lg w-full">
      <div className="space-y-4 overflow-x-hidden">
        {/* Header with Color Accent Stripe */}
        <div className="flex items-start gap-3">
          <div
            className="w-3.5 h-10 rounded-full shrink-0 mt-0.5"
            style={{ backgroundColor: entry.color || "#3b82f6" }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize"
                style={{
                  backgroundColor: `${entry.color || "#3b82f6"}20`,
                  color: entry.color || "#3b82f6",
                }}
              >
                {isTask ? "Task" : entry.category || "Event"}
              </span>

              {isTask && entry.status && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                  {entry.status}
                </span>
              )}

              {isTask && entry.priority && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground uppercase">
                  {entry.priority} priority
                </span>
              )}
            </div>

            <DialogTitle className="text-lg font-bold text-foreground">
              {entry.title}
            </DialogTitle>
          </div>
        </div>

        {/* Schedule Time */}
        <div className="flex items-center gap-2.5 text-xs text-foreground/90 bg-muted/30 p-2.5 rounded-lg border border-border/60">
          <Clock className="h-4 w-4 text-primary shrink-0" />
          <span className="font-medium">{dateDisplay}</span>
        </div>

        {/* Location if present */}
        {entry.location && (
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="truncate">{entry.location}</span>
          </div>
        )}

        {/* Reminders summary if event */}
        {!isTask && entry.reminderOffsetsMinutes && entry.reminderOffsetsMinutes.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Bell className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex items-center gap-1.5 flex-wrap">
              {entry.reminderOffsetsMinutes.map((offset: number) => (
                <span
                  key={offset}
                  className="px-2 py-0.5 rounded bg-muted text-[10px] font-medium"
                >
                  {offset === 0 ? "At start" : `${offset}m before`}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Description / Notes */}
        {entry.description ? (
          <div className="p-3 bg-muted/20 rounded-lg border border-border/50 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
            {entry.description}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground/60 italic">
            No description provided.
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-border mt-4">
          <div>
            {!isTask && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onDelete(entry);
                  onOpenChange(false);
                }}
                className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2.5 gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8"
            >
              Close
            </Button>

            {!isTask ? (
              <Button
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(entry);
                }}
                className="h-8 gap-1.5"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span>Edit Event</span>
              </Button>
            ) : (
              onOpenTask && (
                <Button
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenTask(entry.taskId || entry._id);
                  }}
                  className="h-8 gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>View in Tasks</span>
                </Button>
              )
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

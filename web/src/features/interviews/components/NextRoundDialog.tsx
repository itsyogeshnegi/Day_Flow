"use client";

import React, { useState, useEffect } from "react";
import { ArrowRight, Calendar } from "lucide-react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IInterview } from "@/types";

interface NextRoundDialogProps {
  interview: IInterview | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdvance: (
    id: string,
    nextRound: { roundName: string; dateKey: string; time?: string; notes?: string }
  ) => Promise<void>;
}

const NEXT_ROUND_SUGGESTIONS = [
  "Technical Round 2",
  "System Design",
  "Managerial Round",
  "HR / Culture Fit",
  "Final Round",
];

export function NextRoundDialog({
  interview,
  open,
  onOpenChange,
  onAdvance,
}: NextRoundDialogProps) {
  const [roundName, setRoundName] = useState("");
  const [dateKey, setDateKey] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !interview) return;
    setError(null);
    const nextNum = (interview.roundNumber || 1) + 1;
    setRoundName(`Round ${nextNum}`);
    setDateKey(new Date().toISOString().split("T")[0]);
    setTime(interview.interviewTime || "11:00");
    setNotes("");
  }, [open, interview]);

  if (!interview) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!roundName.trim()) {
      setError("Round name is required.");
      return;
    }
    if (!dateKey) {
      setError("Interview date is required.");
      return;
    }

    setSaving(true);
    try {
      await onAdvance(interview._id, {
        roundName: roundName.trim(),
        dateKey,
        time: time.trim(),
        notes: notes.trim(),
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to schedule next round.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <ArrowRight className="h-4 w-4 text-primary" />
          Schedule Next Round
        </DialogTitle>
        <DialogDescription>
          {interview.companyName} — {interview.position}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-foreground">
            Next Round Name <span className="text-destructive">*</span>
          </label>
          <Input
            value={roundName}
            onChange={(e) => setRoundName(e.target.value)}
            placeholder="e.g. Technical Round 2"
            required
          />
          <div className="flex flex-wrap gap-1 pt-0.5">
            {NEXT_ROUND_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRoundName(s)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors ${
                  roundName === s
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Round Date <span className="text-destructive">*</span>
            </label>
            <Input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="text-xs px-2.5"
              required
            />
          </div>
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Time (Opt.)
            </label>
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="text-xs px-2.5"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-foreground">
            Notes (Opt.)
          </label>
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Interviewer or focus topics..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Next Round"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

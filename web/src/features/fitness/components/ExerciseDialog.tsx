"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExerciseActivityType, IExerciseEntry } from "@/types";
import { FitnessApiClient } from "../services/fitness.api";
import { Footprints } from "lucide-react";

interface ExerciseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dateKey: string;
  onSaved: (entry: IExerciseEntry) => Promise<void> | void;
}

const ACTIVITIES: Array<{ value: ExerciseActivityType; label: string; kcalPerMin: number }> = [
  { value: "running", label: "Running", kcalPerMin: 10 },
  { value: "walking", label: "Walking", kcalPerMin: 4.5 },
  { value: "cycling", label: "Cycling", kcalPerMin: 8 },
  { value: "gym", label: "Gym / Strength", kcalPerMin: 6.5 },
  { value: "hiit", label: "HIIT / Cardio", kcalPerMin: 11 },
  { value: "yoga", label: "Yoga / Mobility", kcalPerMin: 3.5 },
  { value: "swimming", label: "Swimming", kcalPerMin: 9 },
  { value: "other", label: "Other Exercise", kcalPerMin: 5.5 },
];

export function ExerciseDialog({
  open,
  onOpenChange,
  dateKey,
  onSaved,
}: ExerciseDialogProps) {
  const [activityType, setActivityType] = useState<ExerciseActivityType>("running");
  const [title, setTitle] = useState("Morning Run");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [distanceKm, setDistanceKm] = useState("4.0");
  const [caloriesBurned, setCaloriesBurned] = useState("300");
  const [manualCalories, setManualCalories] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActivityType("running");
      setTitle("Morning Run");
      setDurationMinutes("30");
      setDistanceKm("4.0");
      setCaloriesBurned("300");
      setManualCalories(false);
      setNotes("");
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open || manualCalories) return;
    const mins = Number(durationMinutes);
    if (!Number.isFinite(mins) || mins <= 0) return;
    const rate = ACTIVITIES.find((a) => a.value === activityType)?.kcalPerMin || 6;
    setCaloriesBurned(String(Math.round(mins * rate)));
  }, [open, manualCalories, activityType, durationMinutes]);

  const handleActivityChange = (next: ExerciseActivityType) => {
    setActivityType(next);
    const label = ACTIVITIES.find((a) => a.value === next)?.label || "Workout";
    setTitle(label);
    if (next !== "running" && next !== "walking" && next !== "cycling") {
      setDistanceKm("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Activity title is required.");
      return;
    }
    const mins = Number(durationMinutes);
    const burned = Number(caloriesBurned);
    if (isNaN(mins) || mins < 1) {
      setError("Duration must be at least 1 minute.");
      return;
    }
    if (isNaN(burned) || burned < 0) {
      setError("Calories burned must be non-negative.");
      return;
    }

    setSaving(true);
    try {
      const created = await FitnessApiClient.createExercise({
        dateKey,
        activityType,
        title: title.trim(),
        durationMinutes: Math.round(mins),
        distanceKm: distanceKm.trim() ? Number(distanceKm) : null,
        caloriesBurned: Math.round(burned),
        notes: notes.trim(),
      });
      await onSaved(created);
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to log exercise.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-lg">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <Footprints className="h-4 w-4 text-emerald-500" />
          Log Running / Exercise
        </DialogTitle>
        <DialogDescription>
          Record your daily run, walk, gym session, or workout to track burned calories.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">Activity Type</label>
            <select
              value={activityType}
              onChange={(e) => handleActivityChange(e.target.value as ExerciseActivityType)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {ACTIVITIES.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Title <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. Evening 5K Run"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Duration (min) <span className="text-destructive">*</span>
            </label>
            <Input
              type="number"
              min="1"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Distance (km)
            </label>
            <Input
              type="number"
              step="0.1"
              min="0"
              placeholder="e.g. 5.0"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Burned (kcal) <span className="text-destructive">*</span>
            </label>
            <Input
              type="number"
              min="0"
              value={caloriesBurned}
              onChange={(e) => {
                setManualCalories(true);
                setCaloriesBurned(e.target.value);
              }}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-foreground">Notes (Opt.)</label>
          <Input
            placeholder="Avg pace, route, sets/reps, energy level..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <DialogFooter className="pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Exercise"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

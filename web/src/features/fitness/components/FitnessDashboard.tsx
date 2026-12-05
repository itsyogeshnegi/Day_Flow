"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  Camera,
  Footprints,
  Flame,
  Utensils,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trash2,
  Activity,
  Target,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { IExerciseEntry, IFitnessDashboard, IFoodEntry } from "@/types";
import { FitnessApiClient } from "../services/fitness.api";
import { useVersionedData } from "@/hooks/useVersionedData";
import { stableClientKey } from "@/lib/swr-cache";

const FoodScannerDialog = dynamic(
  () => import("./FoodScannerDialog").then((m) => m.FoodScannerDialog),
  { ssr: false }
);
const ExerciseDialog = dynamic(
  () => import("./ExerciseDialog").then((m) => m.ExerciseDialog),
  { ssr: false }
);

function getLocalTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().split("T")[0];
}

function formatDateHeading(dateKey: string): string {
  if (dateKey === getLocalTodayKey()) return "Today";
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function FitnessDashboard() {
  const { toast } = useToast();

  const [dateKey, setDateKey] = useState(getLocalTodayKey);

  // Goal inputs
  const [calorieGoalInput, setCalorieGoalInput] = useState("2000");
  const [burnGoalInput, setBurnGoalInput] = useState("400");
  const [savingGoal, setSavingGoal] = useState(false);

  // Dialogs
  const [foodOpen, setFoodOpen] = useState(false);
  const [exerciseOpen, setExerciseOpen] = useState(false);
  const [deleteFoodTarget, setDeleteFoodTarget] = useState<IFoodEntry | null>(null);
  const [deleteExerciseTarget, setDeleteExerciseTarget] = useState<IExerciseEntry | null>(null);

  const {
    data: dashboardData,
    isLoading: loading,
    refresh: loadDashboard,
  } = useVersionedData<IFitnessDashboard>({
    domain: "fitness",
    cacheKey: stableClientKey("fitness:dashboard", { dateKey }),
    fetcher: () => FitnessApiClient.getDashboard(dateKey),
    onData: (data) => {
      setCalorieGoalInput(String(data.goal.dailyCalorieGoal));
      setBurnGoalInput(String(data.goal.dailyBurnGoal));
    },
    onError: (err) => {
      toast({
        title: "Failed to load food & fitness log",
        description: err.message,
        type: "error",
      });
    },
  });

  const dashboard = dashboardData ?? null;

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGoal(true);
    try {
      await FitnessApiClient.saveGoal({
        dailyCalorieGoal: Number(calorieGoalInput || 2000),
        dailyBurnGoal: Number(burnGoalInput || 400),
      });
      toast({ title: "Daily calorie goals updated", type: "success" });
      await loadDashboard();
    } catch (err: any) {
      toast({ title: "Save failed", description: err.message, type: "error" });
    } finally {
      setSavingGoal(false);
    }
  };

  const handleDeleteFood = async () => {
    if (!deleteFoodTarget) return;
    try {
      await FitnessApiClient.removeFood(deleteFoodTarget._id);
      toast({ title: "Food entry removed", type: "info" });
      setDeleteFoodTarget(null);
      await loadDashboard();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  const handleDeleteExercise = async () => {
    if (!deleteExerciseTarget) return;
    try {
      await FitnessApiClient.removeExercise(deleteExerciseTarget._id);
      toast({ title: "Exercise entry removed", type: "info" });
      setDeleteExerciseTarget(null);
      await loadDashboard();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  const summary = dashboard?.summary;
  const goal = dashboard?.goal || { dailyCalorieGoal: 2000, dailyBurnGoal: 400 };
  const foods = dashboard?.foods || [];
  const exercises = dashboard?.exercises || [];

  const intakePct = Math.min(
    100,
    Math.round(((summary?.caloriesConsumed || 0) / Math.max(1, goal.dailyCalorieGoal)) * 100)
  );
  const burnPct = Math.min(
    100,
    Math.round(((summary?.caloriesBurned || 0) / Math.max(1, goal.dailyBurnGoal)) * 100)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Food & Fitness Tracker"
        description="Snap or upload food photos to auto-scan calories with Google Gemini and log your daily runs & workouts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setExerciseOpen(true)}
            >
              <Footprints className="h-4 w-4 text-emerald-500" />
              <span>Log Run / Exercise</span>
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => setFoodOpen(true)}
            >
              <Camera className="h-4 w-4" />
              <span>Scan Food Photo</span>
            </Button>
          </div>
        }
      />

      {/* Date Switcher + Daily Calorie Goals */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 w-9 p-0"
            onClick={() => setDateKey((d) => shiftDateKey(d, -1))}
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="px-4 h-9 rounded-lg border border-border bg-card flex items-center justify-center text-xs sm:text-sm font-bold text-foreground min-w-[140px]">
            {formatDateHeading(dateKey)}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 w-9 p-0"
            onClick={() => setDateKey((d) => shiftDateKey(d, 1))}
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <form
          onSubmit={handleSaveGoal}
          className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-border/80 bg-card/60"
        >
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground whitespace-nowrap">
              Calorie Goal:
            </span>
            <Input
              type="number"
              min="500"
              max="10000"
              value={calorieGoalInput}
              onChange={(e) => setCalorieGoalInput(e.target.value)}
              className="h-8 w-24 text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground whitespace-nowrap">
              Burn Goal:
            </span>
            <Input
              type="number"
              min="50"
              max="5000"
              value={burnGoalInput}
              onChange={(e) => setBurnGoalInput(e.target.value)}
              className="h-8 w-24 text-xs"
            />
          </div>
          <Button type="submit" size="sm" variant="outline" className="h-8 text-xs" disabled={savingGoal}>
            {savingGoal ? "Saving..." : "Set Goals"}
          </Button>
        </form>
      </div>

      {/* Daily Calorie & Movement Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Card className="p-3 sm:p-4 space-y-2 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Food Intake
            </p>
            <Utensils className="h-4 w-4 text-amber-500 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {summary?.caloriesConsumed || 0}{" "}
            <span className="text-xs font-normal text-muted-foreground">kcal</span>
          </p>
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${intakePct}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground truncate">
              {intakePct}% of {goal.dailyCalorieGoal} kcal goal
            </p>
          </div>
        </Card>

        <Card className="p-3 sm:p-4 space-y-2 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Burned
            </p>
            <Flame className="h-4 w-4 text-emerald-500 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-500 tracking-tight truncate">
            {summary?.caloriesBurned || 0}{" "}
            <span className="text-xs font-normal text-muted-foreground">kcal</span>
          </p>
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${burnPct}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground truncate">
              {burnPct}% of {goal.dailyBurnGoal} kcal burn target
            </p>
          </div>
        </Card>

        <Card className="p-3 sm:p-4 space-y-2 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Net / Remaining
            </p>
            <Target className="h-4 w-4 text-primary shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
            {summary?.netCalories || 0}{" "}
            <span className="text-xs font-normal text-muted-foreground">net</span>
          </p>
          <p
            className={`text-[10px] sm:text-[11px] font-semibold truncate ${
              (summary?.remainingCalories || 0) >= 0 ? "text-primary" : "text-destructive"
            }`}
          >
            {(summary?.remainingCalories || 0) >= 0
              ? `${summary?.remainingCalories || 0} kcal left today`
              : `${Math.abs(summary?.remainingCalories || 0)} kcal over goal`}
          </p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-2 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Macros & Run
            </p>
            <Activity className="h-4 w-4 text-cyan-500 shrink-0" />
          </div>
          <p className="text-sm sm:text-base font-bold text-foreground truncate">
            P {summary?.proteinGrams || 0}g • C {summary?.carbsGrams || 0}g • F{" "}
            {summary?.fatGrams || 0}g
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {summary?.totalDistanceKm || 0} km • {summary?.totalExerciseMinutes || 0} min active
          </p>
        </Card>
      </div>

      {/* Main Content: Food Log + Running / Exercise Log */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="h-64 animate-pulse bg-muted/40" />
          <Card className="h-64 animate-pulse bg-muted/40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Food & Meals Panel */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-bold text-foreground">
                  Meals & Food Calories ({foods.length})
                </h2>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs gap-1 text-primary"
                onClick={() => setFoodOpen(true)}
              >
                <Camera className="h-3.5 w-3.5" />
                Scan / Add
              </Button>
            </div>

            {foods.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-border text-center space-y-2.5">
                <p className="text-xs text-muted-foreground">
                  No meals logged for {formatDateHeading(dateKey)} yet. Snap a photo of your meal and let Google Gemini count the calories!
                </p>
                <Button size="sm" onClick={() => setFoodOpen(true)} className="gap-1.5">
                  <Camera className="h-4 w-4" />
                  Scan Food Photo
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {foods.map((food) => (
                  <div
                    key={food._id}
                    className="p-3 rounded-xl border border-border/70 bg-muted/20 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-foreground">
                          {food.foodName}
                        </span>
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {food.mealType}
                        </Badge>
                        {food.aiDetected && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-primary/35 text-primary gap-0.5"
                          >
                            <Sparkles className="h-2.5 w-2.5" />
                            Gemini AI
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {food.portionSize} • P {food.proteinGrams}g · C {food.carbsGrams}g · F{" "}
                        {food.fatGrams}g
                      </p>
                      {(food.confidenceNote || food.notes) && (
                        <p className="text-[10px] text-muted-foreground line-clamp-2">
                          {food.notes || food.confidenceNote}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-extrabold text-amber-500">
                        {food.calories} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeleteFoodTarget(food)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete food entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Running & Exercise Panel */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Footprints className="h-4 w-4 text-emerald-500" />
                <h2 className="text-sm font-bold text-foreground">
                  Running & Exercise ({exercises.length})
                </h2>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs gap-1 text-emerald-500"
                onClick={() => setExerciseOpen(true)}
              >
                <Footprints className="h-3.5 w-3.5" />
                Log Exercise
              </Button>
            </div>

            {exercises.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-border text-center space-y-2.5">
                <p className="text-xs text-muted-foreground">
                  No runs or workouts logged for {formatDateHeading(dateKey)}. Track running distance, time, and calories burned.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setExerciseOpen(true)}
                  className="gap-1.5"
                >
                  <Footprints className="h-4 w-4 text-emerald-500" />
                  Log Run / Exercise
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {exercises.map((ex) => (
                  <div
                    key={ex._id}
                    className="p-3 rounded-xl border border-border/70 bg-muted/20 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-foreground">{ex.title}</span>
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {ex.activityType}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {ex.durationMinutes} min
                        {ex.distanceKm != null ? ` • ${ex.distanceKm} km` : ""}
                      </p>
                      {ex.notes && (
                        <p className="text-[10px] text-muted-foreground line-clamp-2">
                          {ex.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-extrabold text-emerald-500">
                        -{ex.caloriesBurned} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeleteExerciseTarget(ex)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete exercise entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <FoodScannerDialog
        open={foodOpen}
        onOpenChange={setFoodOpen}
        dateKey={dateKey}
        onSaved={async (entry: IFoodEntry) => {
          toast({
            title: `Logged ${entry.foodName}`,
            description: `${entry.calories} kcal added to ${formatDateHeading(dateKey)}.`,
            type: "success",
          });
          await loadDashboard();
        }}
      />

      <ExerciseDialog
        open={exerciseOpen}
        onOpenChange={setExerciseOpen}
        dateKey={dateKey}
        onSaved={async (entry: IExerciseEntry) => {
          toast({
            title: `Logged ${entry.title}`,
            description: `${entry.caloriesBurned} kcal burned recorded.`,
            type: "success",
          });
          await loadDashboard();
        }}
      />

      <ConfirmDialog
        open={!!deleteFoodTarget}
        onOpenChange={(open) => !open && setDeleteFoodTarget(null)}
        title="Delete Food Entry"
        description={`Remove "${deleteFoodTarget?.foodName}" (${deleteFoodTarget?.calories} kcal)?`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDeleteFood}
      />

      <ConfirmDialog
        open={!!deleteExerciseTarget}
        onOpenChange={(open) => !open && setDeleteExerciseTarget(null)}
        title="Delete Exercise Entry"
        description={`Remove "${deleteExerciseTarget?.title}" (${deleteExerciseTarget?.caloriesBurned} kcal)?`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDeleteExercise}
      />
    </div>
  );
}

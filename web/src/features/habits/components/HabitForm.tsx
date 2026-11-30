"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { habitFormSchema, HabitFormData } from "../schemas/habit.schema";
import { IHabit } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Flame,
  BookOpen,
  Dumbbell,
  Code,
  Brain,
  Heart,
  Briefcase,
  Sparkles,
  Target,
  Zap,
  Check,
  Bell,
  Calendar,
} from "lucide-react";

const ICON_OPTIONS = [
  { name: "Flame", icon: Flame },
  { name: "BookOpen", icon: BookOpen },
  { name: "Dumbbell", icon: Dumbbell },
  { name: "Code", icon: Code },
  { name: "Brain", icon: Brain },
  { name: "Heart", icon: Heart },
  { name: "Briefcase", icon: Briefcase },
  { name: "Sparkles", icon: Sparkles },
  { name: "Target", icon: Target },
  { name: "Zap", icon: Zap },
];

const COLOR_OPTIONS = [
  { name: "Blue", value: "#3b82f6" },
  { name: "Emerald", value: "#10b981" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Rose", value: "#f43f5e" },
  { name: "Cyan", value: "#06b6d4" },
];

const DAYS_OF_WEEK = [
  { day: 0, label: "Sun" },
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
];

interface HabitFormProps {
  initialData?: IHabit | null;
  onSubmit: (data: HabitFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function HabitForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}: HabitFormProps) {
  const today = new Date().toISOString().split("T")[0];

  const initialScheduleType =
    typeof initialData?.schedule === "object" && initialData.schedule !== null
      ? initialData.schedule.type
      : initialData?.schedule === "daily"
      ? "daily"
      : "selected_days";

  const initialDays =
    typeof initialData?.schedule === "object" && initialData.schedule !== null
      ? initialData.schedule.daysOfWeek
      : initialData?.daysOfWeek?.length
      ? initialData.daysOfWeek
      : [0, 1, 2, 3, 4, 5, 6];

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<HabitFormData>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: {
      name: initialData?.name || "",
      description: initialData?.description || "",
      category: initialData?.category || "Personal",
      icon: initialData?.icon || "Flame",
      color: initialData?.color || "#3b82f6",
      scheduleType: initialScheduleType as "daily" | "selected_days",
      daysOfWeek: initialDays,
      startDate: initialData?.startDateKey || today,
      endDate: initialData?.endDateKey || "",
      reminderEnabled: initialData?.reminderEnabled ?? false,
      reminderTime: initialData?.reminderTimeLocal || "09:00",
    },
  });

  const selectedIcon = watch("icon");
  const selectedColor = watch("color");
  const scheduleType = watch("scheduleType");
  const selectedDays = watch("daysOfWeek") || [];
  const reminderEnabled = watch("reminderEnabled");

  const toggleDay = (day: number) => {
    if (selectedDays.includes(day)) {
      if (selectedDays.length > 1) {
        setValue(
          "daysOfWeek",
          selectedDays.filter((d) => d !== day)
        );
      }
    } else {
      setValue("daysOfWeek", [...selectedDays, day].sort());
    }
  };

  const handleSelectScheduleType = (type: "daily" | "selected_days") => {
    setValue("scheduleType", type);
    if (type === "daily") {
      setValue("daysOfWeek", [0, 1, 2, 3, 4, 5, 6]);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
      {/* Habit Name */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-foreground">
          Habit Name <span className="text-destructive">*</span>
        </label>
        <Input
          {...register("name")}
          placeholder="e.g. Morning 5km Run, Deep Work Session, LeetCode Problem"
          autoFocus
        />
        {errors.name && (
          <p className="text-[11px] text-destructive">{errors.name.message}</p>
        )}
      </div>

      {/* Description */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-foreground">
          Description
        </label>
        <Textarea
          {...register("description")}
          rows={2}
          placeholder="Why does this habit matter? Key instructions or goals..."
        />
      </div>

      {/* Category & Icon Picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">
            Category
          </label>
          <Select {...register("category")}>
            <option value="Health">Health</option>
            <option value="Fitness">Fitness</option>
            <option value="Learning">Learning</option>
            <option value="Career">Career</option>
            <option value="Personal">Personal</option>
            <option value="Finance">Finance</option>
            <option value="Other">Other</option>
          </Select>
        </div>

        {/* Color Accent Picker */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">
            Color Accent
          </label>
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            {COLOR_OPTIONS.map((c) => {
              const isSelected = selectedColor.toLowerCase() === c.value.toLowerCase();
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setValue("color", c.value)}
                  className={`h-6 w-6 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                    isSelected ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                >
                  {isSelected && <Check className="h-3 w-3 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Icon Selector */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">
          Icon
        </label>
        <div className="flex items-center gap-2 flex-wrap">
          {ICON_OPTIONS.map((item) => {
            const IconComp = item.icon;
            const isSelected = selectedIcon === item.name;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => setValue("icon", item.name)}
                className={`p-2 rounded-lg border transition-all ${
                  isSelected
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/60 hover:bg-muted text-muted-foreground"
                }`}
                title={item.name}
              >
                <IconComp className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Schedule Configuration */}
      <div className="space-y-2 p-3 bg-muted/20 rounded-xl border border-border/60">
        <label className="text-xs font-semibold text-foreground block">
          Schedule Frequency
        </label>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={scheduleType === "daily" ? "secondary" : "outline"}
            size="sm"
            onClick={() => handleSelectScheduleType("daily")}
            className="h-8 text-xs font-semibold"
          >
            Every Day
          </Button>

          <Button
            type="button"
            variant={scheduleType === "selected_days" ? "secondary" : "outline"}
            size="sm"
            onClick={() => handleSelectScheduleType("selected_days")}
            className="h-8 text-xs font-semibold"
          >
            Selected Days
          </Button>
        </div>

        {scheduleType === "selected_days" && (
          <div className="pt-2">
            <p className="text-[11px] text-muted-foreground mb-1.5">
              Choose active days (unscheduled days won&apos;t break streaks):
            </p>
            <div className="flex items-center gap-1.5 flex-wrap">
              {DAYS_OF_WEEK.map((d) => {
                const isActive = selectedDays.includes(d.day);
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => toggleDay(d.day)}
                    className={`h-8 w-10 text-xs rounded-lg font-bold transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
            {errors.daysOfWeek && (
              <p className="text-[11px] text-destructive mt-1">
                {errors.daysOfWeek.message}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Start Date & End Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">
            Start Date <span className="text-destructive">*</span>
          </label>
          <Input type="date" {...register("startDate")} />
          {errors.startDate && (
            <p className="text-[11px] text-destructive">{errors.startDate.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">
            End Date (Optional)
          </label>
          <Input type="date" {...register("endDate")} />
          {errors.endDate && (
            <p className="text-[11px] text-destructive">{errors.endDate.message}</p>
          )}
        </div>
      </div>

      {/* Reminder Settings */}
      <div className="space-y-2 pt-1 border-t border-border/40">
        <div className="flex items-center justify-between">
          <label
            htmlFor="reminderToggle"
            className="text-xs font-semibold text-foreground flex items-center gap-2 cursor-pointer select-none"
          >
            <input
              type="checkbox"
              id="reminderToggle"
              {...register("reminderEnabled")}
              className="rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer"
            />
            <span>Daily Reminder Alert</span>
          </label>

          {reminderEnabled && (
            <Input
              type="time"
              {...register("reminderTime")}
              className="w-28 h-8 text-xs shrink-0"
            />
          )}
        </div>
        <p className="text-[10px] text-muted-foreground">
          Delivers in-app alerts and browser notifications when DayFlow is active.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={isLoading}>
          {isLoading
            ? "Saving..."
            : initialData
            ? "Save Changes"
            : "Create Habit"}
        </Button>
      </div>
    </form>
  );
}

"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { eventFormSchema, EventFormData } from "../schemas/event.schema";
import { IEvent } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Bell, MapPin, Tag, Palette, Check } from "lucide-react";

const COLOR_PALETTE = [
  { name: "Blue", value: "#3b82f6" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Emerald", value: "#10b981" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Rose", value: "#f43f5e" },
  { name: "Slate", value: "#64748b" },
];

const REMINDER_OPTIONS = [
  { label: "At event start", minutes: 0 },
  { label: "5m before", minutes: 5 },
  { label: "10m before", minutes: 10 },
  { label: "15m before", minutes: 15 },
  { label: "30m before", minutes: 30 },
  { label: "1h before", minutes: 60 },
  { label: "1d before", minutes: 1440 },
];

interface EventFormProps {
  initialData?: IEvent | null;
  defaultDate?: string;
  defaultTime?: string;
  onSubmit: (data: EventFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function EventForm({
  initialData,
  defaultDate,
  defaultTime,
  onSubmit,
  onCancel,
  isLoading = false,
}: EventFormProps) {
  const today = new Date().toISOString().split("T")[0];
  const initialStartDate =
    initialData?.startDateKey ||
    (initialData?.startAt ? initialData.startAt.split("T")[0] : defaultDate || today);
  const initialEndDate =
    initialData?.endDateKey ||
    (initialData?.endAt ? initialData.endAt.split("T")[0] : initialStartDate);

  const initialStartTime = initialData?.startAt && !initialData.allDay
    ? new Date(initialData.startAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : defaultTime || "09:00";

  const initialEndTime = initialData?.endAt && !initialData.allDay
    ? new Date(initialData.endAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : "10:00";

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EventFormData>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      allDay: initialData?.allDay ?? false,
      startDate: initialStartDate,
      startTime: initialStartTime,
      endDate: initialEndDate,
      endTime: initialEndTime,
      location: initialData?.location || "",
      category: initialData?.category || "work",
      color: initialData?.color || "#3b82f6",
      reminderOffsets: initialData?.reminderOffsetsMinutes?.length
        ? initialData.reminderOffsetsMinutes
        : [15],
    },
  });

  const allDay = watch("allDay");
  const selectedColor = watch("color");
  const selectedOffsets = watch("reminderOffsets") || [];

  const toggleReminderOffset = (minutes: number) => {
    if (selectedOffsets.includes(minutes)) {
      setValue(
        "reminderOffsets",
        selectedOffsets.filter((m) => m !== minutes)
      );
    } else {
      setValue("reminderOffsets", [...selectedOffsets, minutes].sort((a, b) => a - b));
    }
  };

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue("startDate", val);
    const currEnd = watch("endDate");
    if (!currEnd || currEnd < val) {
      setValue("endDate", val);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
      {/* Title */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-foreground">
          Event Title <span className="text-destructive">*</span>
        </label>
        <Input
          {...register("title")}
          placeholder="e.g. Architecture Deep Dive, Product Review"
          autoFocus
        />
        {errors.title && (
          <p className="text-[11px] text-destructive">{errors.title.message}</p>
        )}
      </div>

      {/* All Day Toggle */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="allDayCheckbox"
          {...register("allDay")}
          className="rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer"
        />
        <label
          htmlFor="allDayCheckbox"
          className="text-xs font-medium text-foreground cursor-pointer select-none"
        >
          All-day event
        </label>
      </div>

      {/* Date & Time Selectors */}
      <div className="space-y-3">
        {/* Start & End Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Start Date <span className="text-destructive">*</span>
            </label>
            <Input
              type="date"
              value={watch("startDate")}
              onChange={handleStartDateChange}
              className="w-full min-w-0"
            />
            {errors.startDate && (
              <p className="text-[11px] text-destructive">{errors.startDate.message}</p>
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              End Date <span className="text-destructive">*</span>
            </label>
            <Input
              type="date"
              {...register("endDate")}
              className="w-full min-w-0"
            />
            {errors.endDate && (
              <p className="text-[11px] text-destructive">{errors.endDate.message}</p>
            )}
          </div>
        </div>

        {/* Start & End Time (Only if not all-day) */}
        {!allDay && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-150">
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-semibold text-foreground">
                Start Time <span className="text-destructive">*</span>
              </label>
              <Input
                type="time"
                {...register("startTime")}
                className="w-full min-w-0"
              />
              {errors.startTime && (
                <p className="text-[11px] text-destructive">{errors.startTime.message}</p>
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-semibold text-foreground">
                End Time <span className="text-destructive">*</span>
              </label>
              <Input
                type="time"
                {...register("endTime")}
                className="w-full min-w-0"
              />
              {errors.endTime && (
                <p className="text-[11px] text-destructive">{errors.endTime.message}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Category & Location */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-muted-foreground" />
            Category
          </label>
          <Select {...register("category")}>
            <option value="work">Work</option>
            <option value="meeting">Meeting</option>
            <option value="interview">Interview</option>
            <option value="learning">Learning</option>
            <option value="health">Health</option>
            <option value="personal">Personal</option>
            <option value="other">Other</option>
          </Select>
        </div>

        <div className="space-y-1 min-w-0">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
            Location or Meeting Link
          </label>
          <Input
            {...register("location")}
            placeholder="e.g. Google Meet, HQ 5th Floor"
            className="w-full min-w-0"
          />
        </div>
      </div>

      {/* Color Accent Picker */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5 text-muted-foreground" />
          Color Accent
        </label>
        <div className="flex items-center gap-2 flex-wrap">
          {COLOR_PALETTE.map((c) => {
            const isSelected = selectedColor.toLowerCase() === c.value.toLowerCase();
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => setValue("color", c.value)}
                className={`h-7 w-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                  isSelected ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""
                }`}
                style={{ backgroundColor: c.value }}
                title={c.name}
              >
                {isSelected && <Check className="h-3.5 w-3.5 text-white" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reminder Offsets */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Bell className="h-3.5 w-3.5 text-muted-foreground" />
          Reminders
        </label>
        <div className="flex items-center gap-1.5 flex-wrap">
          {REMINDER_OPTIONS.map((opt) => {
            const isActive = selectedOffsets.includes(opt.minutes);
            return (
              <button
                key={opt.minutes}
                type="button"
                onClick={() => toggleReminderOffset(opt.minutes)}
                className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary font-medium"
                    : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-muted-foreground">
          Alerts will trigger in-app and via browser notification when DayFlow is active.
        </p>
      </div>

      {/* Description */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-foreground">
          Description
        </label>
        <Textarea
          {...register("description")}
          rows={3}
          placeholder="Add agenda, notes, attendees or preparatory details..."
        />
        {errors.description && (
          <p className="text-[11px] text-destructive">{errors.description.message}</p>
        )}
      </div>

      {/* Actions */}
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
            : "Create Event"}
        </Button>
      </div>
    </form>
  );
}

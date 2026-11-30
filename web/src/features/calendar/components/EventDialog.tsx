"use client";

import React from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EventForm } from "./EventForm";
import { EventFormData } from "../schemas/event.schema";
import { IEvent } from "@/types";
import { useEventMutations } from "../hooks/useEventMutations";
import { CreateEventInput, UpdateEventInput } from "@/server/validators/event.validator";

interface EventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventToEdit?: IEvent | null;
  defaultDate?: string;
  defaultTime?: string;
}

export function EventDialog({
  open,
  onOpenChange,
  eventToEdit,
  defaultDate,
  defaultTime,
}: EventDialogProps) {
  const { createEvent, updateEvent, isCreating, isUpdating } = useEventMutations();

  const handleSubmit = async (formData: EventFormData) => {
    let startAt: string;
    let endAt: string;

    if (formData.allDay) {
      startAt = new Date(`${formData.startDate}T00:00:00Z`).toISOString();
      endAt = new Date(`${formData.endDate}T23:59:59Z`).toISOString();
    } else {
      const startTime = formData.startTime || "09:00";
      const endTime = formData.endTime || "10:00";
      startAt = new Date(`${formData.startDate}T${startTime}:00`).toISOString();
      endAt = new Date(`${formData.endDate}T${endTime}:00`).toISOString();
    }

    const payload: CreateEventInput = {
      title: formData.title,
      description: formData.description || "",
      allDay: formData.allDay,
      startDateKey: formData.startDate,
      endDateKey: formData.endDate,
      startAt,
      endAt,
      location: formData.location || "",
      category: formData.category,
      color: formData.color,
      reminderOffsetsMinutes: formData.reminderOffsets,
    };

    if (eventToEdit) {
      await updateEvent({
        id: eventToEdit._id,
        input: payload as UpdateEventInput,
      });
    } else {
      await createEvent(payload);
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-4xl w-full">
      <div className="overflow-x-hidden">
        <DialogHeader className="pr-6">
          <DialogTitle>
            {eventToEdit ? "Edit Event" : "Schedule New Event"}
          </DialogTitle>
          <DialogDescription>
            {eventToEdit
              ? "Update schedule times, location, color accents and reminder alerts."
              : "Plan a meeting, milestone or personal block with automated reminders."}
          </DialogDescription>
        </DialogHeader>

        <EventForm
          initialData={eventToEdit}
          defaultDate={defaultDate}
          defaultTime={defaultTime}
          onSubmit={handleSubmit}
          onCancel={() => onOpenChange(false)}
          isLoading={isCreating || isUpdating}
        />
      </div>
    </Dialog>
  );
}

"use client";

import React from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ICalendarEntry } from "@/types";
import { useEventMutations } from "../hooks/useEventMutations";

interface EventDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: ICalendarEntry | null;
}

export function EventDeleteDialog({
  open,
  onOpenChange,
  event,
}: EventDeleteDialogProps) {
  const { deleteEvent, isDeleting } = useEventMutations();

  const handleConfirm = async () => {
    if (!event) return;
    await deleteEvent(event._id);
    onOpenChange(false);
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete Calendar Event"
      description={`Are you sure you want to delete "${event?.title}"? All associated reminders will also be cancelled. This action cannot be undone.`}
      confirmLabel={isDeleting ? "Deleting..." : "Delete Event"}
      variant="destructive"
      onConfirm={handleConfirm}
    />
  );
}

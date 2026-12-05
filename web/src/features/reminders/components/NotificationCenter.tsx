"use client";

import React, { useState, useEffect } from "react";
import { Dropdown } from "@/components/ui/dropdown";
import { Button } from "@/components/ui/button";
import { useReminders } from "../hooks/useReminders";
import { formatTime } from "@/lib/utils";
import {
  Bell,
  CheckCircle2,
  Clock,
  X,
  Volume2,
  Info,
} from "lucide-react";

export function NotificationCenter() {
  const {
    reminders,
    unreadCount,
    dismissReminder,
    requestNotificationPermission,
  } = useReminders();

  const [hasBrowserPermission, setHasBrowserPermission] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setHasBrowserPermission(Notification.permission === "granted");
    }
  }, []);

  const handleEnableBrowserNotifications = async () => {
    const granted = await requestNotificationPermission();
    setHasBrowserPermission(granted);
  };

  return (
    <Dropdown
      align="right"
      trigger={
        <button
          type="button"
          className="relative w-9 h-9 inline-flex items-center justify-center rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus:outline-none"
          title="Notifications"
          aria-label="Notification center"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-400 ring-2 ring-background" />
            </span>
          )}
        </button>
      }
    >
      <div className="w-[calc(100vw-2rem)] max-w-sm sm:w-96 p-0 divide-y divide-border/60">
        {/* Header */}
        <div className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span className="text-xs font-bold text-foreground">Notification Center</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-primary/15 text-primary">
                {unreadCount} due
              </span>
            )}
          </div>

          {hasBrowserPermission === false && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleEnableBrowserNotifications}
              className="text-[10px] h-7 px-2 gap-1"
            >
              <Volume2 className="h-3 w-3" />
              Enable Alerts
            </Button>
          )}
        </div>

        {/* Reminders List */}
        <div className="max-h-80 overflow-y-auto divide-y divide-border/40">
          {reminders.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-muted-foreground/50 mx-auto" />
              <p className="text-xs font-semibold text-foreground">All caught up</p>
              <p className="text-[11px] text-muted-foreground">
                No active or pending event reminders.
              </p>
            </div>
          ) : (
            reminders.map((r) => {
              const isDelivered = r.status === "delivered";

              return (
                <div
                  key={r._id}
                  className="p-3 hover:bg-muted/40 transition-colors flex items-start justify-between gap-2.5 text-xs"
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">
                      {r.eventTitle}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {r.offsetMinutes === 0
                          ? "At start time"
                          : r.offsetMinutes >= 1440
                          ? `${Math.round(r.offsetMinutes / 1440)}d before`
                          : `${r.offsetMinutes}m before`}
                      </span>
                      {r.eventStartAt && (
                        <span>• Starts {formatTime(r.eventStartAt)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    <button
                      type="button"
                      onClick={() => dismissReminder(r._id)}
                      className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-muted transition-colors"
                      title="Dismiss notification"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Disclaimer */}
        <div className="p-2.5 bg-muted/20 text-[10px] text-muted-foreground flex items-center gap-1.5 leading-tight">
          <Info className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
          <span>In-app reminders fire while DayFlow is open in your browser tab.</span>
        </div>
      </div>
    </Dropdown>
  );
}

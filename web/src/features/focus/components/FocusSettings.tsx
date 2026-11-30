"use client";

import React, { useState, useEffect } from "react";
import { IFocusSettings } from "../types/focus.types";
import { Button } from "@/components/ui/button";
import { Settings, X, Volume2, Bell, Check } from "lucide-react";

interface FocusSettingsProps {
  settings: IFocusSettings;
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: Partial<IFocusSettings>) => Promise<any>;
}

export function FocusSettingsModal({
  settings,
  isOpen,
  onClose,
  onSave,
}: FocusSettingsProps) {
  const [formData, setFormData] = useState<IFocusSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave({
        focusDuration: Number(formData.focusDuration),
        shortBreakDuration: Number(formData.shortBreakDuration),
        longBreakDuration: Number(formData.longBreakDuration),
        longBreakInterval: Number(formData.longBreakInterval),
        soundEnabled: Boolean(formData.soundEnabled),
        notificationEnabled: Boolean(formData.notificationEnabled),
        autoStartBreaks: Boolean(formData.autoStartBreaks),
        autoStartFocus: Boolean(formData.autoStartFocus),
      });
      onClose();
    } catch (err) {
      console.error("Failed to save focus settings:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        setFormData((prev) => ({ ...prev, notificationEnabled: true }));
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in-0">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            <h3 className="text-base font-bold text-foreground">Focus Timer Settings</h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Durations */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">
                Focus (min)
              </label>
              <input
                type="number"
                min="1"
                max="180"
                value={formData.focusDuration}
                onChange={(e) =>
                  setFormData({ ...formData, focusDuration: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-border/80 bg-background px-3 py-2 text-foreground font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">
                Short Break
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={formData.shortBreakDuration}
                onChange={(e) =>
                  setFormData({ ...formData, shortBreakDuration: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-border/80 bg-background px-3 py-2 text-foreground font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
                required
              />
            </div>
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">
                Long Break
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={formData.longBreakDuration}
                onChange={(e) =>
                  setFormData({ ...formData, longBreakDuration: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-border/80 bg-background px-3 py-2 text-foreground font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
                required
              />
            </div>
          </div>

          {/* Long break interval */}
          <div>
            <label className="font-semibold text-muted-foreground block mb-1">
              Long Break Interval (sessions)
            </label>
            <input
              type="number"
              min="1"
              max="12"
              value={formData.longBreakInterval}
              onChange={(e) =>
                setFormData({ ...formData, longBreakInterval: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-border/80 bg-background px-3 py-2 text-foreground font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
              required
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              Recommend a long break after every {formData.longBreakInterval} completed focus sessions.
            </p>
          </div>

          {/* Sound & Notifications */}
          <div className="space-y-3 pt-2 border-t border-border/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-primary" />
                <div>
                  <span className="font-semibold text-foreground block">Completion Sound</span>
                  <span className="text-[10px] text-muted-foreground">
                    Play synthesizer bell chime when interval ends
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={formData.soundEnabled}
                onChange={(e) =>
                  setFormData({ ...formData, soundEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <div>
                  <span className="font-semibold text-foreground block">
                    Desktop Notifications
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    Show desktop notification on session completion
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {formData.notificationEnabled &&
                  typeof window !== "undefined" &&
                  "Notification" in window &&
                  Notification.permission !== "granted" && (
                    <button
                      type="button"
                      onClick={handleRequestNotificationPermission}
                      className="text-[10px] text-primary underline"
                    >
                      Allow
                    </button>
                  )}
                <input
                  type="checkbox"
                  checked={formData.notificationEnabled}
                  onChange={(e) =>
                    setFormData({ ...formData, notificationEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSaving} className="gap-1.5">
              <Check className="h-3.5 w-3.5" />
              <span>{isSaving ? "Saving..." : "Save Preferences"}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

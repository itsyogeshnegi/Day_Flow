"use client";

import React, { useState, useEffect } from "react";
import {
  Briefcase,
  Calendar,
  Bell,
  Layers,
  Link2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  IInterview,
  IInterviewRound,
  InterviewMode,
  InterviewRoundStatus,
  InterviewSourceType,
  InterviewStatus,
} from "@/types";

interface InterviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: IInterview | null;
  onSave: (payload: Partial<IInterview>) => Promise<void>;
}

const ROUND_PRESETS = [
  "HR / Screening",
  "Online Assessment",
  "Technical Round 1",
  "Technical Round 2",
  "System Design",
  "Managerial Round",
  "Final / Culture Fit",
];

const PORTAL_PRESETS = [
  "LinkedIn",
  "Naukri",
  "Wellfound",
  "Instahyre",
  "Company Portal",
  "Indeed",
];

const SOURCE_TYPES: { value: InterviewSourceType; label: string }[] = [
  { value: "portal", label: "Job Portal" },
  { value: "referral", label: "Referral / Reference" },
  { value: "recruiter", label: "Recruiter Outreach" },
  { value: "direct", label: "Direct Apply" },
  { value: "other", label: "Other" },
];

const STATUSES: { value: InterviewStatus; label: string }[] = [
  { value: "scheduled", label: "Scheduled" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "offer", label: "Offer Received" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

const MODES: { value: InterviewMode; label: string }[] = [
  { value: "online", label: "Online / Video" },
  { value: "onsite", label: "In-Person / Onsite" },
  { value: "phone", label: "Phone Call" },
];

const REMINDER_OPTIONS = [
  { days: 0, label: "1h before" },
  { days: 1, label: "1d before" },
  { days: 2, label: "2d before" },
  { days: 7, label: "1w before" },
];

const COLORS = ["#6366f1", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#06b6d4"];

function getTodayKey() {
  return new Date().toISOString().split("T")[0];
}

export function InterviewDialog({
  open,
  onOpenChange,
  initialData,
  onSave,
}: InterviewDialogProps) {
  const [companyName, setCompanyName] = useState("");
  const [position, setPosition] = useState("");
  const [interviewDateKey, setInterviewDateKey] = useState(getTodayKey());
  const [interviewTime, setInterviewTime] = useState("");
  const [portalDateKey, setPortalDateKey] = useState("");
  const [sourceType, setSourceType] = useState<InterviewSourceType>("portal");
  const [referenceOrPortal, setReferenceOrPortal] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [roundNumber, setRoundNumber] = useState("1");
  const [currentRound, setCurrentRound] = useState("Technical Round 1");
  const [rounds, setRounds] = useState<IInterviewRound[]>([]);
  const [status, setStatus] = useState<InterviewStatus>("scheduled");
  const [mode, setMode] = useState<InterviewMode>("online");
  const [locationOrLink, setLocationOrLink] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState<number[]>([0, 1]);
  const [notes, setNotes] = useState("");
  const [color, setColor] = useState("#6366f1");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialData) {
      setCompanyName(initialData.companyName || "");
      setPosition(initialData.position || "");
      setInterviewDateKey(initialData.interviewDateKey || getTodayKey());
      setInterviewTime(initialData.interviewTime || "");
      setPortalDateKey(initialData.portalDateKey || "");
      setSourceType(initialData.sourceType || "portal");
      setReferenceOrPortal(initialData.referenceOrPortal || "");
      setJobUrl(initialData.jobUrl || "");
      setRoundNumber(String(initialData.roundNumber || 1));
      setCurrentRound(initialData.currentRound || "Technical Round 1");
      setRounds(initialData.rounds ? [...initialData.rounds] : []);
      setStatus(initialData.status || "scheduled");
      setMode(initialData.mode || "online");
      setLocationOrLink(initialData.locationOrLink || "");
      setReminderEnabled(initialData.reminderEnabled !== false);
      setReminderDaysBefore(
        Array.isArray(initialData.reminderDaysBefore) ? initialData.reminderDaysBefore : [0, 1]
      );
      setNotes(initialData.notes || "");
      setColor(initialData.color || "#6366f1");
    } else {
      setCompanyName("");
      setPosition("");
      setInterviewDateKey(getTodayKey());
      setInterviewTime("11:00");
      setPortalDateKey(getTodayKey());
      setSourceType("portal");
      setReferenceOrPortal("");
      setJobUrl("");
      setRoundNumber("1");
      setCurrentRound("Technical Round 1");
      setRounds([]);
      setStatus("scheduled");
      setMode("online");
      setLocationOrLink("");
      setReminderEnabled(true);
      setReminderDaysBefore([0, 1]);
      setNotes("");
      setColor("#6366f1");
    }
  }, [open, initialData]);

  const toggleReminderDay = (day: number) => {
    setReminderDaysBefore((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleAddRoundItem = () => {
    const nextNum =
      rounds.length > 0
        ? Math.max(...rounds.map((r) => r.roundNumber)) + 1
        : Math.max(1, Number(roundNumber) || 1);
    setRounds((prev) => [
      ...prev,
      {
        roundNumber: nextNum,
        roundName: `Round ${nextNum}`,
        dateKey: interviewDateKey || getTodayKey(),
        time: interviewTime || "",
        status: "scheduled",
        notes: "",
      },
    ]);
  };

  const handleUpdateRoundItem = (
    idx: number,
    patch: Partial<IInterviewRound>
  ) => {
    setRounds((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleRemoveRoundItem = (idx: number) => {
    setRounds((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!companyName.trim()) {
      setError("Company name is required.");
      return;
    }
    if (!position.trim()) {
      setError("Position / role is required.");
      return;
    }
    if (!interviewDateKey) {
      setError("Interview date is required.");
      return;
    }
    if (!currentRound.trim()) {
      setError("Round name is required.");
      return;
    }

    const parsedRoundNum = Math.max(1, Math.min(30, parseInt(roundNumber, 10) || 1));

    setSaving(true);
    try {
      await onSave({
        companyName: companyName.trim(),
        position: position.trim(),
        interviewDateKey,
        interviewTime: interviewTime.trim(),
        portalDateKey: portalDateKey.trim() || null,
        sourceType,
        referenceOrPortal: referenceOrPortal.trim(),
        jobUrl: jobUrl.trim(),
        currentRound: currentRound.trim(),
        roundNumber: parsedRoundNum,
        rounds: rounds.length > 0 ? rounds : undefined,
        status,
        mode,
        locationOrLink: locationOrLink.trim(),
        reminderEnabled,
        reminderDaysBefore: reminderEnabled ? reminderDaysBefore : [],
        notes: notes.trim(),
        color,
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save interview.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-3xl">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-primary" />
          {initialData ? "Edit Interview Details" : "Schedule / Log Interview"}
        </DialogTitle>
        <DialogDescription>
          Set company, position, interview date, rounds, portal or referral source, and applied date.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        {/* Row 1: Company Name & Position */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Company Name <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. Google, Razorpay, Stripe"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Position / Role <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. Senior Frontend Engineer"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Row 2: Interview Dates & Rounds */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Interview Date &amp; Round Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Interview Date <span className="text-destructive">*</span>
              </label>
              <Input
                type="date"
                value={interviewDateKey}
                onChange={(e) => setInterviewDateKey(e.target.value)}
                className="text-xs px-2.5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75"
                required
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Time (Opt.)
              </label>
              <Input
                type="time"
                value={interviewTime}
                onChange={(e) => setInterviewTime(e.target.value)}
                className="text-xs px-2.5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Round #
              </label>
              <Input
                type="number"
                min={1}
                max={30}
                value={roundNumber}
                onChange={(e) => setRoundNumber(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as InterviewMode)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 sm:col-span-2 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Current Round Name <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="e.g. Technical Round 1, System Design, HR"
                value={currentRound}
                onChange={(e) => setCurrentRound(e.target.value)}
                required
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {ROUND_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCurrentRound(preset)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors ${
                      currentRound === preset
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InterviewStatus)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Row 3: Reference / Portal & Portal Date */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Link2 className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Reference / Job Portal &amp; Applied Date</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Source Type
              </label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as InterviewSourceType)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {SOURCE_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                {sourceType === "referral" ? "Reference Person Name" : "Portal / Reference Name"}
              </label>
              <Input
                placeholder={
                  sourceType === "referral"
                    ? "e.g. Amit Sharma (Staff Eng)"
                    : "e.g. LinkedIn, Naukri, Wellfound"
                }
                value={referenceOrPortal}
                onChange={(e) => setReferenceOrPortal(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Portal / Applied Date (Opt.)
              </label>
              <Input
                type="date"
                value={portalDateKey}
                onChange={(e) => setPortalDateKey(e.target.value)}
                className="text-xs px-2.5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75"
              />
            </div>
          </div>

          {sourceType === "portal" && (
            <div className="flex flex-wrap gap-1">
              {PORTAL_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setReferenceOrPortal(p)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors ${
                    referenceOrPortal === p
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Meeting Link / Location (Opt.)
              </label>
              <Input
                placeholder="Google Meet URL or office address"
                value={locationOrLink}
                onChange={(e) => setLocationOrLink(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Job / Portal URL (Opt.)
              </label>
              <Input
                placeholder="https://linkedin.com/jobs/..."
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Row 4: Multi-Round History (Optional) */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Layers className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Rounds Log ({rounds.length})</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddRoundItem}
              className="h-7 px-2.5 text-[11px] gap-1"
            >
              <Plus className="h-3 w-3" />
              Add Round
            </Button>
          </div>

          {rounds.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              The current round above is automatically tracked. Click &quot;Add Round&quot; if you want to log multiple rounds and dates together.
            </p>
          ) : (
            <div className="space-y-2">
              {rounds.map((rnd, idx) => (
                <div
                  key={rnd._id || idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-lg bg-card border border-border/60"
                >
                  <div className="sm:col-span-4 min-w-0">
                    <Input
                      value={rnd.roundName}
                      onChange={(e) => handleUpdateRoundItem(idx, { roundName: e.target.value })}
                      placeholder="Round name"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3 min-w-0">
                    <Input
                      type="date"
                      value={rnd.dateKey || ""}
                      onChange={(e) => handleUpdateRoundItem(idx, { dateKey: e.target.value || null })}
                      className="h-8 text-xs px-2"
                    />
                  </div>
                  <div className="sm:col-span-2 min-w-0">
                    <Input
                      type="time"
                      value={rnd.time || ""}
                      onChange={(e) => handleUpdateRoundItem(idx, { time: e.target.value })}
                      className="h-8 text-xs px-2"
                    />
                  </div>
                  <div className="sm:col-span-2 min-w-0">
                    <select
                      value={rnd.status}
                      onChange={(e) =>
                        handleUpdateRoundItem(idx, {
                          status: e.target.value as InterviewRoundStatus,
                        })
                      }
                      className="w-full h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="passed">Passed</option>
                      <option value="pending">Pending</option>
                      <option value="failed">Failed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveRoundItem(idx)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Row 5: Reminders + Accent Color + Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          <div className="p-3 rounded-xl border border-border/70 bg-muted/20 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Bell className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Interview Reminders</span>
              </div>
              <label className="flex items-center gap-1.5 text-[11px] font-medium cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="rounded border-border"
                />
                Enable Alerts
              </label>
            </div>
            {reminderEnabled && (
              <div className="flex flex-wrap gap-1.5">
                {REMINDER_OPTIONS.map((opt) => {
                  const active = reminderDaysBefore.includes(opt.days);
                  return (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => toggleReminderDay(opt.days)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors border ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">Notes / Prep</label>
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-4 w-4 rounded-full border-2 transition-transform ${
                      color === c ? "scale-125 border-white shadow-sm" : "border-transparent"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              placeholder="Interviewer names, topics to prepare, feedback, CTC discussed..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update Interview" : "Save Interview"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

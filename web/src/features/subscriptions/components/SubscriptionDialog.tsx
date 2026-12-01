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
import { ISubscription, ISavedCard, SubscriptionBillingCycle, SubscriptionStatus } from "@/types";
import { Bell, Calendar, CreditCard, RefreshCw } from "lucide-react";

interface SubscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: ISubscription | null;
  savedCards?: ISavedCard[];
  onSave: (payload: Partial<ISubscription>) => Promise<void>;
}

const CATEGORIES = ["SaaS", "Streaming", "Cloud", "Productivity", "Utilities", "Fitness", "Other"];
const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
const CYCLES: Array<{ value: SubscriptionBillingCycle; label: string }> = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "weekly", label: "Weekly" },
  { value: "custom", label: "Custom" },
];
const REMINDER_DAYS_OPTIONS = [
  { value: 0, label: "Same day" },
  { value: 1, label: "1d before" },
  { value: 3, label: "3d before" },
  { value: 7, label: "7d before" },
  { value: 14, label: "14d before" },
];
const COLOR_OPTIONS = ["#6366f1", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#06b6d4"];

export function SubscriptionDialog({
  open,
  onOpenChange,
  initialData,
  savedCards = [],
  onSave,
}: SubscriptionDialogProps) {
  const todayStr = new Date().toISOString().split("T")[0];

  const [name, setName] = useState("");
  const [provider, setProvider] = useState("");
  const [category, setCategory] = useState("SaaS");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [billingCycle, setBillingCycle] = useState<SubscriptionBillingCycle>("monthly");
  const [startDateKey, setStartDateKey] = useState(todayStr);
  const [nextBillingDateKey, setNextBillingDateKey] = useState(todayStr);
  const [endDateKey, setEndDateKey] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState<number[]>([1, 3]);
  const [autoRenew, setAutoRenew] = useState(true);
  const [status, setStatus] = useState<SubscriptionStatus>("active");
  const [cardId, setCardId] = useState<string>("");
  const [paymentMethodLabel, setPaymentMethodLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      if (initialData) {
        setName(initialData.name);
        setProvider(initialData.provider || "");
        setCategory(initialData.category || "SaaS");
        setAmount(String(initialData.amount ?? ""));
        setCurrency(initialData.currency || "INR");
        setBillingCycle(initialData.billingCycle || "monthly");
        setStartDateKey(initialData.startDateKey || todayStr);
        setNextBillingDateKey(initialData.nextBillingDateKey || todayStr);
        setEndDateKey(initialData.endDateKey || "");
        setReminderEnabled(initialData.reminderEnabled !== false);
        setReminderDaysBefore(initialData.reminderDaysBefore || [1, 3]);
        setAutoRenew(initialData.autoRenew !== false);
        setStatus(initialData.status || "active");
        setCardId(initialData.cardId || "");
        setPaymentMethodLabel(initialData.paymentMethodLabel || "");
        setNotes(initialData.notes || "");
        setColor(initialData.color || "#6366f1");
      } else {
        const nextMonth = new Date();
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        setName("");
        setProvider("");
        setCategory("SaaS");
        setAmount("");
        setCurrency("INR");
        setBillingCycle("monthly");
        setStartDateKey(todayStr);
        setNextBillingDateKey(nextMonth.toISOString().split("T")[0]);
        setEndDateKey("");
        setReminderEnabled(true);
        setReminderDaysBefore([1, 3]);
        setAutoRenew(true);
        setStatus("active");
        setCardId("");
        setPaymentMethodLabel("");
        setNotes("");
        setColor("#6366f1");
      }
    }
  }, [open, initialData, todayStr]);

  const toggleReminderDay = (day: number) => {
    setReminderDaysBefore((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleCardSelect = (selectedId: string) => {
    setCardId(selectedId);
    const matched = savedCards.find((c) => c._id === selectedId);
    if (matched) {
      setPaymentMethodLabel(`${matched.nickname} •••• ${matched.last4}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Subscription name is required.");
      return;
    }
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount < 0) {
      setError("Please enter a valid non-negative amount.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        kind: "subscription",
        name: name.trim(),
        provider: provider.trim(),
        category,
        amount: parsedAmount,
        currency,
        billingCycle,
        startDateKey,
        nextBillingDateKey,
        endDateKey: endDateKey.trim() || null,
        reminderEnabled,
        reminderDaysBefore: reminderEnabled ? reminderDaysBefore : [],
        autoRenew,
        status,
        cardId: cardId || null,
        paymentMethodLabel: paymentMethodLabel.trim(),
        notes: notes.trim(),
        color,
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save subscription.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-4xl">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-primary" />
          {initialData ? "Edit Subscription" : "Add New Subscription"}
        </DialogTitle>
        <DialogDescription>
          Track billing dates, renewal cycles, and automated advance reminders.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        {/* Row 1: Core Info & Pricing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="space-y-1.5 lg:col-span-2 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Subscription Name <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. Netflix, AWS, GitHub Copilot"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">Provider</label>
            <Input
              placeholder="e.g. Amazon"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
            />
          </div>
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Amount <span className="text-destructive">*</span>
            </label>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="649"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">Cycle</label>
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value as SubscriptionBillingCycle)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CYCLES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Subscription Dates (full width so date inputs & calendar icons never clip) */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Subscription Dates</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Start Date <span className="text-destructive">*</span>
              </label>
              <Input
                type="date"
                value={startDateKey}
                onChange={(e) => setStartDateKey(e.target.value)}
                className="text-xs px-2.5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
                required
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Next Renewal <span className="text-destructive">*</span>
              </label>
              <Input
                type="date"
                value={nextBillingDateKey}
                onChange={(e) => setNextBillingDateKey(e.target.value)}
                className="text-xs px-2.5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
                required
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Expiry Date (Optional)
              </label>
              <Input
                type="date"
                value={endDateKey}
                onChange={(e) => setEndDateKey(e.target.value)}
                className="text-xs px-2.5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
              />
            </div>
          </div>
        </div>

        {/* Row 3: Renewal Reminders */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Bell className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Renewal Reminders</span>
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <span className="font-medium text-foreground">Enable Alerts</span>
            </label>
          </div>

          {reminderEnabled ? (
            <div className="flex flex-wrap gap-2">
              {REMINDER_DAYS_OPTIONS.map((opt) => {
                const active = reminderDaysBefore.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleReminderDay(opt.value)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              Alerts are disabled for this subscription.
            </p>
          )}
        </div>

        {/* Row 4: Category, Status, Linked Card, Payment Label */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="active">Active</option>
              <option value="trial">Free Trial</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground leading-4">
              <CreditCard className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Linked Card</span>
            </label>
            <select
              value={cardId}
              onChange={(e) => handleCardSelect(e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">None / Other</option>
              {savedCards.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.nickname} (•••• {c.last4})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">Payment Label</label>
            <Input
              placeholder="e.g. HDFC Visa •••• 4821"
              value={paymentMethodLabel}
              onChange={(e) => setPaymentMethodLabel(e.target.value)}
            />
          </div>
        </div>

        {/* Row 4: Notes, Accent Color, Auto-Renew */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-center">
          <div className="space-y-1 lg:col-span-2 min-w-0">
            <label className="text-xs font-semibold text-foreground">Notes / Manage URL</label>
            <Input
              placeholder="Billing portal notes, cancellation instructions, etc..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 lg:pt-5">
            <div className="flex items-center gap-1.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-5 w-5 rounded-full border-2 transition-transform ${
                    color === c ? "border-foreground scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoRenew}
                onChange={(e) => setAutoRenew(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <span className="font-medium text-foreground">Auto-Renew</span>
            </label>
          </div>
        </div>

        <DialogFooter className="mt-4 pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update Subscription" : "Save Subscription"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

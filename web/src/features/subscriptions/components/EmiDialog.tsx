"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ISubscription, ISavedCard, SubscriptionStatus } from "@/types";
import { Bell, Calendar, CreditCard, Landmark } from "lucide-react";

interface EmiDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: ISubscription | null;
  savedCards?: ISavedCard[];
  onSave: (payload: Partial<ISubscription>) => Promise<void>;
}

const EMI_CATEGORIES = [
  "Credit Card EMI",
  "Gadget / Phone",
  "Personal Loan",
  "Home Loan",
  "Vehicle Loan",
  "Education Loan",
  "No-Cost EMI",
  "Other",
];
const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
const REMINDER_DAYS_OPTIONS = [
  { value: 0, label: "Same day" },
  { value: 1, label: "1d before" },
  { value: 3, label: "3d before" },
  { value: 7, label: "7d before" },
  { value: 14, label: "14d before" },
];
const COLOR_OPTIONS = ["#06b6d4", "#6366f1", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444"];

function addMonthsToDateKey(dateKey: string, months: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || months <= 0) return dateKey;
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + months, d));
  return date.toISOString().split("T")[0];
}

export function EmiDialog({
  open,
  onOpenChange,
  initialData,
  savedCards = [],
  onSave,
}: EmiDialogProps) {
  const todayStr = new Date().toISOString().split("T")[0];

  const [name, setName] = useState("");
  const [provider, setProvider] = useState("");
  const [category, setCategory] = useState("Credit Card EMI");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [totalInstallments, setTotalInstallments] = useState("12");
  const [paidInstallments, setPaidInstallments] = useState("0");
  const [principalAmount, setPrincipalAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [startDateKey, setStartDateKey] = useState(todayStr);
  const [nextBillingDateKey, setNextBillingDateKey] = useState(todayStr);
  const [endDateKey, setEndDateKey] = useState("");
  const [endDateManual, setEndDateManual] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState<number[]>([1, 3]);
  const [status, setStatus] = useState<SubscriptionStatus>("active");
  const [cardId, setCardId] = useState<string>("");
  const [paymentMethodLabel, setPaymentMethodLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [color, setColor] = useState("#06b6d4");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      if (initialData) {
        setName(initialData.name);
        setProvider(initialData.provider || "");
        setCategory(initialData.category || "Credit Card EMI");
        setAmount(String(initialData.amount ?? ""));
        setCurrency(initialData.currency || "INR");
        setTotalInstallments(
          initialData.emiTotalInstallments != null ? String(initialData.emiTotalInstallments) : "12"
        );
        setPaidInstallments(
          initialData.emiPaidInstallments != null ? String(initialData.emiPaidInstallments) : "0"
        );
        setPrincipalAmount(
          initialData.emiPrincipalAmount != null ? String(initialData.emiPrincipalAmount) : ""
        );
        setInterestRate(
          initialData.emiInterestRate != null ? String(initialData.emiInterestRate) : ""
        );
        setStartDateKey(initialData.startDateKey || todayStr);
        setNextBillingDateKey(initialData.nextBillingDateKey || todayStr);
        setEndDateKey(initialData.endDateKey || "");
        setEndDateManual(Boolean(initialData.endDateKey));
        setReminderEnabled(initialData.reminderEnabled !== false);
        setReminderDaysBefore(initialData.reminderDaysBefore || [1, 3]);
        setStatus(initialData.status || "active");
        setCardId(initialData.cardId || "");
        setPaymentMethodLabel(initialData.paymentMethodLabel || "");
        setNotes(initialData.notes || "");
        setColor(initialData.color || "#06b6d4");
      } else {
        const nextMonth = addMonthsToDateKey(todayStr, 1);
        setName("");
        setProvider("");
        setCategory("Credit Card EMI");
        setAmount("");
        setCurrency("INR");
        setTotalInstallments("12");
        setPaidInstallments("0");
        setPrincipalAmount("");
        setInterestRate("");
        setStartDateKey(todayStr);
        setNextBillingDateKey(nextMonth);
        setEndDateKey(addMonthsToDateKey(nextMonth, 11));
        setEndDateManual(false);
        setReminderEnabled(true);
        setReminderDaysBefore([1, 3]);
        setStatus("active");
        setCardId("");
        setPaymentMethodLabel("");
        setNotes("");
        setColor("#06b6d4");
      }
    }
  }, [open, initialData, todayStr]);

  // Auto-calculate end date when tenure/paid/next due date changes unless manually overridden
  useEffect(() => {
    if (!open || endDateManual) return;
    const total = Number(totalInstallments);
    const paid = Number(paidInstallments || 0);
    if (!Number.isFinite(total) || total < 1) return;
    const remainingAfterNext = Math.max(0, total - Math.max(0, paid) - 1);
    setEndDateKey(addMonthsToDateKey(nextBillingDateKey, remainingAfterNext));
  }, [open, endDateManual, totalInstallments, paidInstallments, nextBillingDateKey]);

  const remainingSummary = useMemo(() => {
    const total = Number(totalInstallments);
    const paid = Number(paidInstallments || 0);
    const emiAmt = Number(amount || 0);
    if (!Number.isFinite(total) || total < 1) return null;
    const clampedPaid = Math.min(total, Math.max(0, Number.isFinite(paid) ? paid : 0));
    const leftCount = Math.max(0, total - clampedPaid);
    const leftAmount = Number.isFinite(emiAmt) && emiAmt > 0 ? leftCount * emiAmt : null;
    return { total, paid: clampedPaid, leftCount, leftAmount };
  }, [totalInstallments, paidInstallments, amount]);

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
      setError("EMI name is required.");
      return;
    }
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid monthly EMI amount.");
      return;
    }

    const parsedTotal = Number(totalInstallments);
    const parsedPaid = Number(paidInstallments || 0);
    if (!Number.isInteger(parsedTotal) || parsedTotal < 1 || parsedTotal > 600) {
      setError("Total tenure must be between 1 and 600 months.");
      return;
    }
    if (!Number.isInteger(parsedPaid) || parsedPaid < 0 || parsedPaid > parsedTotal) {
      setError("Paid EMIs must be between 0 and total tenure.");
      return;
    }

    const parsedPrincipal = principalAmount.trim() ? Number(principalAmount) : null;
    if (parsedPrincipal != null && (isNaN(parsedPrincipal) || parsedPrincipal < 0)) {
      setError("Principal amount must be non-negative.");
      return;
    }

    const parsedRate = interestRate.trim() ? Number(interestRate) : null;
    if (parsedRate != null && (isNaN(parsedRate) || parsedRate < 0 || parsedRate > 100)) {
      setError("Interest rate must be between 0 and 100%.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        kind: "emi",
        name: name.trim(),
        provider: provider.trim(),
        category,
        amount: parsedAmount,
        currency,
        billingCycle: "monthly",
        startDateKey,
        nextBillingDateKey,
        endDateKey: endDateKey.trim() || null,
        emiTotalInstallments: parsedTotal,
        emiPaidInstallments: parsedPaid,
        emiPrincipalAmount: parsedPrincipal,
        emiInterestRate: parsedRate,
        reminderEnabled,
        reminderDaysBefore: reminderEnabled ? reminderDaysBefore : [],
        autoRenew: false,
        status: parsedPaid >= parsedTotal ? "completed" : status,
        cardId: cardId || null,
        paymentMethodLabel: paymentMethodLabel.trim(),
        notes: notes.trim(),
        color,
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save EMI.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-4xl">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-cyan-500" />
          {initialData ? "Edit EMI / Loan" : "Add New EMI"}
        </DialogTitle>
        <DialogDescription>
          Track monthly EMI installments, remaining tenure, due dates, and advance payment alerts.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        {/* Row 1: Core EMI Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="space-y-1.5 lg:col-span-2 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              EMI / Loan Name <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. iPhone 16 Pro EMI, Home Loan, Car EMI"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Bank / Lender
            </label>
            <Input
              placeholder="e.g. HDFC Bank, ICICI"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Monthly EMI <span className="text-destructive">*</span>
            </label>
            <Input
              type="number"
              step="0.01"
              min="1"
              placeholder="4999"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Tenure & Installments */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-foreground">
              Installment Tenure & Progress
            </span>
            {remainingSummary && (
              <span className="text-[11px] font-semibold text-cyan-500">
                {remainingSummary.leftCount} of {remainingSummary.total} left
                {remainingSummary.leftAmount != null
                  ? ` • ${currency} ${remainingSummary.leftAmount.toLocaleString()} remaining`
                  : ""}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Total Months <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                min="1"
                max="600"
                value={totalInstallments}
                onChange={(e) => setTotalInstallments(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Paid EMIs
              </label>
              <Input
                type="number"
                min="0"
                max="600"
                value={paidInstallments}
                onChange={(e) => setPaidInstallments(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Principal (Opt.)
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 60000"
                value={principalAmount}
                onChange={(e) => setPrincipalAmount(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-[11px] font-medium text-muted-foreground leading-4">
                Interest % p.a. (Opt.)
              </label>
              <Input
                type="number"
                step="0.1"
                min="0"
                max="100"
                placeholder="0 for No-Cost"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Row 3: EMI Schedule Dates */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Calendar className="h-3.5 w-3.5 text-cyan-500 shrink-0" />
            <span>EMI Schedule Dates</span>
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
                Next EMI Due <span className="text-destructive">*</span>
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
                Last EMI Date
              </label>
              <Input
                type="date"
                value={endDateKey}
                onChange={(e) => {
                  setEndDateManual(true);
                  setEndDateKey(e.target.value);
                }}
                className="text-xs px-2.5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
              />
            </div>
          </div>
        </div>

        {/* Row 4: Due Date Reminders */}
        <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Bell className="h-3.5 w-3.5 text-cyan-500 shrink-0" />
              <span>EMI Due Reminders</span>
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
              Alerts are disabled for this EMI.
            </p>
          )}
        </div>

        {/* Row 5: Category, Status, Linked Card, Payment Label */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">EMI Type</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {EMI_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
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
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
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
              <option value="">None / Bank Auto-Debit</option>
              {savedCards.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.nickname} (•••• {c.last4})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground leading-4">
              Payment Label
            </label>
            <Input
              placeholder="e.g. HDFC Auto-Debit / Card"
              value={paymentMethodLabel}
              onChange={(e) => setPaymentMethodLabel(e.target.value)}
            />
          </div>
        </div>

        {/* Row 6: Notes & Accent Color */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-center">
          <div className="space-y-1 lg:col-span-2 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Notes / Loan Account No.
            </label>
            <Input
              placeholder="Loan account reference, foreclosure terms, etc..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-start lg:justify-end gap-1.5 pt-2 lg:pt-5">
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
        </div>

        <DialogFooter className="mt-4 pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update EMI" : "Save EMI"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

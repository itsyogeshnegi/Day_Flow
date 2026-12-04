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
import { CashflowEntryStatus, CashflowEntryType, ICashflowEntry } from "@/types";
import { Wallet } from "lucide-react";

interface CashflowEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  monthKey: string;
  defaultType?: CashflowEntryType;
  initialData?: ICashflowEntry | null;
  onSave: (payload: Partial<ICashflowEntry>) => Promise<void>;
}

const ENTRY_TYPES: Array<{ value: CashflowEntryType; label: string; group: "income" | "outflow" }> = [
  { value: "salary", label: "Monthly Salary", group: "income" },
  { value: "freelance", label: "Freelance Project", group: "income" },
  { value: "extra_income", label: "Extra / Bonus / Cashback", group: "income" },
  { value: "expense", label: "Planned / Daily Expense", group: "outflow" },
  { value: "investment", label: "Investment / SIP / Mutual Fund", group: "outflow" },
  { value: "saving", label: "Savings / Emergency Fund", group: "outflow" },
];

const CATEGORIES_BY_TYPE: Record<CashflowEntryType, string[]> = {
  salary: ["Primary Job", "Salary", "Bonus", "Other"],
  freelance: ["Web Dev", "Mobile App", "Consulting", "UI/UX", "Retainer", "Other"],
  extra_income: ["Referral", "Dividend", "Refund / Cashback", "Gift", "Side Hustle", "Other"],
  expense: ["Rent & Bills", "Groceries & Food", "Travel / Fuel", "Shopping", "Health", "Family", "Other"],
  investment: ["Mutual Fund SIP", "Stocks", "PPF / NPS", "Crypto / Gold", "Other"],
  saving: ["Emergency Fund", "Goal Fund", "FD / RD", "Other"],
};

export function CashflowEntryDialog({
  open,
  onOpenChange,
  monthKey,
  defaultType = "freelance",
  initialData,
  onSave,
}: CashflowEntryDialogProps) {
  const defaultDateKey = `${monthKey}-${String(new Date().getDate()).padStart(2, "0")}`;

  const [type, setType] = useState<CashflowEntryType>(defaultType);
  const [title, setTitle] = useState("");
  const [sourceOrClient, setSourceOrClient] = useState("");
  const [category, setCategory] = useState("Web Dev");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [dateKey, setDateKey] = useState(defaultDateKey);
  const [status, setStatus] = useState<CashflowEntryStatus>("received");
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      if (initialData) {
        setType(initialData.type);
        setTitle(initialData.title);
        setSourceOrClient(initialData.sourceOrClient || "");
        setCategory(initialData.category || "General");
        setAmount(String(initialData.amount ?? ""));
        setCurrency(initialData.currency || "INR");
        setDateKey(initialData.dateKey || defaultDateKey);
        setStatus(initialData.status || "received");
        setIsRecurring(Boolean(initialData.isRecurring));
        setNotes(initialData.notes || "");
      } else {
        const initType = defaultType;
        const isInc = initType === "salary" || initType === "freelance" || initType === "extra_income";
        setType(initType);
        setTitle("");
        setSourceOrClient("");
        setCategory(CATEGORIES_BY_TYPE[initType][0]);
        setAmount("");
        setCurrency("INR");
        setDateKey(defaultDateKey);
        setStatus(isInc ? "received" : "planned");
        setIsRecurring(initType === "salary" || initType === "investment");
        setNotes("");
      }
    }
  }, [open, initialData, defaultType, defaultDateKey]);

  const handleTypeChange = (nextType: CashflowEntryType) => {
    setType(nextType);
    setCategory(CATEGORIES_BY_TYPE[nextType][0]);
    const isInc = nextType === "salary" || nextType === "freelance" || nextType === "extra_income";
    setStatus(isInc ? "received" : "planned");
    if (nextType === "salary") setIsRecurring(true);
  };

  const isIncome = type === "salary" || type === "freelance" || type === "extra_income";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid positive amount.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        monthKey: dateKey.slice(0, 7),
        type,
        title: title.trim(),
        sourceOrClient: sourceOrClient.trim(),
        category,
        amount: parsedAmount,
        currency,
        dateKey,
        status,
        isRecurring,
        notes: notes.trim(),
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save entry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-xl">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-primary" />
          {initialData ? "Edit Cashflow Entry" : "Add Income / Money Plan Entry"}
        </DialogTitle>
        <DialogDescription>
          Track monthly salary, freelance income, side income, SIPs, savings, or planned expenses.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">Entry Type</label>
            <select
              value={type}
              onChange={(e) => handleTypeChange(e.target.value as CashflowEntryType)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {ENTRY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CATEGORIES_BY_TYPE[type].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Title <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder={
                type === "salary"
                  ? "e.g. Monthly Salary"
                  : type === "freelance"
                  ? "e.g. Next.js Landing Page"
                  : "e.g. Rent / Groceries / SIP"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              {isIncome ? "Company / Client / Source" : "Merchant / Account"}
            </label>
            <Input
              placeholder={isIncome ? "e.g. Wemonde, Freelance Client" : "e.g. Groww, HDFC"}
              value={sourceOrClient}
              onChange={(e) => setSourceOrClient(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Amount <span className="text-destructive">*</span>
            </label>
            <Input
              type="number"
              step="0.01"
              min="1"
              placeholder="25000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CashflowEntryStatus)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {isIncome ? (
                <>
                  <option value="received">Received</option>
                  <option value="expected">Expected</option>
                </>
              ) : (
                <>
                  <option value="planned">Planned</option>
                  <option value="paid">Paid</option>
                </>
              )}
            </select>
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">Date</label>
            <Input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="text-xs px-2 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-foreground">Notes (Opt.)</label>
          <Input
            placeholder="Invoice #, project milestone, or budget note..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <label className="flex items-center gap-2 text-xs cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={isRecurring}
            onChange={(e) => setIsRecurring(e.target.checked)}
            className="rounded border-border text-primary focus:ring-primary"
          />
          <span className="font-medium text-foreground">
            Recurring monthly item (can be copied into next month in 1 click)
          </span>
        </label>

        <DialogFooter className="mt-4 pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update Entry" : "Save Entry"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

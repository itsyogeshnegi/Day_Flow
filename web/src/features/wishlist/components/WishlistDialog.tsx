"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { IWish, WishPriority, WishStatus, WishType } from "@/types";
import { Gift, Star, Sparkles } from "lucide-react";

interface WishlistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialWish?: IWish | null;
  defaultType?: WishType;
  onSave: (payload: Partial<IWish>) => Promise<void>;
}

function getLocalTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function WishlistDialog({
  open,
  onOpenChange,
  initialWish,
  defaultType = "big",
  onSave,
}: WishlistDialogProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<WishType>(defaultType);
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [startedDateKey, setStartedDateKey] = useState(getLocalTodayKey);
  const [status, setStatus] = useState<WishStatus>("dreaming");
  const [priority, setPriority] = useState<WishPriority>("medium");
  const [estimatedCost, setEstimatedCost] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (initialWish) {
      setTitle(initialWish.title);
      setType(initialWish.type);
      setDescription(initialWish.description || "");
      setUrl(initialWish.url || "");
      setStartedDateKey(initialWish.startedDateKey);
      setStatus(initialWish.status);
      setPriority(initialWish.priority);
      setEstimatedCost(
        initialWish.estimatedCost != null ? String(initialWish.estimatedCost) : ""
      );
    } else {
      setTitle("");
      setType(defaultType);
      setDescription("");
      setUrl("");
      setStartedDateKey(getLocalTodayKey());
      setStatus("dreaming");
      setPriority(defaultType === "big" ? "high" : "medium");
      setEstimatedCost("");
    }
  }, [open, initialWish, defaultType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter your wish title.");
      return;
    }

    const trimmedUrl = url.trim();
    if (trimmedUrl) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setError("URL must start with http:// or https://");
          return;
        }
      } catch {
        setError("Please enter a valid URL starting with https:// or http://");
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        title: title.trim(),
        type,
        description: description.trim(),
        url: trimmedUrl,
        startedDateKey,
        status,
        priority,
        estimatedCost:
          estimatedCost.trim() !== "" && !Number.isNaN(Number(estimatedCost))
            ? Number(estimatedCost)
            : null,
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || "Failed to save wish.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Gift className="h-[18px] w-[18px] text-primary" />
          <span>{initialWish ? "Edit Wish" : "Add New Wish"}</span>
        </DialogTitle>
        <DialogDescription>
          Choose whether this is a Big Wish or Small Wish, add a description, link, and the date you started aiming for it.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        {/* Wish Type Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Wish Type *</label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setType("big")}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                type === "big"
                  ? "bg-amber-500/15 border-amber-500/50 text-amber-500 shadow-sm"
                  : "bg-secondary/40 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>Big Wish</span>
            </button>
            <button
              type="button"
              onClick={() => setType("small")}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                type === "small"
                  ? "bg-sky-500/15 border-sky-500/50 text-sky-400 shadow-sm"
                  : "bg-secondary/40 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Star className="h-4 w-4" />
              <span>Small Wish</span>
            </button>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Wish Title *</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === "big"
                ? "e.g. Buy a MacBook Pro M4, Trip to Japan"
                : "e.g. Mechanical Keyboard, Running Shoes"
            }
            autoFocus
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Description</label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why you want this, model/details, or milestones..."
            rows={3}
            className="text-xs"
          />
        </div>

        {/* URL */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">URL (optional)</label>
          <Input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/product"
          />
        </div>

        {/* Started Date & Estimated Cost */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">When Started *</label>
            <Input
              type="date"
              value={startedDateKey}
              onChange={(e) => setStartedDateKey(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Est. Cost (₹ optional)</label>
            <Input
              type="number"
              min="0"
              step="any"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              placeholder="e.g. 15000"
            />
          </div>
        </div>

        {/* Status & Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Status</label>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as WishStatus)}
            >
              <option value="dreaming">Dreaming</option>
              <option value="saving">Saving / In Progress</option>
              <option value="achieved">Achieved</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Priority</label>
            <Select
              value={priority}
              onChange={(e) => setPriority(e.target.value as WishPriority)}
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </div>
        </div>

        {error && (
          <p className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : initialWish ? "Save Changes" : "Add Wish"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

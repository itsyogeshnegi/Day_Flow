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
import { Textarea } from "@/components/ui/textarea";
import { CredentialCategory, ICredential } from "@/types";
import { Eye, EyeOff, KeyRound, ShieldCheck, Wand2 } from "lucide-react";

interface CredentialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: ICredential | null;
  onSave: (payload: Partial<ICredential>) => Promise<void>;
}

const CATEGORIES: Array<{ value: CredentialCategory; label: string }> = [
  { value: "work", label: "Work" },
  { value: "personal", label: "Personal" },
  { value: "banking", label: "Banking & Finance" },
  { value: "cloud", label: "Cloud / Dev" },
  { value: "social", label: "Social" },
  { value: "shopping", label: "Shopping" },
  { value: "other", label: "Other" },
];

const COLOR_OPTIONS = ["#6366f1", "#0f172a", "#10b981", "#f59e0b", "#ef4444", "#06b6d4"];

function generateStrongPassword(length = 16): string {
  const charset =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=";
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (x) => charset[x % charset.length]).join("");
}

function getPasswordStrength(pw: string): { label: string; color: string; pct: number } {
  if (!pw) return { label: "", color: "bg-muted", pct: 0 };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 2) return { label: "Weak", color: "bg-destructive", pct: 33 };
  if (score <= 3) return { label: "Fair", color: "bg-amber-500", pct: 66 };
  return { label: "Strong", color: "bg-emerald-500", pct: 100 };
}

export function CredentialDialog({
  open,
  onOpenChange,
  initialData,
  onSave,
}: CredentialDialogProps) {
  const [platform, setPlatform] = useState("");
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState<CredentialCategory>("work");
  const [usernameOrId, setUsernameOrId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [isFavorite, setIsFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setShowPassword(false);
      if (initialData) {
        setPlatform(initialData.platform);
        setLabel(initialData.label || "");
        setCategory(initialData.category || "work");
        setUsernameOrId(initialData.usernameOrId || "");
        setPassword("");
        setWebsiteUrl(initialData.websiteUrl || "");
        setNotes(initialData.notes || "");
        setColor(initialData.color || "#6366f1");
        setIsFavorite(Boolean(initialData.isFavorite));
      } else {
        setPlatform("");
        setLabel("");
        setCategory("work");
        setUsernameOrId("");
        setPassword("");
        setWebsiteUrl("");
        setNotes("");
        setColor("#6366f1");
        setIsFavorite(false);
      }
    }
  }, [open, initialData]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!platform.trim()) {
      setError("Platform name is required.");
      return;
    }
    if (!usernameOrId.trim()) {
      setError("Credential ID / Username / Email is required.");
      return;
    }
    if (!initialData && !password) {
      setError("Password is required.");
      return;
    }
    if (websiteUrl.trim()) {
      try {
        const u = new URL(websiteUrl.trim());
        if (u.protocol !== "http:" && u.protocol !== "https:") {
          setError("Login URL must start with http:// or https://");
          return;
        }
      } catch {
        setError("Please enter a valid URL (e.g. https://github.com/login).");
        return;
      }
    }

    setSaving(true);
    try {
      const payload: Partial<ICredential> = {
        platform: platform.trim(),
        label: label.trim(),
        category,
        usernameOrId: usernameOrId.trim(),
        websiteUrl: websiteUrl.trim(),
        notes: notes.trim(),
        color,
        isFavorite,
      };
      if (password) {
        payload.password = password;
      }
      await onSave(payload);
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save credential.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-2xl">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          {initialData ? "Edit Credential" : "Save New Credential"}
        </DialogTitle>
        <DialogDescription className="flex items-center gap-1.5 text-emerald-500">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>
            IDs, passwords, and notes are AES-256-GCM encrypted at rest in your DayFlow vault.
          </span>
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3" autoComplete="off">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Platform / Service <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. GitHub, AWS, HDFC NetBanking, Gmail"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Account Label (Opt.)
            </label>
            <Input
              placeholder="e.g. Work, Personal, Admin"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">
              Credential ID / Username / Email <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. you@company.com or user_id"
              value={usernameOrId}
              onChange={(e) => setUsernameOrId(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold text-foreground">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CredentialCategory)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Password + Generator */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-semibold text-foreground">
              Password {!initialData && <span className="text-destructive">*</span>}
            </label>
            <button
              type="button"
              onClick={() => {
                setPassword(generateStrongPassword(16));
                setShowPassword(true);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
            >
              <Wand2 className="h-3 w-3" />
              Generate Strong Password
            </button>
          </div>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder={
                initialData ? "Leave blank to keep existing password" : "Enter password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-10 font-mono"
              required={!initialData}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {password && (
            <div className="flex items-center gap-2 pt-0.5">
              <div className="h-1 flex-1 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full transition-all ${strength.color}`}
                  style={{ width: `${strength.pct}%` }}
                />
              </div>
              <span className="text-[10px] font-semibold text-muted-foreground">
                {strength.label}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-foreground">
            Login URL (Opt.)
          </label>
          <Input
            type="url"
            placeholder="https://github.com/login"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-foreground">
            2FA / Backup Codes / Security Notes (Opt.)
          </label>
          <Textarea
            rows={2}
            placeholder="Recovery email, PIN, or 2FA backup note (encrypted at rest)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="rounded border-border text-primary focus:ring-primary"
            />
            <span className="font-medium text-foreground">Pin as Favorite</span>
          </label>
        </div>

        <DialogFooter className="mt-4 pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Encrypting..." : initialData ? "Update Credential" : "Save Credential"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

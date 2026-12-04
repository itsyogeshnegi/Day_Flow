"use client";

import React, { useState, useEffect } from "react";
import {
  Lock,
  Unlock,
  KeyRound,
  ShieldCheck,
  Loader2,
  Delete,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  verifyVaultPinAction,
  setVaultPinAction,
  removeVaultPinAction,
} from "@/app/actions/vault-pin.actions";

interface VaultPinLockScreenProps {
  onUnlocked: (remainingSeconds: number) => void;
}

export function VaultPinLockScreen({ onUnlocked }: VaultPinLockScreenProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const submitPin = async (code: string) => {
    if (code.length < 4 || verifying) return;
    setVerifying(true);
    setError(null);
    try {
      const res = await verifyVaultPinAction(code);
      if (res.unlocked) {
        setPin("");
        onUnlocked(res.remainingSeconds);
      }
    } catch (err: any) {
      setError(err.message || "Incorrect PIN");
      setPin("");
    } finally {
      setVerifying(false);
    }
  };

  const handleDigit = (d: string) => {
    if (pin.length >= 6 || verifying) return;
    const next = pin + d;
    setPin(next);
    setError(null);
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-3 py-8">
      <Card className="w-full max-w-sm p-6 border-primary/25 bg-card/95 backdrop-blur-md space-y-5 text-center shadow-xl">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/15 text-primary flex items-center justify-center border border-primary/25">
          <Lock className="h-7 w-7" />
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground tracking-tight">
            Credentials Vault Locked
          </h2>
          <p className="text-xs text-muted-foreground">
            Enter your 4–6 digit Vault PIN to unlock your encrypted IDs & passwords.
          </p>
        </div>

        {/* Hidden-safe numeric PIN input for keyboard users + dot display */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPin(pin);
          }}
          className="space-y-4"
        >
          <Input
            type="password"
            inputMode="numeric"
            pattern="\d{4,6}"
            maxLength={6}
            placeholder="Enter 4–6 digit PIN"
            value={pin}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, "").slice(0, 6);
              setPin(cleaned);
              setError(null);
            }}
            className="text-center text-lg tracking-[0.45em] font-mono h-11"
            autoFocus
            disabled={verifying}
          />

          {error && (
            <p className="text-xs text-destructive font-medium">{error}</p>
          )}

          {/* Touch-friendly keypad for Mobile PWA */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                disabled={verifying}
                className="h-11 rounded-xl border border-border bg-muted/30 hover:bg-muted text-sm font-bold text-foreground transition-colors active:scale-95"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPin("")}
              disabled={verifying}
              className="h-11 rounded-xl border border-border bg-muted/20 hover:bg-muted text-[11px] font-semibold text-muted-foreground transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit("0")}
              disabled={verifying}
              className="h-11 rounded-xl border border-border bg-muted/30 hover:bg-muted text-sm font-bold text-foreground transition-colors active:scale-95"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              disabled={verifying}
              aria-label="Backspace"
              className="h-11 rounded-xl border border-border bg-muted/20 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <Delete className="h-4 w-4" />
            </button>
          </div>

          <Button
            type="submit"
            className="w-full gap-2 h-10"
            disabled={pin.length < 4 || verifying}
          >
            {verifying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Unlock className="h-4 w-4" />
            )}
            <span>{verifying ? "Verifying..." : "Unlock Vault"}</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}

interface VaultPinSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasPin: boolean;
  onUpdated: (state: { hasPin: boolean; unlocked: boolean; remainingSeconds: number }) => void;
}

export function VaultPinSettingsDialog({
  open,
  onOpenChange,
  hasPin,
  onUpdated,
}: VaultPinSettingsDialogProps) {
  const { toast } = useToast();
  const [mode, setMode] = useState<"set" | "remove">("set");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode("set");
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "remove") {
      setSaving(true);
      try {
        const res = await removeVaultPinAction(currentPin);
        toast({ title: "Vault PIN removed", type: "info" });
        onUpdated(res);
        onOpenChange(false);
      } catch (err: any) {
        setError(err.message || "Failed to remove PIN");
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!/^\d{4,6}$/.test(newPin)) {
      setError("New PIN must be 4 to 6 numeric digits.");
      return;
    }
    if (newPin !== confirmPin) {
      setError("PINs do not match.");
      return;
    }

    setSaving(true);
    try {
      const res = await setVaultPinAction(newPin, hasPin ? currentPin : undefined);
      toast({
        title: hasPin ? "Vault PIN updated" : "Vault PIN enabled",
        description: "Your Credentials Vault auto-locks every 5 minutes.",
        type: "success",
      });
      onUpdated(res);
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save PIN");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-md">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          {hasPin ? "Manage Vault PIN" : "Enable Vault PIN Lock"}
        </DialogTitle>
        <DialogDescription className="flex items-center gap-1.5 text-emerald-500">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>
            PINs are hashed with scrypt on the server and lock your vault after 5 minutes.
          </span>
        </DialogDescription>
      </DialogHeader>

      {hasPin && (
        <div className="flex items-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => {
              setMode("set");
              setError(null);
            }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              mode === "set"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-muted/30 text-muted-foreground border-border"
            }`}
          >
            Change PIN
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("remove");
              setError(null);
            }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              mode === "remove"
                ? "bg-destructive text-destructive-foreground border-destructive"
                : "bg-muted/30 text-muted-foreground border-border"
            }`}
          >
            Remove PIN
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        {hasPin && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Current Vault PIN
            </label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter current 4–6 digit PIN"
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
            />
          </div>
        )}

        {mode === "set" && (
          <>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                New Vault PIN (4–6 digits)
              </label>
              <Input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="e.g. 2002 or 200213"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Confirm New PIN
              </label>
              <Input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Re-enter PIN"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </div>
          </>
        )}

        <DialogFooter className="pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={mode === "remove" ? "destructive" : "default"}
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : mode === "remove"
              ? "Remove Vault PIN"
              : hasPin
              ? "Update PIN"
              : "Enable Vault PIN"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

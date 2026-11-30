"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Shield,
  UserPlus,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";

interface ManagedAccount {
  _id: string;
  userId: string;
  name: string;
  email: string;
  role: "admin" | "user";
  provisionedPassword: string | null;
  createdAt: string;
}

export function AdminAccountManager({ currentUserId }: { currentUserId: string }) {
  const { toast } = useToast();

  const [accounts, setAccounts] = useState<ManagedAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [creating, setCreating] = useState(false);

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<ManagedAccount | null>(null);
  const [resetTarget, setResetTarget] = useState<ManagedAccount | null>(null);
  const [newResetPassword, setNewResetPassword] = useState("");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/users", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setAccounts(json.data || []);
      }
    } catch {
      toast({ title: "Failed to load accounts", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$!";
    let out = "";
    for (let i = 0; i < 12; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setPassword(out);
    setShowCreatePassword(true);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role: "user",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        toast({
          title: "Could not create account",
          description: json.error || "Please check the fields.",
          type: "error",
        });
        return;
      }

      toast({
        title: "Account created",
        description: `${json.data.email} can now sign in to DayFlow.`,
        type: "success",
      });
      setName("");
      setEmail("");
      setPassword("");
      await loadAccounts();
    } catch {
      toast({ title: "Network error", type: "error" });
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget || newResetPassword.length < 6) {
      toast({ title: "Password must be at least 6 characters", type: "error" });
      return;
    }
    try {
      const res = await fetch(`/api/v1/admin/users/${resetTarget.userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newResetPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        toast({ title: "Reset failed", description: json.error, type: "error" });
        return;
      }
      toast({
        title: "Password updated",
        description: `Updated credentials for ${resetTarget.email}.`,
        type: "success",
      });
      setResetTarget(null);
      setNewResetPassword("");
      await loadAccounts();
    } catch {
      toast({ title: "Network error", type: "error" });
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/v1/admin/users/${deleteTarget.userId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        toast({ title: "Delete failed", description: json.error, type: "error" });
        return;
      }
      toast({ title: "Account deleted", type: "info" });
      setDeleteTarget(null);
      await loadAccounts();
    } catch {
      toast({ title: "Network error", type: "error" });
    }
  };

  const copyValue = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      toast({ title: `${label} copied`, type: "success" });
    } catch {
      toast({ title: "Copy failed", type: "error" });
    }
  };

  return (
    <Card className="border-primary/30">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Admin Account Management
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Create member accounts and view/manage their Login ID &amp; Password (Admin only).
            </CardDescription>
          </div>
          <Badge variant="default" className="text-[10px]">
            Admin Access
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Create New User Form */}
        <form
          onSubmit={handleCreateAccount}
          className="p-4 rounded-xl border border-border/70 bg-muted/20 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <UserPlus className="h-3.5 w-3.5 text-primary" />
              Create New Account
            </h4>
            <button
              type="button"
              onClick={generatePassword}
              className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Generate Password
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1 min-w-0">
              <label className="text-[11px] font-medium text-muted-foreground">Full Name</label>
              <Input
                placeholder="Member Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label className="text-[11px] font-medium text-muted-foreground">Login Email ID</label>
              <Input
                type="email"
                placeholder="member@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label className="text-[11px] font-medium text-muted-foreground">Password</label>
              <div className="relative">
                <Input
                  type={showCreatePassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-9"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowCreatePassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Toggle password visibility"
                >
                  {showCreatePassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" className="gap-1.5" disabled={creating}>
              <UserPlus className="h-3.5 w-3.5" />
              <span>{creating ? "Creating..." : "Create Account"}</span>
            </Button>
          </div>
        </form>

        {/* Created Accounts List */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-foreground">
            Saved Accounts &amp; Credentials ({accounts.length})
          </h4>

          {loading ? (
            <div className="h-20 rounded-xl bg-muted/40 animate-pulse" />
          ) : accounts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No accounts found.</p>
          ) : (
            <div className="divide-y divide-border/60 rounded-xl border border-border/70 overflow-hidden">
              {accounts.map((acc) => {
                const isSelf = acc.userId === currentUserId;
                const isRevealed = !!revealedIds[acc.userId];
                const hasPass = Boolean(acc.provisionedPassword);

                return (
                  <div
                    key={acc.userId}
                    className="p-3 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-foreground">{acc.name}</span>
                        <Badge
                          variant={acc.role === "admin" ? "default" : "secondary"}
                          className="text-[10px] capitalize"
                        >
                          {acc.role}
                        </Badge>
                        {isSelf && (
                          <span className="text-[10px] text-emerald-500 font-semibold">(You)</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="font-mono text-foreground/90 truncate">{acc.email}</span>
                        <button
                          type="button"
                          onClick={() => copyValue(acc.email, "Login ID")}
                          className="p-0.5 hover:text-primary"
                          title="Copy Login ID"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      {/* Password display & toggle */}
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/50 border border-border/60 font-mono text-[11px]">
                        <span className="text-muted-foreground">Pass:</span>
                        <span className="text-foreground font-semibold">
                          {hasPass
                            ? isRevealed
                              ? acc.provisionedPassword
                              : "••••••••"
                            : "Set via Reset"}
                        </span>
                        {hasPass && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedIds((p) => ({ ...p, [acc.userId]: !p[acc.userId] }))
                              }
                              className="p-0.5 text-muted-foreground hover:text-foreground"
                              title={isRevealed ? "Hide password" : "Show password"}
                            >
                              {isRevealed ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyValue(acc.provisionedPassword || "", "Password")}
                              className="p-0.5 text-muted-foreground hover:text-primary"
                              title="Copy password"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px] gap-1"
                        onClick={() => {
                          setResetTarget(acc);
                          setNewResetPassword("");
                        }}
                      >
                        <KeyRound className="h-3 w-3" />
                        <span>Reset</span>
                      </Button>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(acc)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete account"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>

      {/* Reset Password Inline Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div>
              <h4 className="text-sm font-bold text-foreground">
                Reset Password for {resetTarget.name}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">{resetTarget.email}</p>
            </div>
            <Input
              type="text"
              placeholder="Enter new password (min 6 chars)"
              value={newResetPassword}
              onChange={(e) => setNewResetPassword(e.target.value)}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setResetTarget(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleResetPassword}>
                Save New Password
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete User Account?"
        description={`Are you sure you want to delete "${deleteTarget?.email}"? They will no longer be able to sign in.`}
        confirmLabel="Delete Account"
        onConfirm={handleDeleteAccount}
      />
    </Card>
  );
}

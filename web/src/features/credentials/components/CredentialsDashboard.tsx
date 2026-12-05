"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  Plus,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Pencil,
  Trash2,
  Star,
  Search,
  ShieldCheck,
  ExternalLink,
  Loader2,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { ICredential } from "@/types";
import { CredentialApiClient } from "../services/credential.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useVersionedData } from "@/hooks/useVersionedData";
import { invalidateClientCache, stableClientKey } from "@/lib/swr-cache";
import {
  getVaultPinStatusAction,
  lockVaultAction,
} from "@/app/actions/vault-pin.actions";
import { VaultPinLockScreen, VaultPinSettingsDialog } from "./VaultPinGate";

const CredentialDialog = dynamic(
  () => import("./CredentialDialog").then((m) => m.CredentialDialog),
  { ssr: false }
);

const CATEGORY_TABS = [
  { value: "all", label: "All" },
  { value: "work", label: "Work" },
  { value: "personal", label: "Personal" },
  { value: "banking", label: "Banking" },
  { value: "cloud", label: "Cloud" },
  { value: "social", label: "Social" },
  { value: "shopping", label: "Shopping" },
  { value: "other", label: "Other" },
] as const;

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function CredentialsDashboard() {
  const { toast } = useToast();

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCred, setEditingCred] = useState<ICredential | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ICredential | null>(null);

  // Vault PIN state
  const [vaultChecked, setVaultChecked] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [vaultUnlocked, setVaultUnlocked] = useState(true);
  const [unlockSecondsLeft, setUnlockSecondsLeft] = useState(0);
  const [pinSettingsOpen, setPinSettingsOpen] = useState(false);

  // Revealed passwords stored ephemerally per-card and auto-cleared after 20s
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, string>>({});
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadVaultStatus = useCallback(async () => {
    try {
      const status = await getVaultPinStatusAction();
      setHasPin(status.hasPin);
      setVaultUnlocked(status.unlocked);
      setUnlockSecondsLeft(status.remainingSeconds);
    } catch {
      // Ignore transient status probe error
    } finally {
      setVaultChecked(true);
    }
  }, []);

  useEffect(() => {
    loadVaultStatus();
  }, [loadVaultStatus]);

  // Countdown auto-lock when Vault PIN is enabled
  useEffect(() => {
    if (!hasPin || !vaultUnlocked || unlockSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setUnlockSecondsLeft((prev) => {
        if (prev <= 1) {
          setVaultUnlocked(false);
          setRevealedSecrets({});
          invalidateClientCache("credentials");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [hasPin, vaultUnlocked, unlockSecondsLeft]);

  const queryParams = {
    category: categoryFilter,
    search: debouncedSearch.trim() || undefined,
  };
  const cacheKey = stableClientKey("credentials:list", queryParams);
  const vaultReadyForRead = vaultChecked && (!hasPin || vaultUnlocked);

  const {
    data: credentialsList,
    isLoading: credLoading,
    refresh: loadCredentials,
  } = useVersionedData<ICredential[]>({
    domain: "credentials",
    cacheKey,
    enabled: vaultReadyForRead,
    fetcher: () => CredentialApiClient.list(queryParams),
    onError: (err) => {
      if (String(err.message || "").toLowerCase().includes("locked")) {
        setVaultUnlocked(false);
        setRevealedSecrets({});
      } else {
        toast({
          title: "Error loading credentials",
          description: err.message,
          type: "error",
        });
      }
    },
  });

  const credentials = vaultReadyForRead ? credentialsList ?? [] : [];
  const loading = !vaultChecked || (vaultReadyForRead && credLoading);

  const handleLockNow = async () => {
    await lockVaultAction().catch(() => undefined);
    setVaultUnlocked(false);
    setUnlockSecondsLeft(0);
    setRevealedSecrets({});
    invalidateClientCache("credentials");
    toast({ title: "Vault locked", type: "info" });
  };

  const handleSave = async (payload: Partial<ICredential>) => {
    if (editingCred) {
      await CredentialApiClient.update(editingCred._id, payload);
      setRevealedSecrets((prev) => {
        const next = { ...prev };
        delete next[editingCred._id];
        return next;
      });
      toast({
        title: "Credential updated",
        description: "Encrypted and saved to your DayFlow vault.",
        type: "success",
      });
    } else {
      await CredentialApiClient.create(payload);
      toast({
        title: "Credential saved",
        description: "Encrypted with AES-256-GCM in your vault.",
        type: "success",
      });
    }
    setEditingCred(null);
    await loadCredentials();
  };

  const handleToggleFavorite = async (cred: ICredential) => {
    try {
      await CredentialApiClient.update(cred._id, { isFavorite: !cred.isFavorite });
      toast({
        title: cred.isFavorite ? "Removed from favorites" : "Pinned to favorites",
        type: "info",
      });
      await loadCredentials();
    } catch (err: any) {
      toast({ title: "Update failed", description: err.message, type: "error" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await CredentialApiClient.remove(deleteTarget._id);
      toast({ title: "Credential deleted", type: "info" });
      setDeleteTarget(null);
      await loadCredentials();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  const handleToggleReveal = async (id: string) => {
    if (revealedSecrets[id]) {
      setRevealedSecrets((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }

    setRevealingId(id);
    try {
      const full = await CredentialApiClient.reveal(id);
      if (full.password) {
        setRevealedSecrets((prev) => ({ ...prev, [id]: full.password! }));
        // Auto-hide after 20 seconds for shoulder-surfing protection
        setTimeout(() => {
          setRevealedSecrets((prev) => {
            if (!prev[id]) return prev;
            const next = { ...prev };
            delete next[id];
            return next;
          });
        }, 20000);
      }
    } catch (err: any) {
      toast({ title: "Could not reveal password", description: err.message, type: "error" });
    } finally {
      setRevealingId(null);
    }
  };

  const handleCopyId = async (cred: ICredential) => {
    try {
      await navigator.clipboard.writeText(cred.usernameOrId);
      setCopiedKey(`${cred._id}:id`);
      toast({ title: "Copied ID / Username", type: "success" });
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast({ title: "Copy failed", type: "error" });
    }
  };

  const handleCopyPassword = async (cred: ICredential) => {
    try {
      let secret = revealedSecrets[cred._id];
      if (!secret) {
        const full = await CredentialApiClient.reveal(cred._id);
        secret = full.password || "";
      }
      if (!secret) throw new Error("No password found");
      await navigator.clipboard.writeText(secret);
      setCopiedKey(`${cred._id}:pw`);
      toast({
        title: "Password copied",
        description: "Clipboard updated safely.",
        type: "success",
      });
      setTimeout(() => setCopiedKey(null), 1800);
    } catch (err: any) {
      toast({ title: "Copy failed", description: err.message, type: "error" });
    }
  };

  if (vaultChecked && hasPin && !vaultUnlocked) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Credentials & Password Vault"
          description="Protected by your personal Vault PIN and AES-256-GCM encryption."
        />
        <VaultPinLockScreen
          onUnlocked={(remainingSeconds) => {
            setVaultUnlocked(true);
            setUnlockSecondsLeft(remainingSeconds);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Credentials & Password Vault"
        description="Store platform IDs, passwords, and recovery notes encrypted with AES-256-GCM."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasPin && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={handleLockNow}
                title="Lock Vault immediately"
              >
                <Lock className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Lock ({Math.floor(unlockSecondsLeft / 60)}:
                  {String(unlockSecondsLeft % 60).padStart(2, "0")})
                </span>
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setPinSettingsOpen(true)}
            >
              <ShieldAlert className="h-3.5 w-3.5 text-primary" />
              <span>{hasPin ? "Vault PIN" : "Set Vault PIN"}</span>
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setEditingCred(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Add Credential</span>
            </Button>
          </div>
        }
      />

      {/* Security Banner */}
      <Card className="p-3.5 border-emerald-500/30 bg-emerald-500/5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs">
          <div className="h-7 w-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-foreground">
              Zero-Leak Vault: Passwords Masked & Decrypted On-Demand
            </p>
            <p className="text-[11px] text-muted-foreground">
              Secrets are AES-256-GCM encrypted at rest, excluded from list payloads, and auto-hidden 20s after reveal.
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="text-[10px] border-emerald-500/40 text-emerald-500"
        >
          {credentials.length} Saved
        </Badge>
      </Card>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search by platform, ID, username, or label..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setCategoryFilter(tab.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border shrink-0 ${
                categoryFilter === tab.value
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Credentials Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-48 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : credentials.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No credentials saved"
          description="Save your platform logins, IDs, and passwords securely with AES-256-GCM encryption."
          actionLabel="Add Credential"
          onAction={() => {
            setEditingCred(null);
            setDialogOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {credentials.map((cred) => {
            const revealedPw = revealedSecrets[cred._id];
            const isRevealing = revealingId === cred._id;

            return (
              <Card
                key={cred._id}
                className="p-4 flex flex-col justify-between gap-3.5 border-l-4 hover:shadow-md transition-shadow"
                style={{ borderLeftColor: cred.color || "#6366f1" }}
              >
                <div className="space-y-3">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground truncate">
                          {cred.platform}
                        </h3>
                        {cred.isFavorite && (
                          <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {cred.category}
                        </Badge>
                        {cred.label && (
                          <span className="text-[11px] text-muted-foreground truncate">
                            {cred.label}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSafeHttpUrl(cred.websiteUrl) && (
                      <a
                        href={cred.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-muted transition-colors shrink-0"
                        title="Open login page"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Credential ID / Username */}
                  <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          ID / Username
                        </p>
                        <p className="text-xs font-mono text-foreground truncate">
                          {cred.usernameOrId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyId(cred)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-background transition-colors shrink-0"
                        title="Copy ID / Username"
                      >
                        {copiedKey === `${cred._id}:id` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Password Row */}
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/40">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Password
                        </p>
                        <p className="text-xs font-mono text-foreground truncate">
                          {revealedPw || cred.maskedPassword}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleReveal(cred._id)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
                          title={revealedPw ? "Hide password" : "Reveal password"}
                          disabled={isRevealing}
                        >
                          {isRevealing ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : revealedPw ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyPassword(cred)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
                          title="Copy password"
                        >
                          {copiedKey === `${cred._id}:pw` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {cred.notes && (
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      {cred.notes}
                    </p>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(cred)}
                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md transition-colors ${
                      cred.isFavorite
                        ? "text-amber-500 bg-amber-500/10"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <Star
                      className={`h-3 w-3 ${cred.isFavorite ? "fill-amber-400" : ""}`}
                    />
                    <span>{cred.isFavorite ? "Pinned" : "Pin"}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCred(cred);
                        setDialogOpen(true);
                      }}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      title="Edit credential"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cred)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Delete credential"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <CredentialDialog
        open={dialogOpen}
        onOpenChange={(val: boolean) => {
          setDialogOpen(val);
          if (!val) setEditingCred(null);
        }}
        initialData={editingCred}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Credential"
        description={`Are you sure you want to delete "${deleteTarget?.platform}" (${deleteTarget?.usernameOrId}) from your vault?`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />

      <VaultPinSettingsDialog
        open={pinSettingsOpen}
        onOpenChange={setPinSettingsOpen}
        hasPin={hasPin}
        onUpdated={(state) => {
          setHasPin(state.hasPin);
          setVaultUnlocked(state.unlocked);
          setUnlockSecondsLeft(state.remainingSeconds);
        }}
      />
    </div>
  );
}

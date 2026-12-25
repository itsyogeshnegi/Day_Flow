"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  Gift,
  Plus,
  Sparkles,
  Star,
  Calendar,
  ExternalLink,
  Pencil,
  Trash2,
  Check,
  Search,
  Trophy,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { IWish, IWishSummary, WishType } from "@/types";
import { WishlistApiClient } from "../services/wishlist.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useVersionedData } from "@/hooks/useVersionedData";
import { stableClientKey } from "@/lib/swr-cache";

const WishlistDialog = dynamic(
  () => import("./WishlistDialog").then((m) => m.WishlistDialog),
  { ssr: false }
);

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function formatStartedLabel(dateKey: string): { formatted: string; elapsed: string } {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return { formatted: dateKey, elapsed: "" };
  const startUtc = Date.UTC(y, m - 1, d);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diffDays = Math.floor((todayUtc - startUtc) / (1000 * 60 * 60 * 24));

  const formatted = new Date(startUtc).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  if (diffDays === 0) return { formatted, elapsed: "Started today" };
  if (diffDays > 0) return { formatted, elapsed: `${diffDays}d ago` };
  return { formatted, elapsed: `In ${Math.abs(diffDays)}d` };
}

function WishItemCard({
  wish,
  onToggleAchieved,
  onEdit,
  onDelete,
}: {
  wish: IWish;
  onToggleAchieved: (wish: IWish) => void;
  onEdit: (wish: IWish) => void;
  onDelete: (wish: IWish) => void;
}) {
  const isAchieved = wish.status === "achieved";
  const isBig = wish.type === "big";
  const { formatted, elapsed } = formatStartedLabel(wish.startedDateKey);
  const safeUrl = isSafeHttpUrl(wish.url) ? wish.url : "";

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 transition-all ${
        isAchieved
          ? "bg-emerald-500/5 border-emerald-500/25 opacity-80"
          : isBig
          ? "bg-secondary/50 border-amber-500/25 hover:border-amber-500/50"
          : "bg-secondary/50 border-border hover:border-sky-400/50"
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onToggleAchieved(wish)}
            aria-label={isAchieved ? "Mark wish active" : "Mark wish achieved"}
            aria-pressed={isAchieved}
            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              isAchieved
                ? "bg-emerald-500 border-emerald-500 text-slate-950"
                : "border-muted-foreground/50 hover:border-emerald-400"
            }`}
          >
            {isAchieved && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </button>

          <div className="min-w-0 flex-1">
            <h4
              className={`text-sm font-semibold leading-snug ${
                isAchieved ? "line-through text-muted-foreground" : "text-foreground"
              }`}
            >
              {wish.title}
            </h4>
            {wish.description && (
              <p className="text-xs text-muted-foreground mt-1 whitespace-pre-line line-clamp-3">
                {wish.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(wish)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background/70 transition-colors"
            aria-label={`Edit ${wish.title}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(wish)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            aria-label={`Delete ${wish.title}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Metadata pills */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-background/80 border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">
          <Calendar className="h-3 w-3 text-sky-400" />
          <span>{formatted}</span>
          {elapsed && <span className="text-foreground/70">· {elapsed}</span>}
        </span>

        <Badge
          variant={
            wish.status === "achieved"
              ? "success"
              : wish.status === "saving"
              ? "warning"
              : "secondary"
          }
          className="text-[10px] capitalize"
        >
          {wish.status === "saving" ? "Saving" : wish.status}
        </Badge>

        <Badge
          variant={
            wish.priority === "high"
              ? "urgent"
              : wish.priority === "medium"
              ? "info"
              : "outline"
          }
          className="text-[10px] capitalize"
        >
          {wish.priority}
        </Badge>

        {wish.estimatedCost != null && wish.estimatedCost > 0 && (
          <span className="font-mono text-[11px] font-medium text-foreground/90 tabular-nums">
            ₹{wish.estimatedCost.toLocaleString()}
          </span>
        )}

        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-sky-500 dark:text-sky-400 hover:underline"
          >
            <span>Open Link</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}

export function WishlistDashboard() {
  const { toast } = useToast();

  const [typeFilter, setTypeFilter] = useState<"all" | WishType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "dreaming" | "saving" | "achieved">("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [defaultWishType, setDefaultWishType] = useState<WishType>("big");
  const [editingWish, setEditingWish] = useState<IWish | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IWish | null>(null);

  const queryParams = {
    type: typeFilter,
    status: statusFilter,
    search: debouncedSearch.trim() || undefined,
  };
  const cacheKey = stableClientKey("wishlist:list", queryParams);

  const {
    data: payload,
    isLoading: loading,
    refresh: loadWishes,
  } = useVersionedData<{ wishes: IWish[]; summary: IWishSummary }>({
    domain: "wishlist",
    cacheKey,
    fetcher: () => WishlistApiClient.list(queryParams),
    onError: (err) => {
      toast({
        title: "Failed to load wish list",
        description: err.message,
        type: "error",
      });
    },
  });

  const wishes = payload?.wishes ?? [];
  const summary = payload?.summary;

  const bigWishes = wishes.filter((w) => w.type === "big");
  const smallWishes = wishes.filter((w) => w.type === "small");

  const openAddDialog = (type: WishType) => {
    setEditingWish(null);
    setDefaultWishType(type);
    setDialogOpen(true);
  };

  const handleSave = async (body: Partial<IWish>) => {
    if (editingWish) {
      await WishlistApiClient.update(editingWish._id, body);
      toast({
        title: "Wish updated",
        description: `"${body.title}" saved.`,
        type: "success",
      });
    } else {
      await WishlistApiClient.create(body);
      toast({
        title: body.type === "big" ? "Big Wish added" : "Small Wish added",
        description: `"${body.title}" added to your Wish List.`,
        type: "success",
      });
    }
    setEditingWish(null);
    await loadWishes();
  };

  const handleToggleAchieved = async (wish: IWish) => {
    const nextStatus = wish.status === "achieved" ? "dreaming" : "achieved";
    try {
      await WishlistApiClient.update(wish._id, { status: nextStatus });
      toast({
        title: nextStatus === "achieved" ? "Wish achieved! 🎉" : "Wish moved back to active",
        description: wish.title,
        type: nextStatus === "achieved" ? "success" : "info",
      });
      await loadWishes();
    } catch (err: any) {
      toast({ title: "Update failed", description: err.message, type: "error" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await WishlistApiClient.remove(deleteTarget._id);
      toast({ title: "Wish removed", type: "info" });
      setDeleteTarget(null);
      await loadWishes();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Wish List"
        description="Keep your Big Wishes and Small Wishes together in one place with descriptions, links, and start dates."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 rounded-full"
              onClick={() => openAddDialog("small")}
            >
              <Star className="h-3.5 w-3.5 text-sky-400" />
              <span>Small Wish</span>
            </Button>
            <Button
              size="sm"
              className="gap-1.5 rounded-full px-4"
              onClick={() => openAddDialog("big")}
            >
              <Plus className="h-4 w-4" />
              <span>Big Wish</span>
            </Button>
          </div>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Total Wishes</span>
            <Gift className="h-4 w-4 text-primary" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground tabular-nums">
            {summary?.totalWishes ?? 0}
          </p>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Big Wishes</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="font-display text-2xl font-bold text-amber-500 tabular-nums">
            {summary?.bigWishes ?? 0}
            <span className="text-xs font-normal text-muted-foreground ml-1.5">
              ({summary?.activeBigWishes ?? 0} active)
            </span>
          </p>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Small Wishes</span>
            <Star className="h-4 w-4 text-sky-400" />
          </div>
          <p className="font-display text-2xl font-bold text-sky-400 tabular-nums">
            {summary?.smallWishes ?? 0}
            <span className="text-xs font-normal text-muted-foreground ml-1.5">
              ({summary?.activeSmallWishes ?? 0} active)
            </span>
          </p>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Achieved</span>
            <Trophy className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="font-display text-2xl font-bold text-emerald-500 tabular-nums">
            {summary?.achievedWishes ?? 0}
          </p>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { value: "all", label: "All Wishes" },
              { value: "big", label: "Big Wishes" },
              { value: "small", label: "Small Wishes" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setTypeFilter(tab.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                typeFilter === tab.value
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-full bg-card border border-border self-start sm:self-auto">
            {(["all", "dreaming", "saving", "achieved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors ${
                  statusFilter === st
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative sm:w-60">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search wishes..."
              className="pl-8 h-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Unified Wish List Section: Big Wishes & Small Wishes */}
      {loading && wishes.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 ${
            typeFilter === "all" ? "lg:grid-cols-2" : "max-w-3xl"
          }`}
        >
          {/* Big Wishes Column */}
          {(typeFilter === "all" || typeFilter === "big") && (
            <Card className="p-4 sm:p-5 space-y-4 border-amber-500/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-foreground">
                      Big Wishes
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Major goals, dream purchases &amp; long-term milestones
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-xs gap-1 text-amber-500 hover:text-amber-400"
                  onClick={() => openAddDialog("big")}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              {bigWishes.length === 0 ? (
                <div className="py-8 text-center rounded-xl border border-dashed border-border space-y-2">
                  <p className="text-xs text-muted-foreground">No big wishes added yet.</p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1"
                    onClick={() => openAddDialog("big")}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add your first Big Wish
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {bigWishes.map((wish) => (
                    <WishItemCard
                      key={wish._id}
                      wish={wish}
                      onToggleAchieved={handleToggleAchieved}
                      onEdit={(w) => {
                        setEditingWish(w);
                        setDialogOpen(true);
                      }}
                      onDelete={(w) => setDeleteTarget(w)}
                    />
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Small Wishes Column */}
          {(typeFilter === "all" || typeFilter === "small") && (
            <Card className="p-4 sm:p-5 space-y-4 border-sky-500/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center">
                    <Star className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-foreground">
                      Small Wishes
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Everyday wants, quick upgrades &amp; fun treats
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-xs gap-1 text-sky-400 hover:text-sky-300"
                  onClick={() => openAddDialog("small")}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              {smallWishes.length === 0 ? (
                <div className="py-8 text-center rounded-xl border border-dashed border-border space-y-2">
                  <p className="text-xs text-muted-foreground">No small wishes added yet.</p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1"
                    onClick={() => openAddDialog("small")}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add your first Small Wish
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {smallWishes.map((wish) => (
                    <WishItemCard
                      key={wish._id}
                      wish={wish}
                      onToggleAchieved={handleToggleAchieved}
                      onEdit={(w) => {
                        setEditingWish(w);
                        setDialogOpen(true);
                      }}
                      onDelete={(w) => setDeleteTarget(w)}
                    />
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Add / Edit Wish Modal */}
      <WishlistDialog
        open={dialogOpen}
        onOpenChange={(isOpen: boolean) => {
          setDialogOpen(isOpen);
          if (!isOpen) setEditingWish(null);
        }}
        initialWish={editingWish}
        defaultType={defaultWishType}
        onSave={handleSave}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(isOpen: boolean) => {
          if (!isOpen) setDeleteTarget(null);
        }}
        title="Delete wish?"
        description={`"${deleteTarget?.title}" will be permanently removed from your Wish List.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}

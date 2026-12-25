"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  ShoppingCart,
  Plus,
  Calendar,
  Check,
  Search,
  Pencil,
  Trash2,
  CheckCircle2,
  ListChecks,
  Wallet,
  Eye,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { IShoppingList, IShoppingSummary } from "@/types";
import { ShoppingApiClient } from "../services/shopping.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useVersionedData } from "@/hooks/useVersionedData";
import { stableClientKey } from "@/lib/swr-cache";
import { enqueueOfflineAction, isProbablyOfflineError } from "@/lib/offline-queue";

const ShoppingListDialog = dynamic(
  () => import("./ShoppingListDialog").then((m) => m.ShoppingListDialog),
  { ssr: false }
);
const ShoppingListDetailModal = dynamic(
  () => import("./ShoppingListDetailModal").then((m) => m.ShoppingListDetailModal),
  { ssr: false }
);

const CATEGORY_TABS = [
  { value: "all", label: "All" },
  { value: "groceries", label: "Groceries" },
  { value: "medicines", label: "Medicines" },
  { value: "household", label: "Household" },
  { value: "electronics", label: "Electronics" },
  { value: "personal", label: "Personal" },
  { value: "other", label: "Other" },
] as const;

function formatDateBadge(dateKey: string): string {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  if (dateKey === todayStr) return "Today";
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ShoppingDashboard() {
  const { toast } = useToast();

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed">("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingList, setEditingList] = useState<IShoppingList | null>(null);
  const [openedListId, setOpenedListId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IShoppingList | null>(null);

  const queryParams = {
    category: categoryFilter,
    status: statusFilter,
    search: debouncedSearch.trim() || undefined,
  };
  const cacheKey = stableClientKey("shopping:list", queryParams);

  const {
    data: payload,
    isLoading: loading,
    refresh: loadLists,
  } = useVersionedData<{ lists: IShoppingList[]; summary: IShoppingSummary }>({
    domain: "shopping",
    cacheKey,
    fetcher: () => ShoppingApiClient.list(queryParams),
    onError: (err) => {
      toast({
        title: "Failed to load shopping lists",
        description: err.message,
        type: "error",
      });
    },
  });

  const lists = payload?.lists ?? [];
  const summary = payload?.summary;
  const openedList = lists.find((l) => l._id === openedListId) || null;

  useEffect(() => {
    const handleSynced = () => {
      void loadLists();
    };
    window.addEventListener("dayflow-offline-synced", handleSynced);
    return () => window.removeEventListener("dayflow-offline-synced", handleSynced);
  }, [loadLists]);

  const handleSaveList = async (body: Partial<IShoppingList>) => {
    if (editingList) {
      await ShoppingApiClient.update(editingList._id, body);
      toast({
        title: "Shopping list updated",
        description: `"${body.title}" saved.`,
        type: "success",
      });
    } else {
      await ShoppingApiClient.create(body);
      toast({
        title: "Shopping list created",
        description: `"${body.title}" added with ${body.items?.length ?? 0} item(s).`,
        type: "success",
      });
    }
    setEditingList(null);
    await loadLists();
  };

  const handleToggleItem = async (listId: string, itemId: string, checked: boolean) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueueOfflineAction("shopping:toggleItem", { listId, itemId, checked });
      toast({
        title: "Saved offline",
        description: "Will sync automatically when you're back online.",
        type: "info",
      });
      return;
    }
    try {
      await ShoppingApiClient.toggleItem(listId, itemId, checked);
      await loadLists();
    } catch (err: any) {
      if (isProbablyOfflineError(err)) {
        enqueueOfflineAction("shopping:toggleItem", { listId, itemId, checked });
        toast({
          title: "Saved offline",
          description: "Network unavailable — queued to sync automatically.",
          type: "info",
        });
        return;
      }
      toast({ title: "Update failed", description: err.message, type: "error" });
    }
  };

  const handleAddItem = async (
    listId: string,
    item: { name: string; quantity?: string; estimatedPrice?: number | null }
  ) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueueOfflineAction("shopping:addItem", { listId, ...item });
      toast({
        title: "Item queued offline",
        description: "Will be added automatically when you're back online.",
        type: "info",
      });
      return;
    }
    try {
      await ShoppingApiClient.addItem(listId, item);
      await loadLists();
    } catch (err: any) {
      if (isProbablyOfflineError(err)) {
        enqueueOfflineAction("shopping:addItem", { listId, ...item });
        toast({
          title: "Item queued offline",
          description: "Network unavailable — queued to sync automatically.",
          type: "info",
        });
        return;
      }
      toast({ title: "Add item failed", description: err.message, type: "error" });
    }
  };

  const handleRemoveItem = async (listId: string, itemId: string) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueueOfflineAction("shopping:removeItem", { listId, itemId });
      toast({
        title: "Removal queued offline",
        description: "Will sync automatically when you're back online.",
        type: "info",
      });
      return;
    }
    try {
      await ShoppingApiClient.removeItem(listId, itemId);
      await loadLists();
    } catch (err: any) {
      if (isProbablyOfflineError(err)) {
        enqueueOfflineAction("shopping:removeItem", { listId, itemId });
        toast({
          title: "Removal queued offline",
          description: "Network unavailable — queued to sync automatically.",
          type: "info",
        });
        return;
      }
      toast({ title: "Remove failed", description: err.message, type: "error" });
    }
  };

  const handleDeleteList = async () => {
    if (!deleteTarget) return;
    try {
      await ShoppingApiClient.remove(deleteTarget._id);
      if (openedListId === deleteTarget._id) setOpenedListId(null);
      toast({ title: "Shopping list deleted", type: "info" });
      setDeleteTarget(null);
      await loadLists();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Shopping & Groceries"
        description="Organize shopping lists by date, manage grocery items, and open any list in a modal to check off items."
        actions={
          <Button
            size="sm"
            className="gap-1.5 rounded-full px-4"
            onClick={() => {
              setEditingList(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>New Shopping List</span>
          </Button>
        }
      />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Total Lists</span>
            <ShoppingCart className="h-4 w-4 text-primary" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground tabular-nums">
            {summary?.totalLists ?? 0}
          </p>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Items Bought</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="font-display text-2xl font-bold text-emerald-500 tabular-nums">
            {summary?.checkedItems ?? 0}
            <span className="text-xs font-normal text-muted-foreground ml-1">
              / {summary?.totalItems ?? 0}
            </span>
          </p>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Active Lists</span>
            <ListChecks className="h-4 w-4 text-amber-500" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground tabular-nums">
            {summary?.activeLists ?? 0}
          </p>
        </Card>

        <Card className="p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Est. Spend</span>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground tabular-nums">
            ₹{(summary?.estimatedTotal ?? 0).toLocaleString()}
          </p>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setCategoryFilter(tab.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-full bg-card border border-border self-start sm:self-auto">
            {(["all", "active", "completed"] as const).map((st) => (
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
              placeholder="Search lists or items..."
              className="pl-8 h-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Lists Grid */}
      {loading && lists.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      ) : lists.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No shopping or grocery lists yet"
          description="Create a list with a date name (e.g. Weekly Groceries) and add all your items."
          actionLabel="Create Shopping List"
          onAction={() => {
            setEditingList(null);
            setDialogOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {lists.map((list) => {
            const total = list.items.length;
            const bought = list.items.filter((i) => i.checked).length;
            const pct = total > 0 ? Math.round((bought / total) * 100) : 0;
            const isComplete = total > 0 && bought === total;

            return (
              <Card
                key={list._id}
                className="p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-primary/45 transition-all"
              >
                <div className="space-y-3">
                  {/* Card Header: Name + Date */}
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setOpenedListId(list._id)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <h3 className="font-display text-base font-semibold text-foreground group-hover:text-sky-400 transition-colors truncate">
                        {list.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400">
                          <Calendar className="h-3 w-3" />
                          {formatDateBadge(list.dateKey)}
                        </span>
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {list.category}
                        </Badge>
                        {isComplete && (
                          <Badge variant="success" className="text-[10px]">
                            Completed
                          </Badge>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingList(list);
                          setDialogOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                        aria-label={`Edit ${list.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(list)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        aria-label={`Delete ${list.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        {bought} of {total} items
                      </span>
                      <span className="font-mono tabular-nums">{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Preview of Items */}
                  {list.items.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic py-2">
                      No items added yet.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {list.items.slice(0, 4).map((item) => (
                        <li
                          key={item._id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleItem(list._id, item._id, !item.checked)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left"
                          >
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                item.checked
                                  ? "bg-emerald-500 border-emerald-500 text-slate-950"
                                  : "border-muted-foreground/50 hover:border-sky-400"
                              }`}
                            >
                              {item.checked && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={`truncate ${
                                item.checked
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              {item.name}
                            </span>
                          </button>
                          {item.quantity && (
                            <span className="text-[10px] text-muted-foreground shrink-0">
                              {item.quantity}
                            </span>
                          )}
                        </li>
                      ))}
                      {list.items.length > 4 && (
                        <li className="text-[11px] text-sky-500 dark:text-sky-400 font-medium pl-6">
                          +{list.items.length - 4} more item(s)
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                {/* Open Modal Button */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full h-8 text-xs gap-1.5"
                  onClick={() => setOpenedListId(list._id)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Open List &amp; Items</span>
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Shopping List Modal */}
      <ShoppingListDialog
        open={dialogOpen}
        onOpenChange={(isOpen: boolean) => {
          setDialogOpen(isOpen);
          if (!isOpen) setEditingList(null);
        }}
        initialList={editingList}
        onSave={handleSaveList}
      />

      {/* Open List Detail Modal */}
      <ShoppingListDetailModal
        list={openedList}
        open={!!openedList}
        onOpenChange={(isOpen: boolean) => {
          if (!isOpen) setOpenedListId(null);
        }}
        onToggleItem={handleToggleItem}
        onAddItem={handleAddItem}
        onRemoveItem={handleRemoveItem}
        onEditList={(list: IShoppingList) => {
          setEditingList(list);
          setDialogOpen(true);
        }}
        onDeleteList={(list: IShoppingList) => setDeleteTarget(list)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleteTarget(null);
        }}
        title="Delete shopping list?"
        description={`"${deleteTarget?.title}" and all its items will be permanently removed.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDeleteList}
      />
    </div>
  );
}

"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { IShoppingList } from "@/types";
import { Calendar, Check, Pencil, Plus, ShoppingCart, Trash2 } from "lucide-react";

interface ShoppingListDetailModalProps {
  list: IShoppingList | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleItem: (listId: string, itemId: string, checked: boolean) => Promise<void>;
  onAddItem: (
    listId: string,
    item: { name: string; quantity?: string; estimatedPrice?: number | null }
  ) => Promise<void>;
  onRemoveItem: (listId: string, itemId: string) => Promise<void>;
  onEditList: (list: IShoppingList) => void;
  onDeleteList: (list: IShoppingList) => void;
}

function formatDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ShoppingListDetailModal({
  list,
  open,
  onOpenChange,
  onToggleItem,
  onAddItem,
  onRemoveItem,
  onEditList,
  onDeleteList,
}: ShoppingListDetailModalProps) {
  const [itemName, setItemName] = useState("");
  const [itemQty, setItemQty] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [adding, setAdding] = useState(false);

  if (!list) return null;

  const totalItems = list.items.length;
  const checkedCount = list.items.filter((i) => i.checked).length;
  const progressPct = totalItems > 0 ? Math.round((checkedCount / totalItems) * 100) : 0;
  const estimatedTotal = list.items.reduce(
    (sum, i) => sum + (i.estimatedPrice != null ? Number(i.estimatedPrice) : 0),
    0
  );

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || adding) return;
    setAdding(true);
    try {
      await onAddItem(list._id, {
        name: itemName.trim(),
        quantity: itemQty.trim(),
        estimatedPrice:
          itemPrice.trim() !== "" && !Number.isNaN(Number(itemPrice))
            ? Number(itemPrice)
            : null,
      });
      setItemName("");
      setItemQty("");
      setItemPrice("");
    } finally {
      setAdding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-xl">
      <DialogHeader>
        <div className="flex items-start justify-between gap-3 pr-6">
          <div className="space-y-1 min-w-0">
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              <ShoppingCart className="h-[18px] w-[18px] text-primary shrink-0" />
              <span className="truncate">{list.title}</span>
              <Badge variant="secondary" className="capitalize text-[10px]">
                {list.category}
              </Badge>
            </DialogTitle>
            <DialogDescription className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-medium">
                <Calendar className="h-3.5 w-3.5" />
                {formatDateLabel(list.dateKey)}
              </span>
              <span>·</span>
              <span>
                {checkedCount} / {totalItems} items bought ({progressPct}%)
              </span>
              {estimatedTotal > 0 && (
                <>
                  <span>·</span>
                  <span className="font-mono font-medium text-foreground">
                    Est. ₹{estimatedTotal.toLocaleString()}
                  </span>
                </>
              )}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="space-y-4 mt-4">
        {/* Progress Bar */}
        <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {list.notes && (
          <p className="text-xs text-muted-foreground bg-secondary/40 border border-border rounded-lg px-3 py-2">
            {list.notes}
          </p>
        )}

        {/* Quick Add Item Form inside open modal */}
        <form onSubmit={handleQuickAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <Input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Add item to this list..."
            className="sm:col-span-6 text-xs h-9"
          />
          <Input
            value={itemQty}
            onChange={(e) => setItemQty(e.target.value)}
            placeholder="Qty (e.g. 1 L)"
            className="sm:col-span-2 text-xs h-9"
          />
          <Input
            type="number"
            min="0"
            step="any"
            value={itemPrice}
            onChange={(e) => setItemPrice(e.target.value)}
            placeholder="₹ Price"
            className="sm:col-span-2 text-xs h-9"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!itemName.trim() || adding}
            className="sm:col-span-2 h-9 gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </Button>
        </form>

        {/* Items Checklist */}
        {list.items.length === 0 ? (
          <div className="py-8 text-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
            No items in this list yet. Add your first item above!
          </div>
        ) : (
          <ul className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {list.items.map((item) => (
              <li
                key={item._id}
                className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                  item.checked
                    ? "bg-background/60 border-border/50"
                    : "bg-secondary/50 border-border"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleItem(list._id, item._id, !item.checked)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      item.checked
                        ? "bg-emerald-500 border-emerald-500 text-slate-950"
                        : "border-muted-foreground/50 hover:border-sky-400"
                    }`}
                  >
                    {item.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <span
                    className={`text-sm truncate ${
                      item.checked
                        ? "line-through text-muted-foreground"
                        : "text-foreground font-medium"
                    }`}
                  >
                    {item.name}
                  </span>
                  {item.quantity && (
                    <span className="rounded-full bg-background border border-border px-2 py-0.5 text-[11px] text-muted-foreground shrink-0">
                      {item.quantity}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {item.estimatedPrice != null && (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      ₹{item.estimatedPrice.toLocaleString()}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveItem(list._id, item._id)}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <DialogFooter className="mt-5 flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5"
          onClick={() => {
            onOpenChange(false);
            onDeleteList(list);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Delete List</span>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              onOpenChange(false);
              onEditList(list);
            }}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit List</span>
          </Button>
          <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </DialogFooter>
    </Dialog>
  );
}

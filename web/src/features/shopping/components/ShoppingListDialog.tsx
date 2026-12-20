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
import { Select } from "@/components/ui/select";
import { IShoppingItem, IShoppingList, ShoppingCategory } from "@/types";
import { Plus, Trash2, ShoppingBag, Check } from "lucide-react";

interface ShoppingListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialList?: IShoppingList | null;
  onSave: (payload: Partial<IShoppingList>) => Promise<void>;
}

interface DraftItem {
  _id?: string;
  name: string;
  quantity: string;
  estimatedPrice: string;
  checked: boolean;
}

function getLocalTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function ShoppingListDialog({
  open,
  onOpenChange,
  initialList,
  onSave,
}: ShoppingListDialogProps) {
  const [title, setTitle] = useState("");
  const [dateKey, setDateKey] = useState(getLocalTodayKey);
  const [category, setCategory] = useState<ShoppingCategory>("groceries");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);

  // Quick-add row inputs
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNewItemName("");
    setNewItemQty("");
    setNewItemPrice("");

    if (initialList) {
      setTitle(initialList.title);
      setDateKey(initialList.dateKey);
      setCategory(initialList.category);
      setNotes(initialList.notes || "");
      setItems(
        initialList.items.map((it: IShoppingItem) => ({
          _id: it._id,
          name: it.name,
          quantity: it.quantity || "",
          estimatedPrice: it.estimatedPrice != null ? String(it.estimatedPrice) : "",
          checked: Boolean(it.checked),
        }))
      );
    } else {
      setTitle("");
      setDateKey(getLocalTodayKey());
      setCategory("groceries");
      setNotes("");
      setItems([]);
    }
  }, [open, initialList]);

  const handleAddDraftItem = () => {
    const trimmed = newItemName.trim();
    if (!trimmed) return;
    setItems((prev) => [
      ...prev,
      {
        name: trimmed,
        quantity: newItemQty.trim(),
        estimatedPrice: newItemPrice.trim(),
        checked: false,
      },
    ]);
    setNewItemName("");
    setNewItemQty("");
    setNewItemPrice("");
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleToggleDraftItem = (idx: number) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, checked: !it.checked } : it))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a shopping list name.");
      return;
    }

    // Include any item typed into the quick-add box if the user forgot to click + Add
    const pendingItem: DraftItem[] = newItemName.trim()
      ? [
          {
            name: newItemName.trim(),
            quantity: newItemQty.trim(),
            estimatedPrice: newItemPrice.trim(),
            checked: false,
          },
        ]
      : [];

    const finalItems = [...items, ...pendingItem].map((it) => ({
      ...(it._id ? { _id: it._id } : {}),
      name: it.name.trim(),
      quantity: it.quantity.trim(),
      estimatedPrice:
        it.estimatedPrice.trim() !== "" && !Number.isNaN(Number(it.estimatedPrice))
          ? Number(it.estimatedPrice)
          : null,
      checked: it.checked,
    }));

    setSaving(true);
    setError(null);
    try {
      await onSave({
        title: title.trim(),
        dateKey,
        category,
        notes: notes.trim(),
        items: finalItems as IShoppingItem[],
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || "Failed to save shopping list.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ShoppingBag className="h-[18px] w-[18px] text-primary" />
          <span>{initialList ? "Edit Shopping List" : "New Shopping / Groceries List"}</span>
        </DialogTitle>
        <DialogDescription>
          Give your list a name, pick the shopping date, and add the items you need.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium text-foreground">List Name *</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekly Groceries, Sunday Market, Home Essentials"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Shopping Date *</label>
            <Input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Category</label>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as ShoppingCategory)}
            >
              <option value="groceries">Groceries</option>
              <option value="medicines">Medicines</option>
              <option value="household">Household</option>
              <option value="electronics">Electronics</option>
              <option value="personal">Personal Care</option>
              <option value="other">Other</option>
            </Select>
          </div>
        </div>

        {/* Add Items Section */}
        <div className="space-y-2.5 rounded-xl border border-border bg-secondary/35 p-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground">
              Items ({items.length})
            </label>
            <span className="text-[11px] text-muted-foreground">
              Press + or Enter to add item
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <Input
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddDraftItem();
                }
              }}
              placeholder="Item name (e.g. Milk, Tomatoes)"
              className="sm:col-span-5 text-xs h-9"
            />
            <Input
              value={newItemQty}
              onChange={(e) => setNewItemQty(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddDraftItem();
                }
              }}
              placeholder="Qty (e.g. 2 kg)"
              className="sm:col-span-3 text-xs h-9"
            />
            <Input
              type="number"
              min="0"
              step="any"
              value={newItemPrice}
              onChange={(e) => setNewItemPrice(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddDraftItem();
                }
              }}
              placeholder="₹ Price"
              className="sm:col-span-2 text-xs h-9"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleAddDraftItem}
              className="sm:col-span-2 h-9 gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </Button>
          </div>

          {items.length > 0 && (
            <ul className="max-h-48 overflow-y-auto space-y-1.5 pt-1">
              {items.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-2.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleDraftItem(idx)}
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        item.checked
                          ? "bg-emerald-500 border-emerald-500 text-slate-950"
                          : "border-muted-foreground/50"
                      }`}
                      aria-label="Toggle item"
                    >
                      {item.checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <span
                      className={`truncate ${
                        item.checked ? "line-through text-muted-foreground" : "text-foreground font-medium"
                      }`}
                    >
                      {item.name}
                    </span>
                    {item.quantity && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground shrink-0">
                        {item.quantity}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.estimatedPrice && (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        ₹{item.estimatedPrice}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1 text-muted-foreground hover:text-destructive rounded"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Notes (optional)</label>
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Store name, brand preference, or reminders..."
          />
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
            {saving ? "Saving..." : initialList ? "Save Changes" : "Create Shopping List"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  Plus,
  CreditCard,
  Eye,
  EyeOff,
  Copy,
  Pencil,
  Trash2,
  Star,
  ShieldCheck,
  Search,
  Calendar,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { ISavedCard } from "@/types";
import { CardApiClient } from "../services/card.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useVersionedData } from "@/hooks/useVersionedData";
import { stableClientKey } from "@/lib/swr-cache";

const CardDialog = dynamic(
  () => import("./CardDialog").then((m) => m.CardDialog),
  { ssr: false }
);

function formatGroupedCardNumber(num: string, revealed: boolean): string {
  const clean = num.replace(/\s+/g, "");
  if (!revealed) {
    const last4 = clean.slice(-4);
    return `••••  ••••  ••••  ${last4}`;
  }
  return clean.replace(/(\d{4})(?=\d)/g, "$1  ");
}

export function CardsDashboard() {
  const { toast } = useToast();

  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [revealedCvvIds, setRevealedCvvIds] = useState<Record<string, boolean>>({});

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<ISavedCard | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ISavedCard | null>(null);

  const queryParams = {
    cardType: typeFilter,
    search: debouncedSearch.trim() || undefined,
  };
  const cacheKey = stableClientKey("cards:list", queryParams);

  const {
    data: cardsList,
    isLoading: loading,
    refresh: loadCards,
  } = useVersionedData<ISavedCard[]>({
    domain: "cards",
    cacheKey,
    fetcher: () => CardApiClient.list(queryParams),
    onError: (err) => {
      toast({
        title: "Error loading cards",
        description: err.message,
        type: "error",
      });
    },
  });

  const cards = cardsList ?? [];

  const handleSave = async (payload: Partial<ISavedCard>) => {
    if (editingCard) {
      await CardApiClient.update(editingCard._id, payload);
      toast({
        title: "Card updated",
        description: "Card details updated in your DayFlow vault.",
        type: "success",
      });
    } else {
      await CardApiClient.create(payload);
      toast({
        title: "Card saved",
        description: "Card details securely stored in your vault.",
        type: "success",
      });
    }
    setEditingCard(null);
    await loadCards();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await CardApiClient.remove(deleteTarget._id);
      toast({ title: "Card deleted", type: "info" });
      setDeleteTarget(null);
      await loadCards();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  const handleSetDefault = async (card: ISavedCard) => {
    try {
      await CardApiClient.update(card._id, { isDefault: true });
      toast({
        title: "Primary card updated",
        description: `${card.nickname} is now your default card.`,
        type: "success",
      });
      await loadCards();
    } catch (err: any) {
      toast({ title: "Update failed", description: err.message, type: "error" });
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: `${label} copied`, type: "success" });
    } catch {
      toast({ title: "Copy failed", type: "error" });
    }
  };

  const creditCount = cards.filter((c) => c.cardType === "credit").length;
  const debitCount = cards.filter((c) => c.cardType === "debit").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Cards Vault"
        description="Save and manage your credit, debit, and virtual card details with instant masking and copy controls."
        actions={
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setEditingCard(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Card</span>
          </Button>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Total Saved Cards
            </p>
            <p className="text-2xl font-bold text-foreground mt-0.5">{cards.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <CreditCard className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Credit / Debit Split
            </p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {creditCount} <span className="text-sm font-medium text-muted-foreground">Credit</span> /{" "}
              {debitCount} <span className="text-sm font-medium text-muted-foreground">Debit</span>
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Vault Protection
            </p>
            <p className="text-sm font-semibold text-foreground mt-1">
              Numbers & CVV Masked
            </p>
            <p className="text-[11px] text-muted-foreground">Reveal per-card on demand</p>
          </div>
          <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">
            Active
          </Badge>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search by nickname, bank, cardholder, or last 4 digits..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1">
          {(["all", "credit", "debit", "virtual", "prepaid"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors border shrink-0 ${
                typeFilter === t
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Wallet Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2].map((i) => (
            <Card key={i} className="h-56 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No cards saved yet"
          description="Store your credit, debit, or virtual card details for quick access and linking to subscriptions."
          actionLabel="Save First Card"
          onAction={() => {
            setEditingCard(null);
            setDialogOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {cards.map((card) => {
            const isRevealed = !!revealedIds[card._id];
            const isCvvRevealed = !!revealedCvvIds[card._id];

            return (
              <div key={card._id} className="space-y-2.5">
                {/* Visual Bank Card */}
                <div
                  className="relative rounded-2xl p-4 sm:p-5 text-white shadow-lg overflow-hidden flex flex-col justify-between min-h-[190px] sm:min-h-[205px]"
                  style={{
                    background: `linear-gradient(135deg, ${card.color || "#4F46E5"} 0%, #090d16 100%)`,
                  }}
                >
                  {/* Decorative glow */}
                  <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10 blur-xl pointer-events-none" />

                  {/* Top Row: Bank + Type + Primary Badge */}
                  <div className="flex items-start justify-between gap-2 relative z-10">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                        {card.bankName}
                      </p>
                      <p className="text-sm font-bold text-white flex items-center gap-1.5">
                        {card.nickname}
                        {card.isDefault && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/20 text-[9px] font-bold uppercase">
                            <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                            Primary
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-bold uppercase tracking-wider shrink-0">
                      {card.cardType} • {card.network}
                    </span>
                  </div>

                  {/* Card Number Row */}
                  <div className="my-3 sm:my-4 relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-sm sm:text-lg font-semibold tracking-wide sm:tracking-wider text-white truncate min-w-0">
                        {formatGroupedCardNumber(card.cardNumber, isRevealed)}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({
                              ...prev,
                              [card._id]: !prev[card._id],
                            }))
                          }
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                          title={isRevealed ? "Hide card number" : "Reveal card number"}
                        >
                          {isRevealed ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(card.cardNumber, "Card number")}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                          title="Copy card number"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Cardholder, Expiry, CVV */}
                  <div className="flex items-end justify-between gap-3 relative z-10">
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase tracking-wider text-white/60">
                        Cardholder
                      </p>
                      <p className="text-xs font-bold tracking-wide truncate">
                        {card.cardholderName}
                      </p>
                    </div>

                    <div className="flex items-end gap-4 shrink-0">
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-white/60">
                          Expires
                        </p>
                        <p className="font-mono text-xs font-bold">
                          {card.expiryMonth}/{card.expiryYear.slice(-2)}
                        </p>
                      </div>

                      {card.cvv ? (
                        <div>
                          <p className="text-[9px] uppercase tracking-wider text-white/60">
                            CVV
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedCvvIds((prev) => ({
                                ...prev,
                                [card._id]: !prev[card._id],
                              }))
                            }
                            className="font-mono text-xs font-bold flex items-center gap-1 bg-white/15 px-1.5 py-0.5 rounded hover:bg-white/25 transition-colors"
                            title="Click to toggle CVV"
                          >
                            <span>{isCvvRevealed ? card.cvv : "•••"}</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Card Metadata & Action Bar */}
                <Card className="p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    {card.billingCycleDay && (
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Statement Day: {card.billingCycleDay}th of month
                      </p>
                    )}
                    {card.notes ? (
                      <p className="text-[11px] text-foreground/80 truncate">{card.notes}</p>
                    ) : (
                      !card.billingCycleDay && (
                        <p className="text-[11px] text-muted-foreground">
                          Saved •••• {card.last4}
                        </p>
                      )
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!card.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(card)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-amber-500 hover:bg-muted transition-colors"
                        title="Set as primary card"
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCard(card);
                        setDialogOpen(true);
                      }}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      title="Edit card"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(card)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Delete card"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <CardDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingCard}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Saved Card"
        description={`Are you sure you want to remove "${deleteTarget?.nickname}" (•••• ${deleteTarget?.last4}) from your vault?`}
        confirmLabel="Delete Card"
        onConfirm={handleDelete}
      />
    </div>
  );
}

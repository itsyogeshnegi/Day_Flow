"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ISavedCard, CardNetwork, CardType } from "@/types";
import { CreditCard, ShieldCheck, Camera, CheckCircle2 } from "lucide-react";
import type { ScannedCardData } from "../utils/parseScannedCardText";

const CardCameraScanner = dynamic(
  () => import("./CardCameraScanner").then((m) => m.CardCameraScanner),
  { ssr: false }
);

interface CardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: ISavedCard | null;
  onSave: (payload: Partial<ISavedCard>) => Promise<void>;
}

const CARD_COLORS = [
  { label: "Indigo", hex: "#4F46E5" },
  { label: "Obsidian", hex: "#0F172A" },
  { label: "Emerald", hex: "#059669" },
  { label: "Rose", hex: "#E11D48" },
  { label: "Amber", hex: "#D97706" },
  { label: "Cyan", hex: "#0891B2" },
];

function detectCardNetwork(num: string): CardNetwork {
  const clean = num.replace(/\s+/g, "");
  if (clean.startsWith("4")) return "visa";
  if (/^5[1-5]/.test(clean) || /^2[2-7]/.test(clean)) return "mastercard";
  if (/^3[47]/.test(clean)) return "amex";
  if (/^(60|6521|6522|81|82)/.test(clean)) return "rupay";
  if (/^6(?:011|5)/.test(clean)) return "discover";
  return "other";
}

function formatCardNumberDisplay(num: string): string {
  const clean = num.replace(/\D/g, "").slice(0, 19);
  return clean.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function CardDialog({
  open,
  onOpenChange,
  initialData,
  onSave,
}: CardDialogProps) {
  const [nickname, setNickname] = useState("");
  const [bankName, setBankName] = useState("");
  const [cardholderName, setCardholderName] = useState("");
  const [cardType, setCardType] = useState<CardType>("credit");
  const [network, setNetwork] = useState<CardNetwork>("visa");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryMonth, setExpiryMonth] = useState("01");
  const [expiryYear, setExpiryYear] = useState("29");
  const [cvv, setCvv] = useState("");
  const [billingCycleDay, setBillingCycleDay] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const [color, setColor] = useState("#4F46E5");
  const [isDefault, setIsDefault] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setScannerOpen(false);
      setScanNotice(null);
      if (initialData) {
        setNickname(initialData.nickname);
        setBankName(initialData.bankName);
        setCardholderName(initialData.cardholderName);
        setCardType(initialData.cardType);
        setNetwork(initialData.network);
        setCardNumber(formatCardNumberDisplay(initialData.cardNumber));
        setExpiryMonth(initialData.expiryMonth);
        setExpiryYear(initialData.expiryYear);
        setCvv(initialData.cvv || "");
        setBillingCycleDay(initialData.billingCycleDay ? String(initialData.billingCycleDay) : "");
        setCreditLimit(initialData.creditLimit ? String(initialData.creditLimit) : "");
        setColor(initialData.color || "#4F46E5");
        setIsDefault(!!initialData.isDefault);
        setNotes(initialData.notes || "");
      } else {
        setNickname("");
        setBankName("");
        setCardholderName("");
        setCardType("credit");
        setNetwork("visa");
        setCardNumber("");
        setExpiryMonth("01");
        setExpiryYear("29");
        setCvv("");
        setBillingCycleDay("");
        setCreditLimit("");
        setColor("#4F46E5");
        setIsDefault(false);
        setNotes("");
      }
    }
  }, [open, initialData]);

  const handleNumberChange = (val: string) => {
    const formatted = formatCardNumberDisplay(val);
    setCardNumber(formatted);
    const detected = detectCardNetwork(formatted);
    if (detected !== "other") {
      setNetwork(detected);
    }
  };

  const handleCardScanned = (scanned: ScannedCardData) => {
    if (scanned.cardNumber) {
      handleNumberChange(scanned.cardNumber);
    }
    if (scanned.expiryMonth) {
      setExpiryMonth(scanned.expiryMonth);
    }
    if (scanned.expiryYear) {
      setExpiryYear(scanned.expiryYear);
    }
    if (scanned.cardholderName) {
      setCardholderName(scanned.cardholderName);
    }
    if (scanned.bankName && !bankName.trim()) {
      setBankName(scanned.bankName);
    }
    if (scanned.nickname && !nickname.trim()) {
      setNickname(scanned.nickname);
    }
    if (scanned.network) {
      setNetwork(scanned.network);
    }
    if (scanned.cardType) {
      setCardType(scanned.cardType);
    }
    if (scanned.cvv) {
      setCvv(scanned.cvv);
    }
    setScannerOpen(false);
    setError(null);
    setScanNotice("Card details auto-filled from camera scan. Please review before saving.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanNum = cardNumber.replace(/\s+/g, "");
    if (!/^\d{12,19}$/.test(cleanNum)) {
      setError("Card number must be 12 to 19 digits.");
      return;
    }
    if (!/^(0[1-9]|1[0-2])$/.test(expiryMonth.trim())) {
      setError("Expiry month must be 01-12.");
      return;
    }
    if (!/^(\d{2}|\d{4})$/.test(expiryYear.trim())) {
      setError("Expiry year must be YY or YYYY (e.g. 28 or 2028).");
      return;
    }
    if (cvv.trim() && !/^\d{3,4}$/.test(cvv.trim())) {
      setError("CVV must be 3 or 4 digits.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        nickname: nickname.trim(),
        bankName: bankName.trim(),
        cardholderName: cardholderName.trim().toUpperCase(),
        cardType,
        network,
        cardNumber: cleanNum,
        expiryMonth: expiryMonth.trim(),
        expiryYear: expiryYear.trim(),
        cvv: cvv.trim(),
        billingCycleDay: billingCycleDay ? Number(billingCycleDay) : null,
        creditLimit: creditLimit ? Number(creditLimit) : null,
        color,
        isDefault,
        notes: notes.trim(),
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save card details.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-4xl">
      <DialogHeader className="mb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            {initialData ? "Edit Saved Card" : "Save New Card"}
          </DialogTitle>
          <Button
            type="button"
            variant={scannerOpen ? "secondary" : "outline"}
            size="sm"
            onClick={() => setScannerOpen((prev) => !prev)}
            className="gap-1.5 text-xs h-8"
          >
            <Camera className="h-3.5 w-3.5 text-primary" />
            {scannerOpen ? "Close Camera" : "Scan Card (Camera)"}
          </Button>
        </div>
        <DialogDescription className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          <span>Card numbers & CVV are masked by default in your DayFlow vault.</span>
        </DialogDescription>
      </DialogHeader>

      {scannerOpen && (
        <div className="mb-3">
          <CardCameraScanner
            onScanned={handleCardScanned}
            onClose={() => setScannerOpen(false)}
          />
        </div>
      )}

      {scanNotice && (
        <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{scanNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        {/* Row 1: Identity & Card Number */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Card Nickname <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. HDFC Millennia"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Bank / Issuer <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. HDFC Bank, ICICI"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Cardholder Name <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="NAME ON CARD"
              value={cardholderName}
              onChange={(e) => setCardholderName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Card Number <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="4532 0192 8374 4821"
              value={cardNumber}
              onChange={(e) => handleNumberChange(e.target.value)}
              maxLength={23}
              required
            />
          </div>
        </div>

        {/* Row 2: Expiry, CVV, Type, Network, Billing Day */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Exp Month <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="MM"
              maxLength={2}
              value={expiryMonth}
              onChange={(e) => setExpiryMonth(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">
              Exp Year <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="YY"
              maxLength={4}
              value={expiryYear}
              onChange={(e) => setExpiryYear(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">CVV (Opt.)</label>
            <Input
              type="password"
              placeholder="•••"
              maxLength={4}
              value={cvv}
              onChange={(e) => setCvv(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">Type</label>
            <select
              value={cardType}
              onChange={(e) => setCardType(e.target.value as CardType)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="credit">Credit</option>
              <option value="debit">Debit</option>
              <option value="virtual">Virtual</option>
              <option value="prepaid">Prepaid</option>
            </select>
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">Network</label>
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value as CardNetwork)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="visa">Visa</option>
              <option value="mastercard">Mastercard</option>
              <option value="rupay">RuPay</option>
              <option value="amex">AMEX</option>
              <option value="discover">Discover</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">Bill Day</label>
            <Input
              type="number"
              min={1}
              max={31}
              placeholder="15"
              value={billingCycleDay}
              onChange={(e) => setBillingCycleDay(e.target.value)}
            />
          </div>
        </div>

        {/* Row 3: Limit, Notes, Theme & Primary Toggle */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 items-center">
          <div className="space-y-1 min-w-0">
            <label className="text-xs font-semibold text-foreground">Credit Limit (Opt.)</label>
            <Input
              type="number"
              min={0}
              placeholder="200000"
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
            />
          </div>

          <div className="space-y-1 lg:col-span-2 min-w-0">
            <label className="text-xs font-semibold text-foreground">Notes / Rewards Info</label>
            <Input
              placeholder="e.g. 5% cashback on online spends, airport lounge access..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 lg:pt-5">
            <div className="flex items-center gap-1.5">
              {CARD_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => setColor(c.hex)}
                  className={`h-5 w-5 rounded-full border-2 transition-transform ${
                    color === c.hex ? "border-foreground scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <span className="font-medium text-foreground">Primary</span>
            </label>
          </div>
        </div>

        <DialogFooter className="mt-4 pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update Card" : "Save Card"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

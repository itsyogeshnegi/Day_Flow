"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IFoodEntry, MealType } from "@/types";
import { FitnessApiClient } from "../services/fitness.api";
import { Camera, Upload, Sparkles, Loader2, Utensils, X } from "lucide-react";

interface FoodScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dateKey: string;
  onSaved: (entry: IFoodEntry) => Promise<void> | void;
}

const MEAL_TYPES: Array<{ value: MealType; label: string }> = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
];

async function compressImageToBase64(
  fileOrBlob: Blob
): Promise<{ base64: string; dataUrl: string; mimeType: "image/jpeg" }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected image"));
    reader.readAsDataURL(fileOrBlob);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Invalid image file"));
    el.src = dataUrl;
  });

  const maxSide = 1024;
  let { width, height } = img;
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width);
      width = maxSide;
    } else {
      width = Math.round((width * maxSide) / height);
      height = maxSide;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const rawBase64 = dataUrl.split(",")[1] || "";
    return { base64: rawBase64, dataUrl, mimeType: "image/jpeg" };
  }
  ctx.drawImage(img, 0, 0, width, height);
  const compressedUrl = canvas.toDataURL("image/jpeg", 0.82);
  return {
    base64: compressedUrl.split(",")[1] || "",
    dataUrl: compressedUrl,
    mimeType: "image/jpeg",
  };
}

export function FoodScannerDialog({
  open,
  onOpenChange,
  dateKey,
  onSaved,
}: FoodScannerDialogProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [autoSaveAfterScan, setAutoSaveAfterScan] = useState(true);

  const [foodName, setFoodName] = useState("");
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [portionSize, setPortionSize] = useState("1 serving");
  const [calories, setCalories] = useState("");
  const [proteinGrams, setProteinGrams] = useState("0");
  const [carbsGrams, setCarbsGrams] = useState("0");
  const [fatGrams, setFatGrams] = useState("0");
  const [aiDetected, setAiDetected] = useState(false);
  const [confidenceNote, setConfidenceNote] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLiveCameraOpen(false);
  };

  useEffect(() => {
    if (open) {
      setError(null);
      setPreviewUrl(null);
      setScanning(false);
      setFoodName("");
      setMealType("lunch");
      setPortionSize("1 serving");
      setCalories("");
      setProteinGrams("0");
      setCarbsGrams("0");
      setFatGrams("0");
      setAiDetected(false);
      setConfidenceNote("");
      setNotes("");
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [open]);

  const processAndAnalyzeBlob = async (blob: Blob) => {
    setError(null);
    setScanning(true);
    try {
      const { base64, dataUrl, mimeType } = await compressImageToBase64(blob);
      setPreviewUrl(dataUrl);

      const result = await FitnessApiClient.analyzeFoodPhoto({
        imageBase64: base64,
        mimeType,
        mealHint: mealType,
      });

      setFoodName(result.foodName);
      setMealType(result.mealType || mealType);
      setPortionSize(result.portionSize || "1 serving");
      setCalories(String(result.calories));
      setProteinGrams(String(result.proteinGrams));
      setCarbsGrams(String(result.carbsGrams));
      setFatGrams(String(result.fatGrams));
      setAiDetected(true);
      setConfidenceNote(result.confidenceNote || "");

      if (autoSaveAfterScan && result.foodName && result.calories >= 0) {
        setSaving(true);
        const created = await FitnessApiClient.createFood({
          dateKey,
          mealType: result.mealType || mealType,
          foodName: result.foodName,
          portionSize: result.portionSize || "1 serving",
          calories: result.calories,
          proteinGrams: result.proteinGrams,
          carbsGrams: result.carbsGrams,
          fatGrams: result.fatGrams,
          aiDetected: true,
          confidenceNote: result.confidenceNote || "",
          notes: notes.trim(),
        });
        await onSaved(created);
        onOpenChange(false);
      }
    } catch (err: any) {
      setError(err.message || "Failed to analyze food photo.");
    } finally {
      setScanning(false);
      setSaving(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await processAndAnalyzeBlob(file);
  };

  const handleStartLiveCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setLiveCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 60);
    } catch {
      cameraInputRef.current?.click();
    }
  };

  const handleSnapLiveFrame = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 540;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCamera();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85)
    );
    if (blob) {
      await processAndAnalyzeBlob(blob);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!foodName.trim()) {
      setError("Food name is required.");
      return;
    }
    const cal = Number(calories);
    if (isNaN(cal) || cal < 0) {
      setError("Please enter valid calories.");
      return;
    }

    setSaving(true);
    try {
      const created = await FitnessApiClient.createFood({
        dateKey,
        mealType,
        foodName: foodName.trim(),
        portionSize: portionSize.trim() || "1 serving",
        calories: Math.round(cal),
        proteinGrams: Number(proteinGrams || 0),
        carbsGrams: Number(carbsGrams || 0),
        fatGrams: Number(fatGrams || 0),
        aiDetected,
        confidenceNote,
        notes: notes.trim(),
      });
      await onSaved(created);
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to save food log.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-2xl">
      <DialogHeader className="mb-3">
        <DialogTitle className="flex items-center gap-2">
          <Utensils className="h-4 w-4 text-primary" />
          Scan Food Photo or Log Meal
        </DialogTitle>
        <DialogDescription>
          Click a photo or upload a meal image — Google Gemini scans the food and fills calories & macros automatically.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3.5">
        {error && (
          <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        {/* Camera / Upload Box */}
        <div className="p-3.5 rounded-xl border border-primary/25 bg-primary/5 space-y-3">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileChange}
          />
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                className="gap-1.5"
                onClick={handleStartLiveCamera}
                disabled={scanning || saving}
              >
                <Camera className="h-4 w-4" />
                <span>Click Photo</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => uploadInputRef.current?.click()}
                disabled={scanning || saving}
              >
                <Upload className="h-4 w-4" />
                <span>Upload Photo</span>
              </Button>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSaveAfterScan}
                onChange={(e) => setAutoSaveAfterScan(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <span className="font-medium text-foreground">Auto-save after AI scan</span>
            </label>
          </div>

          {liveCameraOpen && (
            <div className="relative rounded-xl overflow-hidden border border-border bg-black">
              <video ref={videoRef} playsInline muted className="w-full max-h-64 object-cover" />
              <div className="p-2 flex items-center justify-between bg-background/90">
                <Button type="button" size="sm" variant="ghost" onClick={stopCamera}>
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleSnapLiveFrame} className="gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Snap & Scan Calories
                </Button>
              </div>
            </div>
          )}

          {scanning && (
            <div className="flex items-center gap-2 text-xs font-semibold text-primary py-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Google Gemini is scanning your food photo & estimating calories...</span>
            </div>
          )}

          {previewUrl && !liveCameraOpen && (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Scanned meal preview"
                className="h-16 w-16 rounded-lg object-cover border border-border shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {aiDetected ? "Gemini AI Extracted Nutrition" : "Photo ready"}
                </p>
                {confidenceNote && (
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                    {confidenceNote}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Form (auto-filled by Gemini or manual entry) */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 sm:col-span-2 min-w-0">
              <label className="block text-xs font-semibold text-foreground">
                Food / Meal Name <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="e.g. Paneer Bhurji + 2 Roti"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-xs font-semibold text-foreground">Meal Type</label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {MEAL_TYPES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="space-y-1.5 col-span-2 sm:col-span-2 min-w-0">
              <label className="block text-xs font-semibold text-foreground">Portion Size</label>
              <Input
                placeholder="1 plate (~300g)"
                value={portionSize}
                onChange={(e) => setPortionSize(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-xs font-semibold text-foreground">
                Calories <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                min="0"
                placeholder="450"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-xs font-semibold text-foreground">Protein (g)</label>
              <Input
                type="number"
                min="0"
                value={proteinGrams}
                onChange={(e) => setProteinGrams(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="block text-xs font-semibold text-foreground">Carbs (g)</label>
              <Input
                type="number"
                min="0"
                value={carbsGrams}
                onChange={(e) => setCarbsGrams(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 min-w-0">
              <label className="block text-xs font-semibold text-foreground">Fat (g)</label>
              <Input
                type="number"
                min="0"
                value={fatGrams}
                onChange={(e) => setFatGrams(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2 min-w-0">
              <label className="block text-xs font-semibold text-foreground">Notes (Opt.)</label>
              <Input
                placeholder="Home cooked, extra ghee, post-run meal..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || scanning}>
              {saving ? "Saving..." : "Save Food Entry"}
            </Button>
          </DialogFooter>
        </form>
      </div>
    </Dialog>
  );
}

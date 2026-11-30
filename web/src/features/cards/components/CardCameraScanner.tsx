"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Camera, Upload, X, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseScannedCardText, ScannedCardData } from "../utils/parseScannedCardText";

interface CardCameraScannerProps {
  onScanned: (data: ScannedCardData) => void;
  onClose: () => void;
}

function enhanceCanvasForOcr(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const contrast = 1.35;
  const intercept = 128 * (1 - contrast);

  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const adj = Math.max(0, Math.min(255, gray * contrast + intercept));
    d[i] = adj;
    d[i + 1] = adj;
    d[i + 2] = adj;
  }
  ctx.putImageData(imgData, 0, 0);
}

export function CardCameraScanner({ onScanned, onClose }: CardCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [statusText, setStatusText] = useState<string>("");

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    setCameraError(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Live camera is unavailable in this browser. Use Take Photo / Upload below.");
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        // Fallback to any available camera (e.g. desktop webcam)
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraReady(true);
    } catch {
      setCameraError(
        "Camera permission denied or unavailable. You can still use Take Photo / Upload Image below."
      );
    }
  }, [stopStream]);

  useEffect(() => {
    startCamera();
    return () => {
      stopStream();
    };
  }, [startCamera, stopStream]);

  const runOcrOnCanvas = async (canvas: HTMLCanvasElement) => {
    setScanning(true);
    setStatusText("Loading on-device OCR engine...");
    try {
      enhanceCanvasForOcr(canvas);
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setStatusText(`Scanning card... ${Math.round(m.progress * 100)}%`);
          }
        },
      });

      const {
        data: { text },
      } = await worker.recognize(canvas);
      await worker.terminate();

      const parsed = parseScannedCardText(text);
      if (
        !parsed.cardNumber &&
        !parsed.expiryMonth &&
        !parsed.cardholderName &&
        !parsed.bankName
      ) {
        setCameraError(
          "Could not clearly read card details. Hold the card steady in good light and try again."
        );
        return;
      }

      stopStream();
      onScanned(parsed);
    } catch {
      setCameraError("OCR scan failed. Please try again with clearer lighting.");
    } finally {
      setScanning(false);
      setStatusText("");
    }
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement("canvas");
    // Crop central card region for cleaner OCR
    const cropW = Math.round(video.videoWidth * 0.88);
    const cropH = Math.round(Math.min(video.videoHeight * 0.85, cropW / 1.586));
    const sx = Math.round((video.videoWidth - cropW) / 2);
    const sy = Math.round((video.videoHeight - cropH) / 2);

    canvas.width = cropW;
    canvas.height = cropH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
    await runOcrOnCanvas(canvas);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = async () => {
      try {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          await runOcrOnCanvas(canvas);
        }
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setCameraError("Could not load selected image.");
    };
    img.src = url;
  };

  return (
    <div className="rounded-xl border border-primary/30 bg-muted/30 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-primary" />
          <span className="text-xs font-bold text-foreground">
            Scan Card with Camera
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            stopStream();
            onClose();
          }}
          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
          aria-label="Close camera scanner"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Live Video Viewfinder */}
      <div className="relative w-full overflow-hidden rounded-xl bg-black/90 aspect-[16/10] sm:aspect-[16/9] max-h-64 flex items-center justify-center border border-border/80">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`w-full h-full object-cover ${cameraReady ? "opacity-100" : "opacity-0"}`}
        />

        {/* Card Alignment Frame */}
        {cameraReady && !scanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="w-[86%] max-w-sm aspect-[1.586/1] rounded-xl border-2 border-dashed border-primary/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-end justify-center pb-2">
              <span className="text-[10px] font-semibold text-white/90 bg-black/60 px-2 py-0.5 rounded-full">
                Align card inside frame
              </span>
            </div>
          </div>
        )}

        {!cameraReady && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span>Starting camera...</span>
          </div>
        )}

        {scanning && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-xs text-white font-medium">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span>{statusText || "Scanning card..."}</span>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-400 font-medium">
          {cameraError}
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={handleCaptureFrame}
          disabled={!cameraReady || scanning}
          className="flex-1 min-w-[140px] gap-1.5 text-xs"
        >
          <Camera className="h-3.5 w-3.5" />
          {scanning ? "Scanning..." : "Capture & Auto-Fill"}
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={scanning}
          onClick={() => fileInputRef.current?.click()}
          className="gap-1.5 text-xs"
        >
          <Upload className="h-3.5 w-3.5" />
          Take Photo / Upload
        </Button>

        {cameraError && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={startCamera}
            disabled={scanning}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        )}
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
        <span>100% on-device OCR — your card photo is processed locally and never uploaded.</span>
      </p>
    </div>
  );
}

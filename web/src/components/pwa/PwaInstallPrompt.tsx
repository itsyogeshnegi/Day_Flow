"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Download, Share, PlusSquare, X, Smartphone, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "dayflow_pwa_dismissed_at";
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectPlatform(): { isMobile: boolean; isIos: boolean } {
  if (typeof navigator === "undefined") return { isMobile: false, isIos: false };
  const ua = navigator.userAgent || "";
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isMobile =
    isIos ||
    /Android|webOS|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua) ||
    (typeof window !== "undefined" && window.innerWidth < 768);
  return { isMobile, isIos };
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showManualSteps, setShowManualSteps] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installed, setInstalled] = useState(false);

  const wasRecentlyDismissed = useCallback((): boolean => {
    try {
      const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
      if (!raw) return false;
      const ts = Number(raw);
      return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register Service Worker for PWA installability
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => undefined);
    }

    if (isStandaloneMode()) {
      setInstalled(true);
      return;
    }

    const { isMobile, isIos: iosDevice } = detectPlatform();
    setIsIos(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!wasRecentlyDismissed()) {
        setVisible(true);
      }
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    // Automatically show popup when opened in a mobile browser (iOS Safari or Android fallback)
    let mobileTimer: ReturnType<typeof setTimeout> | undefined;
    if (isMobile && !wasRecentlyDismissed()) {
      mobileTimer = setTimeout(() => {
        if (!isStandaloneMode()) {
          setVisible(true);
        }
      }, 1200);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (mobileTimer) clearTimeout(mobileTimer);
    };
  }, [wasRecentlyDismissed]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      setShowManualSteps((prev) => !prev);
      return;
    }

    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
        setVisible(false);
      }
      setDeferredPrompt(null);
    } catch {
      setShowManualSteps(true);
    } finally {
      setInstalling(false);
    }
  };

  if (installed || !visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Install DayFlow App"
      className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[390px] z-50 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-card/95 backdrop-blur-xl shadow-2xl shadow-black/30 p-4">
        {/* Subtle top accent bar */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-red-500 to-rose-600" />

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="absolute top-3 right-3 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          <div className="h-12 w-12 rounded-xl overflow-hidden border border-rose-500/30 shadow-md shadow-rose-500/15 shrink-0 bg-[#090d16]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png"
              alt="DayFlow Heart Logo"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight">
                Install DayFlow App
              </h3>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-500">
                <Smartphone className="h-2.5 w-2.5" />
                PWA
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Add DayFlow to your home screen for a fast, full-screen app experience.
            </p>
          </div>
        </div>

        {/* iOS Safari instructions */}
        {isIos ? (
          <div className="mt-3.5 rounded-xl border border-border/80 bg-muted/40 p-3 space-y-2 text-xs text-foreground">
            <p className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
              Install on iPhone / iPad
            </p>
            <div className="flex items-center gap-2">
              <Share className="h-4 w-4 text-rose-500 shrink-0" />
              <span>
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar
              </span>
            </div>
            <div className="flex items-center gap-2">
              <PlusSquare className="h-4 w-4 text-rose-500 shrink-0" />
              <span>
                2. Scroll down and tap <strong>Add to Home Screen</strong>
              </span>
            </div>
            <div className="pt-1 flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDismiss}
                className="h-8 text-xs"
              >
                Got it
              </Button>
            </div>
          </div>
        ) : (
          <>
            {showManualSteps && !deferredPrompt && (
              <div className="mt-3 rounded-xl border border-border/80 bg-muted/40 p-2.5 text-xs text-muted-foreground flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  Tap your browser menu (<strong className="text-foreground">⋮</strong>) and select{" "}
                  <strong className="text-foreground">Install app</strong> or{" "}
                  <strong className="text-foreground">Add to Home screen</strong>.
                </span>
              </div>
            )}

            <div className="mt-3.5 flex items-center gap-2">
              <Button
                type="button"
                onClick={handleInstallClick}
                disabled={installing}
                className="flex-1 h-10 sm:h-9 gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-md shadow-rose-600/20"
              >
                <Download className="h-4 w-4" />
                {installing
                  ? "Installing..."
                  : deferredPrompt
                  ? "Download & Install"
                  : showManualSteps
                  ? "Hide Steps"
                  : "Install App"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={handleDismiss}
                className="h-10 sm:h-9 px-3 text-xs text-muted-foreground"
              >
                Not now
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

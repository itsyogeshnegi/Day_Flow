"use client";

import React, { useState, useEffect, useCallback } from "react";
import { BellRing, CheckCircle2, Loader2, Send, Smartphone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushNotificationsCard() {
  const { toast } = useToast();

  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [configured, setConfigured] = useState(true);
  const [publicKey, setPublicKey] = useState("");
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [deviceCount, setDeviceCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);

  const syncStatus = useCallback(async () => {
    setLoading(true);
    try {
      const hasPush =
        typeof window !== "undefined" &&
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      setSupported(hasPush);
      if (hasPush) {
        setPermission(Notification.permission);
      }

      const res = await fetch("/api/v1/push/subscribe", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const data = json.data || {};
        setConfigured(Boolean(data.configured));
        setPublicKey(data.publicKey || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "");
        setDeviceCount(data.deviceCount || 0);
      }

      if (hasPush) {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        setDeviceSubscribed(Boolean(existing));
      }
    } catch {
      // Ignore transient probe errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncStatus();
  }, [syncStatus]);

  const handleEnablePush = async () => {
    if (!supported) return;
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        toast({
          title: "Permission blocked",
          description: "Allow notifications in your browser/phone settings and retry.",
          type: "error",
        });
        return;
      }

      const vapidKey = publicKey || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
      if (!vapidKey) {
        toast({
          title: "Push server not configured",
          description: "Add VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to server env vars.",
          type: "error",
        });
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      const json = sub.toJSON();
      const saveRes = await fetch("/api/v1/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });

      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        throw new Error(err.error || "Could not save push subscription");
      }

      setDeviceSubscribed(true);
      await syncStatus();
      toast({
        title: "Phone Push Enabled",
        description: "You will receive lock-screen reminders even when DayFlow is closed.",
        type: "success",
      });
    } catch (err: any) {
      toast({
        title: "Push setup failed",
        description: err.message || "Could not subscribe this device.",
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisablePush = async () => {
    if (!supported) return;
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/v1/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setDeviceSubscribed(false);
      await syncStatus();
      toast({ title: "Push disabled on this device", type: "info" });
    } catch (err: any) {
      toast({ title: "Disable failed", description: err.message, type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/v1/push/test", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Test notification failed");
      }
      toast({
        title: "Test notification sent!",
        description: "Check your phone/desktop notification tray.",
        type: "success",
      });
    } catch (err: any) {
      toast({ title: "Test failed", description: err.message, type: "error" });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-border/80 bg-muted/20 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Smartphone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs font-bold text-foreground">
                Phone Lock-Screen Push Notifications (PWA)
              </p>
              {deviceSubscribed ? (
                <Badge variant="success" className="text-[10px]">
                  Active on this device
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">
                  {deviceCount > 0 ? `${deviceCount} other device(s)` : "Off"}
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Receive EMI due alerts, interview reminders, and task notifications even when DayFlow is closed. On iPhone/iPad, install to Home Screen first.
            </p>
          </div>
        </div>
      </div>

      {!loading && !supported && (
        <p className="text-[11px] text-amber-500">
          Push notifications require a modern browser / installed PWA over HTTPS or localhost.
        </p>
      )}

      {!loading && supported && !configured && (
        <p className="text-[11px] text-amber-500">
          Server VAPID keys missing (`VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`). Add them in environment variables.
        </p>
      )}

      {!loading && supported && permission === "denied" && (
        <p className="text-[11px] text-destructive">
          Notifications are blocked in your browser site settings. Re-enable permission there first.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!deviceSubscribed ? (
          <Button
            type="button"
            size="sm"
            onClick={handleEnablePush}
            disabled={loading || busy || !supported || !configured}
            className="gap-1.5 text-xs"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BellRing className="h-3.5 w-3.5" />
            )}
            <span>{busy ? "Enabling..." : "Enable Phone Push"}</span>
          </Button>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleSendTest}
              disabled={testing || busy}
              className="gap-1.5 text-xs"
            >
              {testing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5 text-primary" />
              )}
              <span>{testing ? "Sending..." : "Send Test Push"}</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleDisablePush}
              disabled={busy}
              className="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Disable on this device</span>
            </Button>
          </>
        )}

        {deviceSubscribed && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-500 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Synced ({deviceCount} device{deviceCount === 1 ? "" : "s"})
          </span>
        )}
      </div>
    </div>
  );
}

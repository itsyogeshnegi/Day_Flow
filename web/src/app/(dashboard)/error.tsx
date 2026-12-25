"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(
      JSON.stringify({
        level: "error",
        scope: "dashboard-error-boundary",
        message: error.message,
        digest: error.digest,
        timestamp: new Date().toISOString(),
      })
    );
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8 text-center space-y-4">
        <div className="h-12 w-12 rounded-xl bg-destructive/15 text-destructive flex items-center justify-center mx-auto">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Something went wrong
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This view hit an unexpected error. Your saved data is safe — try reloading this section.
          </p>
          {error.digest && (
            <p className="font-mono text-[10px] text-muted-foreground/80 pt-1">
              Ref: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button size="sm" onClick={reset} className="gap-1.5 rounded-full">
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </Button>
          <Link href="/today">
            <Button size="sm" variant="outline" className="gap-1.5 rounded-full">
              <Home className="h-3.5 w-3.5" />
              <span>Go to Today</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

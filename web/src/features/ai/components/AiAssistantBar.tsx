"use client";

import React, { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Sparkles,
  Wand2,
  Check,
  X,
  Loader2,
  AlertCircle,
  BrainCircuit,
  Bell,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import {
  getAiStatusAction,
  parseQuickAddWithAiAction,
  createParsedItemWithAiAction,
  generateTodayBriefingAction,
} from "@/app/actions/ai.actions";
import type {
  DailyBriefingResult,
  ParsedAiQuickAdd,
} from "@/server/services/gemini.service";
import { invalidateClientCache } from "@/lib/swr-cache";

function getLocalTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AiAssistantBar() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [configured, setConfigured] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<ParsedAiQuickAdd | null>(null);

  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefing, setBriefing] = useState<DailyBriefingResult | null>(null);

  useEffect(() => {
    let active = true;
    getAiStatusAction()
      .then((res) => {
        if (active) setConfigured(res.configured);
      })
      .catch(() => {
        if (active) setConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || parsing) return;

    setParsing(true);
    setParsedPreview(null);
    try {
      const res = await parseQuickAddWithAiAction(prompt, getLocalTodayKey());
      if (!res.configured) {
        setConfigured(false);
        toast({
          title: "Gemini API Key missing",
          description: "Add GEMINI_API_KEY to web/.env.local and restart the dev server.",
          type: "info",
        });
        return;
      }
      setParsedPreview(res.parsed);
    } catch (err: any) {
      toast({
        title: "Could not parse command",
        description: err.message || "Try phrasing with a clearer date or item.",
        type: "error",
      });
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!parsedPreview || saving) return;
    setSaving(true);
    try {
      const res = await createParsedItemWithAiAction(parsedPreview);
      toast({
        title: `Added ${res.entityType.toUpperCase()}`,
        description: "Created via Gemini AI and synced to your workspace.",
        type: "success",
      });
      setParsedPreview(null);
      setPrompt("");
      if (res.entityType === "interview") {
        invalidateClientCache("interviews");
      } else if (res.entityType === "emi" || res.entityType === "subscription") {
        invalidateClientCache("subscriptions");
      } else {
        invalidateClientCache("tasks");
      }
      await queryClient.invalidateQueries({ queryKey: ["today", "dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
    } catch (err: any) {
      toast({
        title: "Save failed",
        description: err.message || "Could not save parsed item.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateBriefing = async () => {
    if (briefingLoading) return;
    setBriefingLoading(true);
    try {
      const res = await generateTodayBriefingAction();
      if (!res.configured) {
        setConfigured(false);
        toast({
          title: "Gemini API Key missing",
          description: "Add GEMINI_API_KEY to web/.env.local and restart the dev server.",
          type: "info",
        });
        return;
      }
      setBriefing(res.briefing);
    } catch (err: any) {
      toast({
        title: "Failed to generate briefing",
        description: err.message,
        type: "error",
      });
    } finally {
      setBriefingLoading(false);
    }
  };

  return (
    <Card className="p-3.5 sm:p-4 border-primary/25 bg-gradient-to-r from-primary/5 via-background to-indigo-500/5 space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-8 w-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-foreground">Gemini AI Assistant</span>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-primary/30 text-primary">
                Local
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Add tasks, interviews, subscriptions, or EMIs in plain English
            </p>
          </div>
        </div>

        <form onSubmit={handleParse} className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g. "Google Round 2 System Design tomorrow 4 PM" or "Pay iPhone EMI 5500 monthly 12 months"'
            className="text-xs flex-1 min-w-0"
            disabled={parsing || configured === false}
          />
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="submit"
              size="sm"
              className="gap-1.5 flex-1 sm:flex-initial"
              disabled={parsing || !prompt.trim() || configured === false}
            >
              {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
              <span>{parsing ? "Parsing..." : "AI Add"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5 flex-1 sm:flex-initial"
              onClick={handleGenerateBriefing}
              disabled={briefingLoading || configured === false}
            >
              {briefingLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BrainCircuit className="h-3.5 w-3.5 text-primary" />
              )}
              <span>{briefingLoading ? "Thinking..." : "Daily Briefing"}</span>
            </Button>
          </div>
        </form>
      </div>

      {configured === false && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-500">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Gemini AI is installed and ready — add{" "}
            <code className="font-mono font-semibold">GEMINI_API_KEY=your_key</code> to{" "}
            <code className="font-mono font-semibold">web/.env.local</code> and restart the local
            server to activate AI Add, Daily Briefing, and Interview Prep.
          </span>
        </div>
      )}

      {/* Parsed Preview Card */}
      {parsedPreview && (
        <div className="p-3 rounded-xl border border-primary/30 bg-background/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="text-[10px] uppercase">{parsedPreview.entityType}</Badge>
              <span className="text-xs font-bold text-foreground truncate">
                {parsedPreview.entityType === "task"
                  ? parsedPreview.title
                  : parsedPreview.entityType === "interview"
                  ? `${parsedPreview.companyName} — ${parsedPreview.position}`
                  : parsedPreview.name}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {parsedPreview.entityType === "task" &&
                `Priority: ${parsedPreview.priority} • Category: ${parsedPreview.category} • Due: ${parsedPreview.dueDateKey}`}
              {parsedPreview.entityType === "interview" &&
                `${parsedPreview.roundName} • Date: ${parsedPreview.interviewDateKey}${
                  parsedPreview.interviewTime ? ` at ${parsedPreview.interviewTime}` : ""
                }`}
              {parsedPreview.entityType === "subscription" &&
                `${parsedPreview.currency} ${parsedPreview.amount} / ${parsedPreview.billingCycle} • Next: ${parsedPreview.nextBillingDateKey}`}
              {parsedPreview.entityType === "emi" &&
                `${parsedPreview.currency} ${parsedPreview.amount}/mo • ${parsedPreview.emiPaidInstallments}/${parsedPreview.emiTotalInstallments} paid • Next: ${parsedPreview.nextBillingDateKey}`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2.5 text-xs gap-1"
              onClick={() => setParsedPreview(null)}
              disabled={saving}
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-7 px-3 text-xs gap-1"
              onClick={handleConfirmSave}
              disabled={saving}
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              <span>{saving ? "Saving..." : "Confirm & Save"}</span>
            </Button>
          </div>
        </div>
      )}

      {/* AI Daily Briefing Output */}
      {briefing && (
        <div className="p-3.5 rounded-xl border border-border bg-background/90 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-foreground">{briefing.headline}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{briefing.focusTip}</p>
            </div>
            <button
              type="button"
              onClick={() => setBriefing(null)}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              aria-label="Dismiss briefing"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Top Priorities Today
            </p>
            <ul className="space-y-1">
              {briefing.topPriorities.map((p, idx) => (
                <li key={idx} className="text-xs text-foreground flex items-start gap-2">
                  <span className="text-[10px] font-bold text-primary mt-0.5">{idx + 1}.</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          {briefing.billAlert && (
            <div className="flex items-center gap-1.5 text-[11px] text-amber-500 font-medium pt-1 border-t border-border/50">
              <Bell className="h-3.5 w-3.5 shrink-0" />
              <span>{briefing.billAlert}</span>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

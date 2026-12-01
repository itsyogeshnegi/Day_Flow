"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  Briefcase,
  Plus,
  Calendar,
  Clock,
  Search,
  Pencil,
  Trash2,
  ArrowRight,
  ExternalLink,
  Bell,
  Layers,
  Award,
  Globe,
  UserCheck,
  Video,
  MapPin,
  Phone,
  Sparkles,
  Loader2,
} from "lucide-react";
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { generateInterviewPrepAction } from "@/app/actions/ai.actions";
import type { InterviewPrepResult } from "@/server/services/gemini.service";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { IInterview, IInterviewSummary, InterviewStatus } from "@/types";
import { InterviewApiClient } from "../services/interview.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

const InterviewDialog = dynamic(
  () => import("./InterviewDialog").then((m) => m.InterviewDialog),
  { ssr: false }
);
const NextRoundDialog = dynamic(
  () => import("./NextRoundDialog").then((m) => m.NextRoundDialog),
  { ssr: false }
);

function getDaysUntil(dateKey: string): number {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [y, m, d] = dateKey.split("-").map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

function formatDateKey(dateKey?: string | null): string {
  if (!dateKey) return "—";
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatTime24to12(time?: string): string {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return "";
  const [hh, mm] = time.split(":").map(Number);
  const period = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 || 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${period}`;
}

const STATUS_BADGE: Record<
  InterviewStatus,
  { label: string; className: string }
> = {
  scheduled: {
    label: "Scheduled",
    className: "bg-primary/10 text-primary border-primary/25",
  },
  in_progress: {
    label: "In Progress",
    className: "bg-indigo-500/10 text-indigo-500 border-indigo-500/25",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/25",
  },
  offer: {
    label: "Offer",
    className: "bg-emerald-500/15 text-emerald-500 border-emerald-500/35 font-bold",
  },
  rejected: {
    label: "Rejected",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground border-border",
  },
};

const SOURCE_LABELS: Record<string, string> = {
  portal: "Portal",
  referral: "Referral",
  recruiter: "Recruiter",
  direct: "Direct",
  other: "Other",
};

export function InterviewsDashboard() {
  const { toast } = useToast();

  const [interviews, setInterviews] = useState<IInterview[]>([]);
  const [summary, setSummary] = useState<IInterviewSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<IInterview | null>(null);
  const [nextRoundTarget, setNextRoundTarget] = useState<IInterview | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IInterview | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await InterviewApiClient.list({
        status: statusFilter,
        sourceType: sourceFilter,
        search: debouncedSearch.trim() || undefined,
      });
      setInterviews(payload.interviews);
      setSummary(payload.summary);
    } catch (err: any) {
      toast({
        title: "Error loading interviews",
        description: err.message,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, sourceFilter, debouncedSearch, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const [prepTarget, setPrepTarget] = useState<IInterview | null>(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepResult, setPrepResult] = useState<InterviewPrepResult | null>(null);

  const handleOpenPrep = async (item: IInterview) => {
    setPrepTarget(item);
    setPrepResult(null);
    setPrepLoading(true);
    try {
      const res = await generateInterviewPrepAction(item._id);
      if (!res.configured) {
        toast({
          title: "Gemini API Key missing",
          description: "Add GEMINI_API_KEY to web/.env.local and restart the dev server.",
          type: "info",
        });
        setPrepTarget(null);
        return;
      }
      setPrepResult(res.prep);
    } catch (err: any) {
      toast({
        title: "AI Prep failed",
        description: err.message || "Could not generate interview prep.",
        type: "error",
      });
      setPrepTarget(null);
    } finally {
      setPrepLoading(false);
    }
  };

  const handleSave = async (payload: Partial<IInterview>) => {
    if (editingItem) {
      await InterviewApiClient.update(editingItem._id, payload);
      toast({
        title: "Interview updated",
        description: `${payload.companyName} schedule and rounds saved.`,
        type: "success",
      });
    } else {
      await InterviewApiClient.create(payload);
      toast({
        title: "Interview scheduled",
        description: `${payload.companyName} added with reminder alerts.`,
        type: "success",
      });
    }
    setEditingItem(null);
    await loadData();
  };

  const handleAdvanceRound = async (
    id: string,
    nextRound: { roundName: string; dateKey: string; time?: string; notes?: string }
  ) => {
    await InterviewApiClient.advanceRound(id, nextRound);
    toast({
      title: "Next round scheduled",
      description: `${nextRound.roundName} set for ${formatDateKey(nextRound.dateKey)}.`,
      type: "success",
    });
    await loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await InterviewApiClient.remove(deleteTarget._id);
      toast({ title: "Interview deleted", type: "info" });
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, type: "error" });
    }
  };

  // Upcoming interviews within the next 3 days (or today)
  const upcomingSoon = interviews.filter((item) => {
    if (item.status !== "scheduled" && item.status !== "in_progress") return false;
    const days = getDaysUntil(item.interviewDateKey);
    return days >= 0 && days <= 3;
  });

  const activeCount = (summary?.scheduled || 0) + (summary?.inProgress || 0);

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Interviews & Schedule"
        description="Track company interviews, dates, rounds, job portals, applied dates, and referrals."
        actions={
          <Button
            size="sm"
            className="gap-1.5 h-9 shadow-sm"
            onClick={() => {
              setEditingItem(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Interview</span>
          </Button>
        }
      />

      {/* Summary KPI Cards (2x2 on mobile, 4 cols on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Tracked
            </p>
            <Briefcase className="h-3.5 w-3.5 text-primary shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
            {summary?.total || 0}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {summary?.completed || 0} completed • {summary?.rejected || 0} closed
          </p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Active Pipeline
            </p>
            <Layers className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
            {activeCount}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {summary?.upcomingToday || 0} scheduled today
          </p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0 border-amber-500/30 bg-amber-500/5">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-amber-500 uppercase tracking-wider truncate">
              Next 7 Days
            </p>
            <Calendar className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
            {summary?.upcomingThisWeek || 0}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            Upcoming interview dates
          </p>
        </Card>

        <Card className="p-3 sm:p-4 space-y-1 overflow-hidden min-w-0 border-emerald-500/30 bg-emerald-500/5">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-500 uppercase tracking-wider truncate">
              Offers Received
            </p>
            <Award className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
            {summary?.offers || 0}
          </p>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
            Successful conversions
          </p>
        </Card>
      </div>

      {/* Upcoming Interviews Banner */}
      {upcomingSoon.length > 0 && (
        <Card className="p-3.5 sm:p-4 border-primary/30 bg-primary/5 space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-foreground">
                Upcoming Interviews (Next 3 Days)
              </h3>
              <p className="text-[11px] text-muted-foreground truncate">
                Stay prepared for your scheduled rounds and portals
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {upcomingSoon.map((item) => {
              const days = getDaysUntil(item.interviewDateKey);
              const timeStr = formatTime24to12(item.interviewTime);

              return (
                <div
                  key={item._id}
                  onClick={() => {
                    setEditingItem(item);
                    setDialogOpen(true);
                  }}
                  className="p-3 rounded-xl bg-card border border-border/80 flex items-center justify-between gap-3 cursor-pointer hover:border-primary/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {item.companyName} — {item.position}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      Round {item.roundNumber}: {item.currentRound}
                      {timeStr ? ` • ${timeStr}` : ""}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={`shrink-0 text-[10px] font-bold ${days === 0
                      ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                      : "bg-primary/10 text-primary border-primary/30"
                      }`}
                  >
                    {days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days}d`}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Search, Tabs & Filter Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1 max-w-full border-b border-border/60">
          {(
            [
              { id: "all", label: "All" },
              { id: "upcoming", label: "Upcoming" },
              { id: "scheduled", label: "Scheduled" },
              { id: "in_progress", label: "In Progress" },
              { id: "offer", label: "Offers" },
              { id: "completed", label: "Completed" },
              { id: "rejected", label: "Rejected" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${statusFilter === tab.id
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by company, position, round, portal or referral..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="w-full sm:w-44 shrink-0">
            <Select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="h-9 text-xs"
              aria-label="Filter by source type"
            >
              <option value="all">All Sources</option>
              <option value="portal">Job Portal</option>
              <option value="referral">Referral / Reference</option>
              <option value="recruiter">Recruiter</option>
              <option value="direct">Direct Apply</option>
              <option value="other">Other</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Interviews Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-52 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No interviews logged yet"
          description="Add your scheduled interviews with company name, position, interview date, round, portal or referral source, and applied date."
          actionLabel="Add Interview"
          onAction={() => {
            setEditingItem(null);
            setDialogOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {interviews.map((item) => {
            const days = getDaysUntil(item.interviewDateKey);
            const statusMeta = STATUS_BADGE[item.status] || STATUS_BADGE.scheduled;
            const timeLabel = formatTime24to12(item.interviewTime);
            const isActive = item.status === "scheduled" || item.status === "in_progress";

            return (
              <Card
                key={item._id}
                className="p-4 flex flex-col justify-between gap-3.5 overflow-hidden border border-border/80 hover:border-border transition-all shadow-xs"
                style={{ borderLeft: `4px solid ${item.color || "#6366f1"}` }}
              >
                {/* Header: Company, Position, Status */}
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="text-sm font-bold text-foreground truncate">
                        {item.companyName}
                      </h3>
                      {item.jobUrl && (
                        <a
                          href={item.jobUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-muted-foreground hover:text-primary shrink-0"
                          title="Open job link"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs font-medium text-muted-foreground truncate">
                      {item.position}
                    </p>
                  </div>

                  <Badge
                    variant="outline"
                    className={`shrink-0 text-[10px] ${statusMeta.className}`}
                  >
                    {statusMeta.label}
                  </Badge>
                </div>

                {/* Details Grid */}
                <div className="space-y-2 text-xs">
                  {/* Interview Date & Countdown */}
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/35 border border-border/50">
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-foreground block truncate">
                          {formatDateKey(item.interviewDateKey)}
                          {timeLabel ? ` • ${timeLabel}` : ""}
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          {item.mode === "online" ? (
                            <Video className="h-2.5 w-2.5" />
                          ) : item.mode === "onsite" ? (
                            <MapPin className="h-2.5 w-2.5" />
                          ) : (
                            <Phone className="h-2.5 w-2.5" />
                          )}
                          <span className="capitalize">{item.mode}</span>
                          {item.locationOrLink && (
                            <span className="truncate max-w-[140px]">• {item.locationOrLink}</span>
                          )}
                        </span>
                      </div>
                    </div>

                    {isActive && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${days < 0
                          ? "bg-muted text-muted-foreground"
                          : days === 0
                            ? "bg-amber-500/15 text-amber-500"
                            : "bg-primary/10 text-primary"
                          }`}
                      >
                        {days < 0
                          ? `${Math.abs(days)}d ago`
                          : days === 0
                            ? "Today"
                            : days === 1
                              ? "Tomorrow"
                              : `In ${days}d`}
                      </span>
                    )}
                  </div>

                  {/* Round Badge + Total Rounds */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Layers className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                      <span className="font-semibold text-foreground truncate">
                        Round {item.roundNumber}: {item.currentRound}
                      </span>
                    </div>
                    {item.rounds && item.rounds.length > 1 && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                        {item.rounds.length} rounds
                      </span>
                    )}
                  </div>

                  {/* Reference / Portal & Portal Date */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {item.sourceType === "referral" ? (
                        <UserCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-primary shrink-0" />
                      )}
                      <span className="truncate">
                        {SOURCE_LABELS[item.sourceType] || "Portal"}
                        {item.referenceOrPortal ? `: ${item.referenceOrPortal}` : ""}
                      </span>
                    </div>

                    {item.portalDateKey && (
                      <span className="flex items-center gap-1 text-[10px] font-mono shrink-0">
                        <Clock className="h-3 w-3" />
                        Applied {formatDateKey(item.portalDateKey)}
                      </span>
                    )}
                  </div>

                  {item.notes && (
                    <p className="text-[11px] text-muted-foreground line-clamp-2 pt-1 border-t border-border/40">
                      {item.notes}
                    </p>
                  )}
                </div>

                {/* Card Actions Footer */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setNextRoundTarget(item)}
                      className="h-7 px-2.5 text-[11px] gap-1"
                      title="Schedule next round"
                    >
                      <ArrowRight className="h-3 w-3" />
                      Next Round
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenPrep(item)}
                      className="h-7 px-2 text-[11px] gap-1 text-primary"
                      title="Generate Gemini AI interview prep"
                    >
                      <Sparkles className="h-3 w-3" />
                      AI Prep
                    </Button>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingItem(item);
                        setDialogOpen(true);
                      }}
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                      title="Edit interview"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(item)}
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                      title="Delete interview"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Interview Modal */}
      <InterviewDialog
        open={dialogOpen}
        onOpenChange={(val: boolean) => {
          setDialogOpen(val);
          if (!val) setEditingItem(null);
        }}
        initialData={editingItem}
        onSave={handleSave}
      />

      {/* Quick Next Round Modal */}
      <NextRoundDialog
        interview={nextRoundTarget}
        open={!!nextRoundTarget}
        onOpenChange={(val: boolean) => {
          if (!val) setNextRoundTarget(null);
        }}
        onAdvance={handleAdvanceRound}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(val) => {
          if (!val) setDeleteTarget(null);
        }}
        title="Delete Interview"
        description={`Are you sure you want to remove "${deleteTarget?.companyName} — ${deleteTarget?.position}"? Associated reminders will also be cancelled.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />

      {/* Gemini AI Interview Prep Modal */}
      <Dialog
        open={!!prepTarget}
        onOpenChange={(val) => {
          if (!val) {
            setPrepTarget(null);
            setPrepResult(null);
          }
        }}
        className="sm:max-w-2xl"
      >
        <DialogHeader className="mb-3">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Prep: {prepTarget?.companyName} — {prepTarget?.position}
          </DialogTitle>
          <DialogDescription>
            {prepTarget?.currentRound || `Round ${prepTarget?.roundNumber}`} tailored preparation
            plan powered by Gemini.
          </DialogDescription>
        </DialogHeader>

        {prepLoading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-xs">Generating tailored questions and checklist...</p>
          </div>
        ) : prepResult ? (
          <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                Key Focus Areas
              </h4>
              <ul className="space-y-1">
                {prepResult.focusAreas.map((item, i) => (
                  <li key={i} className="text-xs text-foreground flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-500">
                Likely Interview Questions
              </h4>
              <ol className="space-y-1.5">
                {prepResult.sampleQuestions.map((q, i) => (
                  <li key={i} className="text-xs text-foreground flex items-start gap-2">
                    <span className="text-indigo-500 font-bold">{i + 1}.</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                Pre-Interview Checklist
              </h4>
              <ul className="space-y-1">
                {prepResult.quickChecklist.map((c, i) => (
                  <li key={i} className="text-xs text-foreground flex items-start gap-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        <DialogFooter className="mt-4 pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setPrepTarget(null);
              setPrepResult(null);
            }}
          >
            Close
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

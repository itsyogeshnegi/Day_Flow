"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
  HelpCircle,
  Calendar,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useRevisions,
  useRevisionSummary,
  useNoteMutations,
  useInterviewQuestionMutations,
} from "../hooks/useNotes";
import { IRevisionItem, ReviewStatus } from "../types/notes.types";
import { formatDate } from "@/lib/utils";

interface RevisionQueueProps {
  onSelectNote: (id: string) => void;
  onSelectQuestion: (id: string) => void;
}

type RevisionTab = "due" | "needs_revision" | "learning" | "all";

export function RevisionQueue({ onSelectNote, onSelectQuestion }: RevisionQueueProps) {
  const [activeTab, setActiveTab] = useState<RevisionTab>("due");

  const filter = {
    dueOnly: activeTab === "due" ? true : undefined,
    reviewStatus:
      activeTab === "needs_revision"
        ? "needs_revision"
        : activeTab === "learning"
        ? "learning"
        : undefined,
  };

  const { data: revisionsData, isLoading: revisionsLoading } = useRevisions(filter);
  const { data: summary, isLoading: summaryLoading } = useRevisionSummary();

  const { updateNote } = useNoteMutations();
  const { reviewQuestion } = useInterviewQuestionMutations();

  const handleUpdateStatus = async (item: IRevisionItem, status: ReviewStatus) => {
    if (item.type === "note") {
      await updateNote({
        id: item._id,
        input: { reviewStatus: status },
      });
    } else {
      await reviewQuestion({
        id: item._id,
        input: { reviewStatus: status },
      });
    }
  };

  const items = revisionsData?.items || [];

  return (
    <div className="space-y-6">
      {/* Revision Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border border-border/70 bg-gradient-to-br from-rose-500/5 to-transparent">
          <CardHeader className="p-3 pb-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
              Due Today
            </span>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            {summaryLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
                {summary?.dueForRevision ?? summary?.dueForReviewCount ?? 0}
              </span>
            )}
            <p className="text-[10px] text-muted-foreground mt-0.5">Need immediate revision</p>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-gradient-to-br from-amber-500/5 to-transparent">
          <CardHeader className="p-3 pb-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              Needs Revision
            </span>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            {summaryLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
                {summary?.needsRevisionCount || 0}
              </span>
            )}
            <p className="text-[10px] text-muted-foreground mt-0.5">Marked for reinforcement</p>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-gradient-to-br from-blue-500/5 to-transparent">
          <CardHeader className="p-3 pb-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-blue-500" />
              In Learning
            </span>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            {summaryLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
                {summary?.learningCount || 0}
              </span>
            )}
            <p className="text-[10px] text-muted-foreground mt-0.5">Active spaced recall</p>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-gradient-to-br from-emerald-500/5 to-transparent">
          <CardHeader className="p-3 pb-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Mastered
            </span>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            {summaryLoading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
                {summary?.masteredCount || 0}
              </span>
            )}
            <p className="text-[10px] text-muted-foreground mt-0.5">Retained engineering topics</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/70 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("due")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === "due"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          }`}
        >
          Due Today ({summary?.dueForRevision ?? summary?.dueForReviewCount ?? 0})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("needs_revision")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === "needs_revision"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          }`}
        >
          Needs Revision ({summary?.needsRevisionCount || 0})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("learning")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === "learning"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          }`}
        >
          In Learning ({summary?.learningCount || 0})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === "all"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          }`}
        >
          All Items ({summary?.totalItems ?? ((summary?.totalNotes || 0) + (summary?.totalQuestions || 0))})
        </button>
      </div>

      {/* Revision Items List */}
      <div className="space-y-3">
        {revisionsLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title={activeTab === "due" ? "All revisions caught up!" : "No items in this revision view"}
            description={
              activeTab === "due"
                ? "You have zero items pending review today. Great work maintaining your recall!"
                : "Add notes or interview questions to your revision pipeline to practice spaced repetition."
            }
          />
        ) : (
          items.map((item) => {
            const isDue = item.nextReviewAt && new Date(item.nextReviewAt) <= new Date();

            return (
              <Card
                key={`${item.type}-${item._id}`}
                className="p-4 border border-border/80 hover:border-border transition-all hover:shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-[10px] font-mono uppercase px-2 py-0.5">
                        {item.type === "note" ? (
                          <span className="flex items-center gap-1 text-primary">
                            <BookOpen className="h-3 w-3" /> Note
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-indigo-500">
                            <HelpCircle className="h-3 w-3" /> Question
                          </span>
                        )}
                      </Badge>

                      <Badge variant="secondary" className="text-[10px] uppercase font-semibold px-1.5 py-0.5">
                        {item.technologyOrCategory || item.categoryOrTechnology}
                      </Badge>

                      <Badge
                        variant="outline"
                        className={`text-[10px] capitalize px-1.5 py-0.5 ${
                          item.reviewStatus === "mastered"
                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                            : item.reviewStatus === "needs_revision" || isDue
                            ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {isDue && item.reviewStatus !== "mastered"
                          ? "Due Revision"
                          : item.reviewStatus.replace("_", " ")}
                      </Badge>
                    </div>

                    <h4
                      onClick={() =>
                        item.type === "note"
                          ? onSelectNote(item._id)
                          : onSelectQuestion(item._id)
                      }
                      className="text-sm font-semibold text-foreground tracking-tight hover:text-primary transition-colors cursor-pointer"
                    >
                      {item.title}
                    </h4>

                    {item.nextReviewAt && (
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Next review: {formatDate(item.nextReviewAt)}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 self-end sm:self-center">
                    <Button
                      type="button"
                      variant={item.reviewStatus === "learning" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleUpdateStatus(item, "learning")}
                      className="h-7 text-xs px-2.5 gap-1"
                    >
                      <Clock className="h-3 w-3" />
                      Learning
                    </Button>
                    <Button
                      type="button"
                      variant={item.reviewStatus === "needs_revision" ? "destructive" : "outline"}
                      size="sm"
                      onClick={() => handleUpdateStatus(item, "needs_revision")}
                      className="h-7 text-xs px-2.5 gap-1"
                    >
                      <AlertCircle className="h-3 w-3" />
                      Revision
                    </Button>
                    <Button
                      type="button"
                      variant={item.reviewStatus === "mastered" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleUpdateStatus(item, "mastered")}
                      className="h-7 text-xs px-2.5 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Mastered
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

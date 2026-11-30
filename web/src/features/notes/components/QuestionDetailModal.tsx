"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Bookmark,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
} from "lucide-react";
import {
  IInterviewQuestion,
  ReviewStatus,
} from "../types/notes.types";
import { DIFFICULTY_LABELS } from "./QuestionCard";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { formatDate } from "@/lib/utils";

interface QuestionDetailModalProps {
  question: IInterviewQuestion | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (q: IInterviewQuestion) => void;
  onDelete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onReview: (id: string, status: ReviewStatus) => void;
}

export function QuestionDetailModal({
  question,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onToggleBookmark,
  onReview,
}: QuestionDetailModalProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!question) return null;

  const diffInfo = DIFFICULTY_LABELS[question.difficulty] || DIFFICULTY_LABELS.intermediate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-3xl">
      <DialogContent className="p-0">
        <div className="p-6 border-b border-border/80 bg-muted/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 bg-primary/10 text-primary border-primary/20">
                {question.technology}
              </Badge>

              {question.topic && (
                <Badge variant="secondary" className="text-xs px-2 py-0.5">
                  {question.topic}
                </Badge>
              )}

              <Badge variant="outline" className={`text-xs font-medium capitalize px-2 py-0.5 ${diffInfo.className}`}>
                {diffInfo.label}
              </Badge>

              <Badge
                variant="outline"
                className={`text-xs capitalize px-2 py-0.5 ${
                  question.reviewStatus === "mastered"
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                    : question.reviewStatus === "needs_revision"
                    ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {question.reviewStatus.replace("_", " ")}
              </Badge>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleBookmark(question._id)}
                className={`h-8 w-8 p-0 ${question.isBookmarked ? "text-amber-500 fill-amber-500" : "text-muted-foreground"}`}
                title="Bookmark question"
              >
                <Bookmark className={`h-4 w-4 ${question.isBookmarked ? "fill-amber-500" : ""}`} />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(question)}
                className="h-8 gap-1.5 text-xs"
              >
                <Edit2 className="h-3.5 w-3.5" />
                Edit
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDeleteOpen(true)}
                className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <DialogHeader className="mt-4 text-left">
            <span className="text-xs font-mono uppercase text-muted-foreground font-semibold">
              Question Prompt
            </span>
            <DialogTitle className="text-xl font-bold tracking-tight text-foreground mt-1">
              {question.question || question.title}
            </DialogTitle>
          </DialogHeader>
        </div>

        {/* Answer Content */}
        <div className="p-6 space-y-5">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Comprehensive Answer & Explanation
            </h4>
            <MarkdownRenderer content={question.answerMarkdown} />
          </div>

          {question.codeExample && (
            <div className="pt-3 border-t border-border/60">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Implementation Code Example
              </h4>
              <MarkdownRenderer
                content={`\`\`\`${question.technology.toLowerCase()}\n${question.codeExample}\n\`\`\``}
              />
            </div>
          )}
        </div>

        {/* Status controls */}
        <div className="px-6 py-3 border-t border-border/60 bg-muted/30 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-muted-foreground">Update Review Status:</span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant={question.reviewStatus === "learning" ? "default" : "outline"}
              size="sm"
              onClick={() => onReview(question._id, "learning")}
              className="h-7 text-xs gap-1"
            >
              <Clock className="h-3 w-3" />
              Learning
            </Button>
            <Button
              type="button"
              variant={question.reviewStatus === "needs_revision" ? "destructive" : "outline"}
              size="sm"
              onClick={() => onReview(question._id, "needs_revision")}
              className="h-7 text-xs gap-1"
            >
              <AlertCircle className="h-3 w-3" />
              Needs Revision
            </Button>
            <Button
              type="button"
              variant={question.reviewStatus === "mastered" ? "default" : "outline"}
              size="sm"
              onClick={() => onReview(question._id, "mastered")}
              className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-3 w-3" />
              Mastered
            </Button>
          </div>
        </div>

        {/* Metadata Footer */}
        <div className="p-6 pt-3 pb-5 border-t border-border/80 bg-muted/10 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Updated: {formatDate(question.updatedAt || question.createdAt)}
            </span>
            {question.lastReviewedAt && (
              <span>Last Reviewed: {new Date(question.lastReviewedAt).toLocaleDateString()}</span>
            )}
            {question.nextReviewAt && (
              <span className="text-primary font-medium">
                Next Review: {new Date(question.nextReviewAt).toLocaleDateString()}
              </span>
            )}
          </div>

          {question.tags && question.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {question.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground border border-border/50"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </DialogContent>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete Interview Question?"
        description={`Are you sure you want to delete "${question.title}"? This action cannot be undone.`}
        confirmLabel="Delete Question"
        onConfirm={() => {
          onDelete(question._id);
          onOpenChange(false);
        }}
      />
    </Dialog>
  );
}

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
  Pin,
  Bookmark,
  FileDown,
  Edit2,
  Trash2,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
} from "lucide-react";
import { IInterviewNote, ReviewStatus } from "../types/notes.types";
import { CATEGORY_LABELS, REVIEW_STATUS_LABELS } from "./NoteCard";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { formatDate } from "@/lib/utils";

interface NoteDetailViewProps {
  note: IInterviewNote | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (note: IInterviewNote) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onExport: (id: string, format: "markdown" | "text") => void;
  onUpdateReviewStatus?: (id: string, status: ReviewStatus) => void;
}

export function NoteDetailView({
  note,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleBookmark,
  onExport,
  onUpdateReviewStatus,
}: NoteDetailViewProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!note) return null;

  const categoryLabel = CATEGORY_LABELS[note.category] || note.category;
  const statusInfo = REVIEW_STATUS_LABELS[note.reviewStatus] || {
    label: note.reviewStatus,
    variant: "outline",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="sm:max-w-3xl">
      <DialogContent className="p-0">
        <div className="p-6 border-b border-border/80 bg-muted/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 bg-primary/10 text-primary border-primary/20">
                {categoryLabel}
              </Badge>

              {note.noteType && (
                <Badge variant="secondary" className="text-xs capitalize px-2 py-0.5">
                  {note.noteType.replace("_", " ")}
                </Badge>
              )}

              <Badge variant={statusInfo.variant} className="text-xs capitalize px-2 py-0.5">
                {statusInfo.label}
              </Badge>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onTogglePin(note._id)}
                className={`h-8 w-8 p-0 ${note.isPinned ? "text-primary fill-primary" : "text-muted-foreground"}`}
                title={note.isPinned ? "Unpin note" : "Pin note"}
              >
                <Pin className={`h-4 w-4 ${note.isPinned ? "fill-primary" : ""}`} />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleBookmark(note._id)}
                className={`h-8 w-8 p-0 ${note.isBookmarked ? "text-amber-500 fill-amber-500" : "text-muted-foreground"}`}
                title={note.isBookmarked ? "Bookmarked" : "Bookmark note"}
              >
                <Bookmark className={`h-4 w-4 ${note.isBookmarked ? "fill-amber-500" : ""}`} />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onExport(note._id, "markdown")}
                className="h-8 gap-1.5 text-xs"
                title="Export as Markdown"
              >
                <FileDown className="h-3.5 w-3.5" />
                Export .md
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(note)}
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
            <DialogTitle className="text-2xl font-bold tracking-tight text-foreground">
              {note.title}
            </DialogTitle>
            {note.description && (
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                {note.description}
              </p>
            )}
          </DialogHeader>
        </div>

        {/* Content Body */}
        <div className="p-6">
          <MarkdownRenderer content={note.contentMarkdown} />
        </div>

        {/* Review Status Quick Controls */}
        {onUpdateReviewStatus && (
          <div className="px-6 py-3 border-t border-border/60 bg-muted/30 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-muted-foreground">Quick Revision Status:</span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant={note.reviewStatus === "learning" ? "default" : "outline"}
                size="sm"
                onClick={() => onUpdateReviewStatus(note._id, "learning")}
                className="h-7 text-xs gap-1"
              >
                <Clock className="h-3 w-3" />
                Learning
              </Button>
              <Button
                type="button"
                variant={note.reviewStatus === "needs_revision" ? "destructive" : "outline"}
                size="sm"
                onClick={() => onUpdateReviewStatus(note._id, "needs_revision")}
                className="h-7 text-xs gap-1"
              >
                <AlertCircle className="h-3 w-3" />
                Needs Revision
              </Button>
              <Button
                type="button"
                variant={note.reviewStatus === "mastered" ? "default" : "outline"}
                size="sm"
                onClick={() => onUpdateReviewStatus(note._id, "mastered")}
                className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <CheckCircle2 className="h-3 w-3" />
                Mastered
              </Button>
            </div>
          </div>
        )}

        {/* Metadata Footer */}
        <div className="p-6 pt-3 pb-5 border-t border-border/80 bg-muted/10 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Updated: {formatDate(note.updatedAt || note.createdAt)}
            </span>
            {note.lastReviewedAt && (
              <span>Last Reviewed: {new Date(note.lastReviewedAt).toLocaleDateString()}</span>
            )}
            {note.nextReviewAt && (
              <span className="text-primary font-medium">
                Next Review: {new Date(note.nextReviewAt).toLocaleDateString()}
              </span>
            )}
          </div>

          {note.tags && note.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {note.tags.map((tag, idx) => (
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
        title="Delete Note?"
        description={`Are you sure you want to delete "${note.title}"? This action cannot be undone.`}
        confirmLabel="Delete Note"
        onConfirm={() => {
          onDelete(note._id);
          onOpenChange(false);
        }}
      />
    </Dialog>
  );
}

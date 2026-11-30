"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { MarkdownEditor } from "./MarkdownEditor";
import {
  IInterviewNote,
  NoteCategory,
  NoteType,
  ReviewStatus,
} from "../types/notes.types";
import { CreateNoteInput, UpdateNoteInput } from "@/server/validators/note.validator";
import { CATEGORY_LABELS } from "./NoteCard";

interface NoteFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: IInterviewNote | null;
  onSubmit: (data: CreateNoteInput | UpdateNoteInput) => Promise<void>;
  isSubmitting?: boolean;
}

const NOTE_CATEGORIES: NoteCategory[] = [
  "javascript",
  "react",
  "nextjs",
  "typescript",
  "nodejs",
  "express",
  "mongodb",
  "html",
  "css",
  "tailwind",
  "redux",
  "api_design",
  "system_design",
  "database_design",
  "authentication",
  "dsa",
  "other",
];

const NOTE_TYPES: { value: NoteType; label: string }[] = [
  { value: "concept", label: "Concept & Theory" },
  { value: "cheatsheet", label: "Cheat Sheet" },
  { value: "system_design", label: "System Design" },
  { value: "code_snippet", label: "Code Snippet" },
  { value: "summary", label: "Executive Summary" },
];

const REVIEW_STATUS_OPTIONS: { value: ReviewStatus; label: string }[] = [
  { value: "not_started", label: "Not Started" },
  { value: "learning", label: "In Learning" },
  { value: "needs_revision", label: "Needs Revision" },
  { value: "mastered", label: "Mastered" },
];

export function NoteFormModal({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isSubmitting = false,
}: NoteFormModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<NoteCategory>("javascript");
  const [noteType, setNoteType] = useState<NoteType>("concept");
  const [contentMarkdown, setContentMarkdown] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("not_started");
  const [nextReviewDate, setNextReviewDate] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || "");
      setDescription(initialData.description || "");
      setCategory(initialData.category || "javascript");
      setNoteType(initialData.noteType || "concept");
      setContentMarkdown(initialData.contentMarkdown || "");
      setTagsInput((initialData.tags || []).join(", "));
      setReviewStatus(initialData.reviewStatus || "not_started");
      setNextReviewDate(
        initialData.nextReviewAt
          ? new Date(initialData.nextReviewAt).toISOString().split("T")[0]
          : ""
      );
      setIsPinned(initialData.isPinned || false);
      setIsBookmarked(initialData.isBookmarked || false);
      setIsDirty(false);
    } else {
      setTitle("");
      setDescription("");
      setCategory("javascript");
      setNoteType("concept");
      setContentMarkdown("");
      setTagsInput("");
      setReviewStatus("not_started");
      setNextReviewDate("");
      setIsPinned(false);
      setIsBookmarked(false);
      setIsDirty(false);
    }
    setError(null);
  }, [initialData, open]);

  const handleContentChange = (val: string) => {
    setContentMarkdown(val);
    setIsDirty(true);
  };

  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const handleClose = () => {
    if (isDirty) {
      setConfirmDiscardOpen(true);
    } else {
      onOpenChange(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Note title is required.");
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    const payload: CreateNoteInput = {
      title: title.trim(),
      description: description.trim() || "",
      category,
      noteType,
      contentMarkdown: contentMarkdown || "",
      tags,
      reviewStatus,
      nextReviewAt: nextReviewDate || null,
      isPinned,
      isBookmarked,
    };

    try {
      await onSubmit(payload);
      setIsDirty(false);
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || "Failed to save note");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => (!v ? handleClose() : onOpenChange(v))}
      className="sm:max-w-5xl"
    >
      <DialogContent className="p-0">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold tracking-tight">
              {initialData ? "Edit Knowledge Note" : "Create Technical Note"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Document engineering concepts, cheatsheets, architecture notes, and interview prep in Markdown.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
              {error}
            </div>
          )}

          {/* Title & Category row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Title <span className="text-destructive">*</span>
              </label>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. React 19 Compiler Architecture & Memoization"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Category <span className="text-destructive">*</span>
              </label>
              <Select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value as NoteCategory);
                  setIsDirty(true);
                }}
              >
                {NOTE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat] || cat}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Summary / TL;DR</label>
            <Input
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setIsDirty(true);
              }}
              placeholder="Brief summary of this engineering note for quick reference..."
            />
          </div>

          {/* Note Type, Review Status, & Next Review Date */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Note Type</label>
              <Select
                value={noteType}
                onChange={(e) => {
                  setNoteType(e.target.value as NoteType);
                  setIsDirty(true);
                }}
              >
                {NOTE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Review Status</label>
              <Select
                value={reviewStatus}
                onChange={(e) => {
                  setReviewStatus(e.target.value as ReviewStatus);
                  setIsDirty(true);
                }}
              >
                {REVIEW_STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Next Revision Date</label>
              <Input
                type="date"
                value={nextReviewDate}
                onChange={(e) => {
                  setNextReviewDate(e.target.value);
                  setIsDirty(true);
                }}
              />
            </div>
          </div>

          {/* Markdown Content Editor */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Markdown Content</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                Markdown & Code syntax supported
              </span>
            </label>
            <MarkdownEditor
              value={contentMarkdown}
              onChange={handleContentChange}
              placeholder="# Heading&#10;&#10;Write detailed architectural diagrams, concepts, interview questions, or code snippets..."
              minHeight="min-h-[300px]"
              isDirty={isDirty}
            />
          </div>

          {/* Tags & Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Tags (comma-separated)</label>
              <Input
                value={tagsInput}
                onChange={(e) => {
                  setTagsInput(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="fiber, reconciliation, vdom, hooks"
              />
            </div>

            <div className="flex items-center gap-6 pt-5">
              <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => {
                    setIsPinned(e.target.checked);
                    setIsDirty(true);
                  }}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                Pin note to top
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBookmarked}
                  onChange={(e) => {
                    setIsBookmarked(e.target.checked);
                    setIsDirty(true);
                  }}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                Bookmark for rapid access
              </label>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving Note..." : initialData ? "Save Changes" : "Create Note"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard Unsaved Changes?"
        description="You have unsaved changes in your note. Are you sure you want to close without saving?"
        confirmLabel="Discard Changes"
        onConfirm={() => onOpenChange(false)}
      />
    </Dialog>
  );
}

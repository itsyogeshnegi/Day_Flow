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
import { Textarea } from "@/components/ui/textarea";
import { MarkdownEditor } from "./MarkdownEditor";
import {
  IInterviewQuestion,
  QuestionDifficulty,
  ReviewStatus,
} from "../types/notes.types";
import {
  CreateInterviewQuestionInput,
  UpdateInterviewQuestionInput,
} from "@/server/validators/interview-question.validator";

interface QuestionFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: IInterviewQuestion | null;
  onSubmit: (data: CreateInterviewQuestionInput | UpdateInterviewQuestionInput) => Promise<void>;
  isSubmitting?: boolean;
}

const DIFFICULTIES: { value: QuestionDifficulty; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const TECHNOLOGIES = [
  "JavaScript",
  "React.js",
  "Next.js",
  "TypeScript",
  "Node.js",
  "Express.js",
  "MongoDB",
  "HTML & CSS",
  "Tailwind CSS",
  "System Design",
  "Database Design",
  "API Development",
  "Authentication",
  "DSA",
  "Other",
];

const REVIEW_STATUS_OPTIONS: { value: ReviewStatus; label: string }[] = [
  { value: "not_started", label: "Not Started" },
  { value: "learning", label: "In Learning" },
  { value: "needs_revision", label: "Needs Revision" },
  { value: "mastered", label: "Mastered" },
];

export function QuestionFormModal({
  open,
  onOpenChange,
  initialData,
  onSubmit,
  isSubmitting = false,
}: QuestionFormModalProps) {
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [answerMarkdown, setAnswerMarkdown] = useState("");
  const [technology, setTechnology] = useState("JavaScript");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("intermediate");
  const [codeExample, setCodeExample] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("not_started");
  const [nextReviewDate, setNextReviewDate] = useState("");
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || "");
      setQuestion(initialData.question || "");
      setAnswerMarkdown(initialData.answerMarkdown || "");
      setTechnology(initialData.technology || "JavaScript");
      setTopic(initialData.topic || "");
      setDifficulty(initialData.difficulty || "intermediate");
      setCodeExample(initialData.codeExample || "");
      setTagsInput((initialData.tags || []).join(", "));
      setReviewStatus(initialData.reviewStatus || "not_started");
      setNextReviewDate(
        initialData.nextReviewAt
          ? new Date(initialData.nextReviewAt).toISOString().split("T")[0]
          : ""
      );
      setIsBookmarked(initialData.isBookmarked || false);
      setIsDirty(false);
    } else {
      setTitle("");
      setQuestion("");
      setAnswerMarkdown("");
      setTechnology("JavaScript");
      setTopic("");
      setDifficulty("intermediate");
      setCodeExample("");
      setTagsInput("");
      setReviewStatus("not_started");
      setNextReviewDate("");
      setIsBookmarked(false);
      setIsDirty(false);
    }
    setError(null);
  }, [initialData, open]);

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
      setError("Question title/summary is required.");
      return;
    }
    if (!question.trim()) {
      setError("Question statement is required.");
      return;
    }
    if (!answerMarkdown.trim()) {
      setError("Answer / Explanation is required.");
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const payload: CreateInterviewQuestionInput = {
      title: title.trim(),
      question: question.trim(),
      answerMarkdown: answerMarkdown.trim(),
      technology: technology.trim(),
      topic: topic.trim() || "General",
      difficulty,
      codeExample: codeExample.trim() || null,
      tags,
      reviewStatus,
      nextReviewAt: nextReviewDate || null,
      isBookmarked,
    };

    try {
      await onSubmit(payload);
      setIsDirty(false);
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || "Failed to save question");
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
              {initialData ? "Edit Interview Question" : "Add Interview Question"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Add technical questions, deep architectural answers, and code snippets to your prep bank.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
              {error}
            </div>
          )}

          {/* Title & Technology */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Question Headline <span className="text-destructive">*</span>
              </label>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. How does the JavaScript Event Loop handle microtasks vs macrotasks?"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Technology <span className="text-destructive">*</span>
              </label>
              <Select
                value={technology}
                onChange={(e) => {
                  setTechnology(e.target.value);
                  setIsDirty(true);
                }}
              >
                {TECHNOLOGIES.map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Full Question statement */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              Full Question Statement <span className="text-destructive">*</span>
            </label>
            <Textarea
              rows={2}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setIsDirty(true);
              }}
              placeholder="The exact question prompt asked by interviewers..."
              required
            />
          </div>

          {/* Topic, Difficulty, Review Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Topic</label>
              <Input
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="e.g. Asynchronous Execution, Concurrency"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Difficulty</label>
              <Select
                value={difficulty}
                onChange={(e) => {
                  setDifficulty(e.target.value as QuestionDifficulty);
                  setIsDirty(true);
                }}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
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
          </div>

          {/* Answer in Markdown */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Answer & Explanation (Markdown) <span className="text-destructive">*</span></span>
              <span className="text-[11px] text-muted-foreground font-normal">
                Format with headings, bullet points, and diagrams
              </span>
            </label>
            <MarkdownEditor
              value={answerMarkdown}
              onChange={(val) => {
                setAnswerMarkdown(val);
                setIsDirty(true);
              }}
              placeholder="## Core Concept&#10;&#10;Explain the architectural trade-offs, internal mechanics, and optimal answer..."
              minHeight="min-h-[260px]"
              isDirty={isDirty}
            />
          </div>

          {/* Code Example */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">
              Code Example / Implementation Snippet (Optional)
            </label>
            <Textarea
              rows={4}
              value={codeExample}
              onChange={(e) => {
                setCodeExample(e.target.value);
                setIsDirty(true);
              }}
              className="font-mono text-xs"
              placeholder="// Clean code snippet illustrating the answer..."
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
                placeholder="event-loop, promises, microtasks"
              />
            </div>

            <div className="flex items-center gap-6 pt-5">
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
                Bookmark for rapid revision
              </label>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : initialData ? "Save Changes" : "Add Question"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard Unsaved Changes?"
        description="You have unsaved changes in your interview question. Discard and close?"
        confirmLabel="Discard Changes"
        onConfirm={() => onOpenChange(false)}
      />
    </Dialog>
  );
}

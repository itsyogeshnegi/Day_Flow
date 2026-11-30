"use client";

import React, { useState } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Code2,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dropdown,
  DropdownItem,
} from "@/components/ui/dropdown";
import {
  IInterviewQuestion,
  QuestionDifficulty,
  ReviewStatus,
} from "../types/notes.types";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface QuestionCardProps {
  question: IInterviewQuestion;
  onSelect: (q: IInterviewQuestion) => void;
  onEdit: (q: IInterviewQuestion) => void;
  onDelete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onReview: (id: string, status: ReviewStatus) => void;
}

export const DIFFICULTY_LABELS: Record<
  QuestionDifficulty,
  { label: string; className: string }
> = {
  beginner: {
    label: "Beginner",
    className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  },
  intermediate: {
    label: "Intermediate",
    className: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  },
  advanced: {
    label: "Advanced",
    className: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  },
};

export function QuestionCard({
  question,
  onSelect,
  onEdit,
  onDelete,
  onToggleBookmark,
  onReview,
}: QuestionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const diffInfo = DIFFICULTY_LABELS[question.difficulty] || DIFFICULTY_LABELS.intermediate;

  return (
    <Card className="group relative overflow-hidden border border-border/80 hover:border-border transition-all duration-200 hover:shadow-sm">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-start justify-between gap-3">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-primary/10 text-primary border-primary/20">
              {question.technology}
            </Badge>

            {question.topic && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5">
                {question.topic}
              </Badge>
            )}

            <Badge variant="outline" className={`text-[10px] font-medium capitalize px-1.5 py-0.5 ${diffInfo.className}`}>
              {diffInfo.label}
            </Badge>

            <Badge
              variant="outline"
              className={`text-[10px] capitalize px-1.5 py-0.5 ${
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
          <div className="flex items-center gap-0.5 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onToggleBookmark(question._id)}
              className={`h-7 w-7 p-0 ${
                question.isBookmarked ? "text-amber-500 fill-amber-500" : "text-muted-foreground/60 hover:text-foreground"
              }`}
              title={question.isBookmarked ? "Bookmarked" : "Bookmark question"}
            >
              <Bookmark className={`h-3.5 w-3.5 ${question.isBookmarked ? "fill-amber-500" : ""}`} />
            </Button>

            <Dropdown
              trigger={
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              }
              align="right"
            >
              <DropdownItem onClick={() => onSelect(question)}>
                View Full Details
              </DropdownItem>
              <DropdownItem onClick={() => onEdit(question)}>
                <Edit2 className="h-4 w-4 mr-2" />
                Edit Question
              </DropdownItem>
              <DropdownItem
                onClick={() => onDelete(question._id)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Question
              </DropdownItem>
            </Dropdown>
          </div>
        </div>

        {/* Question Prompt */}
        <div className="mt-2.5">
          <h4
            onClick={() => onSelect(question)}
            className="text-base font-semibold text-foreground tracking-tight hover:text-primary transition-colors cursor-pointer"
          >
            {question.question || question.title}
          </h4>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-1 space-y-3">
        {/* Toggle Answer Preview */}
        <div className="flex items-center justify-between text-xs pt-1">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 font-medium text-primary hover:underline"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Hide Solution
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> Show Solution
              </>
            )}
          </button>

          {question.codeExample && (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono">
              <Code2 className="h-3 w-3" /> Has Code Example
            </span>
          )}
        </div>

        {/* Answer Content when expanded */}
        {expanded && (
          <div className="p-3.5 rounded-lg border border-border/80 bg-muted/20 text-xs">
            <MarkdownRenderer content={question.answerMarkdown} />
            {question.codeExample && (
              <div className="mt-3">
                <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground block mb-1">
                  Code Example
                </span>
                <MarkdownRenderer content={`\`\`\`${question.technology.toLowerCase()}\n${question.codeExample}\n\`\`\``} />
              </div>
            )}
          </div>
        )}

        {/* Tags */}
        {question.tags && question.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {question.tags.map((tag, idx) => (
              <span
                key={idx}
                className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Quick Review Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50 text-[11px]">
          <span className="text-muted-foreground font-medium">Mark Status:</span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant={question.reviewStatus === "learning" ? "default" : "outline"}
              size="sm"
              onClick={() => onReview(question._id, "learning")}
              className="h-6 text-[10px] px-2 gap-1"
            >
              <Clock className="h-2.5 w-2.5" />
              Learning
            </Button>
            <Button
              type="button"
              variant={question.reviewStatus === "needs_revision" ? "destructive" : "outline"}
              size="sm"
              onClick={() => onReview(question._id, "needs_revision")}
              className="h-6 text-[10px] px-2 gap-1"
            >
              <AlertCircle className="h-2.5 w-2.5" />
              Revision
            </Button>
            <Button
              type="button"
              variant={question.reviewStatus === "mastered" ? "default" : "outline"}
              size="sm"
              onClick={() => onReview(question._id, "mastered")}
              className="h-6 text-[10px] px-2 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-2.5 w-2.5" />
              Mastered
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

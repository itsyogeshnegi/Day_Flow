"use client";

import React from "react";
import {
  Pin,
  Bookmark,
  MoreVertical,
  Calendar,
  FileDown,
  Edit2,
  Trash2,
  Archive,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dropdown,
  DropdownItem,
} from "@/components/ui/dropdown";
import { IInterviewNote, NoteCategory, ReviewStatus } from "../types/notes.types";
import { formatDate } from "@/lib/utils";

interface NoteCardProps {
  note: IInterviewNote;
  onSelect: (note: IInterviewNote) => void;
  onEdit: (note: IInterviewNote) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onExport: (id: string, format: "markdown" | "text") => void;
}

export const CATEGORY_LABELS: Record<NoteCategory, string> = {
  javascript: "JavaScript",
  react: "React.js",
  nextjs: "Next.js",
  typescript: "TypeScript",
  nodejs: "Node.js",
  express: "Express.js",
  mongodb: "MongoDB",
  html: "HTML",
  css: "CSS",
  tailwind: "Tailwind CSS",
  redux: "Redux",
  api_design: "API Design",
  system_design: "System Design",
  database_design: "Database Design",
  authentication: "Auth",
  dsa: "DSA",
  other: "Other",
};

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  not_started: { label: "Not Started", variant: "outline" },
  learning: { label: "Learning", variant: "secondary" },
  needs_revision: { label: "Needs Revision", variant: "destructive" },
  mastered: { label: "Mastered", variant: "default" },
};

export function NoteCard({
  note,
  onSelect,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleBookmark,
  onArchive,
  onRestore,
  onExport,
}: NoteCardProps) {
  const isNeedsRevision =
    note.reviewStatus === "needs_revision" ||
    (note.nextReviewAt && new Date(note.nextReviewAt) <= new Date());

  const categoryLabel = CATEGORY_LABELS[note.category] || note.category;
  const statusInfo = REVIEW_STATUS_LABELS[note.reviewStatus] || {
    label: note.reviewStatus,
    variant: "outline",
  };

  return (
    <Card
      className={`group relative flex flex-col justify-between overflow-hidden transition-all duration-200 hover:shadow-md cursor-pointer border ${
        note.isPinned
          ? "border-primary/40 bg-primary/[0.02]"
          : "border-border/80 hover:border-border"
      } ${note.isArchived ? "opacity-75 bg-muted/20" : ""}`}
      onClick={() => onSelect(note)}
    >
      <CardHeader className="p-4 pb-2">
        <div className="flex items-start justify-between gap-2">
          {/* Category & Type badges */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-primary/10 text-primary border-primary/20">
              {categoryLabel}
            </Badge>

            {note.noteType && (
              <Badge variant="secondary" className="text-[10px] capitalize px-1.5 py-0.5">
                {note.noteType.replace("_", " ")}
              </Badge>
            )}

            <Badge
              variant={statusInfo.variant}
              className={`text-[10px] capitalize px-1.5 py-0.5 ${
                isNeedsRevision && note.reviewStatus !== "mastered"
                  ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                  : ""
              }`}
            >
              {isNeedsRevision && note.reviewStatus !== "mastered" ? "Due Revision" : statusInfo.label}
            </Badge>
          </div>

          {/* Quick actions (Pin, Bookmark, Menu) */}
          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onTogglePin(note._id)}
              className={`h-7 w-7 p-0 ${
                note.isPinned ? "text-primary fill-primary" : "text-muted-foreground/60 hover:text-foreground"
              }`}
              title={note.isPinned ? "Unpin note" : "Pin to top"}
            >
              <Pin className={`h-3.5 w-3.5 ${note.isPinned ? "fill-primary" : ""}`} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onToggleBookmark(note._id)}
              className={`h-7 w-7 p-0 ${
                note.isBookmarked ? "text-amber-500 fill-amber-500" : "text-muted-foreground/60 hover:text-foreground"
              }`}
              title={note.isBookmarked ? "Remove bookmark" : "Bookmark note"}
            >
              <Bookmark className={`h-3.5 w-3.5 ${note.isBookmarked ? "fill-amber-500" : ""}`} />
            </Button>

            <Dropdown
              trigger={
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              }
              align="right"
            >
              <DropdownItem onClick={() => onSelect(note)}>
                <BookOpen className="h-4 w-4 mr-2" />
                View Note
              </DropdownItem>
              <DropdownItem onClick={() => onEdit(note)}>
                <Edit2 className="h-4 w-4 mr-2" />
                Edit Note
              </DropdownItem>
              <DropdownItem onClick={() => onExport(note._id, "markdown")}>
                <FileDown className="h-4 w-4 mr-2" />
                Export as Markdown (.md)
              </DropdownItem>
              <DropdownItem onClick={() => onExport(note._id, "text")}>
                <FileDown className="h-4 w-4 mr-2" />
                Export as Plain Text (.txt)
              </DropdownItem>
              {note.isArchived ? (
                <DropdownItem onClick={() => onRestore(note._id)}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Restore Note
                </DropdownItem>
              ) : (
                <DropdownItem onClick={() => onArchive(note._id)}>
                  <Archive className="h-4 w-4 mr-2" />
                  Archive Note
                </DropdownItem>
              )}
              <DropdownItem onClick={() => onDelete(note._id)} className="text-destructive focus:text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Note
              </DropdownItem>
            </Dropdown>
          </div>
        </div>

        {/* Title & Description */}
        <div className="mt-2.5">
          <h3 className="text-base font-semibold tracking-tight text-foreground line-clamp-1 group-hover:text-primary transition-colors">
            {note.title}
          </h3>
          {note.description && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {note.description}
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-1">
        {/* Tags */}
        {note.tags && note.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 my-2">
            {note.tags.slice(0, 3).map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground"
              >
                #{tag}
              </span>
            ))}
            {note.tags.length > 3 && (
              <span className="text-[10px] text-muted-foreground">
                +{note.tags.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Footer info (dates) */}
        <div className="mt-3 flex items-center justify-between pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1 font-mono">
            <Calendar className="h-3 w-3" />
            <span>{formatDate(note.updatedAt || note.createdAt)}</span>
          </div>
          {note.nextReviewAt && (
            <span className={isNeedsRevision ? "text-rose-500 font-medium" : ""}>
              Rev: {new Date(note.nextReviewAt).toLocaleDateString()}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

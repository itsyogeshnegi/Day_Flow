"use client";

import React, { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  HelpCircle,
  Clock,
  Plus,
  Bookmark,
  Pin,
  Archive,
  Search,
  Filter,
  Grid,
  List as ListIcon,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { NotesApi } from "@/features/notes/services/notes.api";
import {
  useNotes,
  useInterviewQuestions,
  useNoteMutations,
  useInterviewQuestionMutations,
  NoteCard,
  QuestionCard,
  IInterviewNote,
  IInterviewQuestion,
  NoteCategory,
  QuestionDifficulty,
  ReviewStatus,
  CATEGORY_LABELS,
} from "@/features/notes";

const NoteFormModal = dynamic(
  () => import("@/features/notes/components/NoteFormModal").then((m) => m.NoteFormModal),
  { ssr: false }
);
const NoteDetailView = dynamic(
  () => import("@/features/notes/components/NoteDetailView").then((m) => m.NoteDetailView),
  { ssr: false }
);
const QuestionFormModal = dynamic(
  () => import("@/features/notes/components/QuestionFormModal").then((m) => m.QuestionFormModal),
  { ssr: false }
);
const QuestionDetailModal = dynamic(
  () => import("@/features/notes/components/QuestionDetailModal").then((m) => m.QuestionDetailModal),
  { ssr: false }
);
const RevisionQueue = dynamic(
  () => import("@/features/notes/components/RevisionQueue").then((m) => m.RevisionQueue),
  { ssr: false, loading: () => <Skeleton className="h-64 w-full rounded-2xl" /> }
);

type MainTab = "notes" | "questions" | "revisions";

const ALL_CATEGORIES: { value: string; label: string }[] = [
  { value: "all", label: "All Categories" },
  { value: "javascript", label: "JavaScript" },
  { value: "react", label: "React.js" },
  { value: "nextjs", label: "Next.js" },
  { value: "typescript", label: "TypeScript" },
  { value: "nodejs", label: "Node.js" },
  { value: "express", label: "Express.js" },
  { value: "mongodb", label: "MongoDB" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "tailwind", label: "Tailwind CSS" },
  { value: "redux", label: "Redux Toolkit" },
  { value: "api_design", label: "API Design" },
  { value: "system_design", label: "System Design" },
  { value: "database_design", label: "Database Design" },
  { value: "authentication", label: "Authentication" },
  { value: "dsa", label: "DSA" },
  { value: "other", label: "Other" },
];

export default function NotesPage() {
  const [activeTab, setActiveTab] = useState<MainTab>("notes");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [onlyArchived, setOnlyArchived] = useState(false);
  const [viewLayout, setViewLayout] = useState<"grid" | "list">("grid");

  // Note Modal States
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<IInterviewNote | null>(null);
  const [selectedNote, setSelectedNote] = useState<IInterviewNote | null>(null);

  // Question Modal States
  const [questionFormOpen, setQuestionFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<IInterviewQuestion | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<IInterviewQuestion | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);

  // Query filters (memoized to prevent unnecessary query key churn)
  const noteFilters = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      category: categoryFilter !== "all" ? (categoryFilter as NoteCategory) : undefined,
      isBookmarked: onlyBookmarked ? true : undefined,
      isArchived: onlyArchived ? true : false,
    }),
    [debouncedSearch, categoryFilter, onlyBookmarked, onlyArchived]
  );

  const questionFilters = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      difficulty: difficultyFilter !== "all" ? (difficultyFilter as QuestionDifficulty) : undefined,
      isBookmarked: onlyBookmarked ? true : undefined,
      isArchived: onlyArchived ? true : false,
    }),
    [debouncedSearch, difficultyFilter, onlyBookmarked, onlyArchived]
  );

  // Queries
  const { data: notesData, isLoading: notesLoading } = useNotes(noteFilters);
  const { data: questionsData, isLoading: questionsLoading } = useInterviewQuestions(questionFilters);

  // Mutations
  const {
    createNote,
    updateNote,
    deleteNote,
    togglePin,
    toggleBookmark: toggleNoteBookmark,
    archiveNote,
    restoreNote,
    isCreating: isCreatingNote,
    isUpdating: isUpdatingNote,
  } = useNoteMutations();

  const {
    createQuestion,
    updateQuestion,
    deleteQuestion,
    toggleBookmark: toggleQuestionBookmark,
    reviewQuestion,
    isCreating: isCreatingQuestion,
    isUpdating: isUpdatingQuestion,
  } = useInterviewQuestionMutations();

  const notes = notesData?.notes || [];
  const questions = questionsData?.questions || [];

    // Export note handler
  const handleExportNote = async (id: string, format: "markdown" | "text") => {
    try {
      const exportData = await NotesApi.exportNote(id);
      const blob = new Blob([exportData.content], { type: exportData.mimeType || "text/plain" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = exportData.filename || `note-${id}.${format === "markdown" ? "md" : "txt"}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error("Export failed:", err);
    }
  };

  const handleUpdateNoteReviewStatus = async (id: string, status: ReviewStatus) => {
    await updateNote({ id, input: { reviewStatus: status } });
    if (selectedNote && selectedNote._id === id) {
      setSelectedNote({ ...selectedNote, reviewStatus: status });
    }
  };

  const handleUpdateQuestionReviewStatus = async (id: string, status: ReviewStatus) => {
    await reviewQuestion({ id, input: { reviewStatus: status } });
    if (selectedQuestion && selectedQuestion._id === id) {
      setSelectedQuestion({ ...selectedQuestion, reviewStatus: status });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Knowledge & Interview Prep"
        description="Comprehensive technical notes, interview question bank, and spaced repetition revision engine."
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingQuestion(null);
                setQuestionFormOpen(true);
              }}
              className="gap-1.5 text-xs h-9"
            >
              <HelpCircle className="h-4 w-4 text-indigo-500" />
              Add Question
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingNote(null);
                setNoteFormOpen(true);
              }}
              className="gap-1.5 text-xs h-9 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              New Note
            </Button>
          </div>
        }
      />

      {/* Main Tabs Navigation */}
      {/* Main Tabs Navigation */}
      <div className="flex items-center justify-between gap-3 border-b border-border/80 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1 max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all shrink-0 ${
              activeTab === "notes"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Notes Library</span>
            <Badge
              variant="secondary"
              className={`ml-1 text-[10px] px-1.5 py-0.2 shrink-0 ${
                activeTab === "notes" ? "bg-primary-foreground/20 text-primary-foreground" : ""
              }`}
            >
              {notesData?.total ?? notes.length}
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("questions")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all shrink-0 ${
              activeTab === "questions"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            }`}
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>Question Bank</span>
            <Badge
              variant="secondary"
              className={`ml-1 text-[10px] px-1.5 py-0.2 shrink-0 ${
                activeTab === "questions" ? "bg-primary-foreground/20 text-primary-foreground" : ""
              }`}
            >
              {questionsData?.total ?? questions.length}
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("revisions")}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all shrink-0 ${
              activeTab === "revisions"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" />
            <span>Revision Center</span>
          </button>
        </div>

        {/* Layout toggle (for notes/questions) */}
        {activeTab !== "revisions" && (
          <div className="hidden sm:flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/60 shrink-0">
            <button
              type="button"
              onClick={() => setViewLayout("grid")}
              className={`p-1.5 rounded ${viewLayout === "grid" ? "bg-background shadow-xs text-foreground" : "text-muted-foreground"}`}
              title="Grid layout"
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewLayout("list")}
              className={`p-1.5 rounded ${viewLayout === "list" ? "bg-background shadow-xs text-foreground" : "text-muted-foreground"}`}
              title="List layout"
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar (Active for Notes and Questions) */}
      {activeTab !== "revisions" && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 bg-card p-3 rounded-xl border border-border/70 shadow-xs">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === "notes"
                  ? "Search notes by title, tag, or concepts..."
                  : "Search interview questions by title or topic..."
              }
              className="pl-9 text-xs h-9 bg-background"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Category Filter for Notes */}
            {activeTab === "notes" && (
              <div className="w-full sm:w-[180px] min-w-0">
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="text-xs h-9"
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {/* Difficulty Filter for Questions */}
            {activeTab === "questions" && (
              <div className="w-full sm:w-[160px] min-w-0">
                <Select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  className="text-xs h-9"
                >
                  <option value="all">All Difficulties</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </div>
            )}

            {/* Quick Filter Buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                variant={onlyBookmarked ? "default" : "outline"}
                size="sm"
                onClick={() => setOnlyBookmarked(!onlyBookmarked)}
                className="h-9 text-xs gap-1.5"
              >
                <Bookmark className={`h-3.5 w-3.5 ${onlyBookmarked ? "fill-current" : ""}`} />
                <span className="hidden sm:inline">Bookmarked</span>
              </Button>

              <Button
                type="button"
                variant={onlyArchived ? "default" : "outline"}
                size="sm"
                onClick={() => setOnlyArchived(!onlyArchived)}
                className="h-9 text-xs gap-1.5"
              >
                <Archive className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Archived</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 1: Notes Library */}
      {activeTab === "notes" && (
        <div>
          {notesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
          ) : notes.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No technical notes found"
              description={
                search || categoryFilter !== "all" || onlyBookmarked
                  ? "Try clearing your filters or search term to see more notes."
                  : "Document your core engineering knowledge, system designs, and cheatsheets."
              }
              actionLabel="Create Your First Note"
              onAction={() => {
                setEditingNote(null);
                setNoteFormOpen(true);
              }}
            />
          ) : (
            <div
              className={`grid gap-4 ${
                viewLayout === "grid"
                  ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                  : "grid-cols-1"
              }`}
            >
              {notes.map((note) => (
                <NoteCard
                  key={note._id}
                  note={note}
                  onSelect={(n) => setSelectedNote(n)}
                  onEdit={(n) => {
                    setEditingNote(n);
                    setNoteFormOpen(true);
                  }}
                  onDelete={(id) => deleteNote(id)}
                  onTogglePin={(id) => togglePin(id)}
                  onToggleBookmark={(id) => toggleNoteBookmark(id)}
                  onArchive={(id) => archiveNote(id)}
                  onRestore={(id) => restoreNote(id)}
                  onExport={(id, format) => handleExportNote(id, format)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Question Bank */}
      {activeTab === "questions" && (
        <div>
          {questionsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : questions.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="No interview questions found"
              description={
                search || difficultyFilter !== "all" || onlyBookmarked
                  ? "Try adjusting your filters or search query."
                  : "Start preparing for high-bar technical interviews by adding core questions and answers."
              }
              actionLabel="Add Technical Question"
              onAction={() => {
                setEditingQuestion(null);
                setQuestionFormOpen(true);
              }}
            />
          ) : (
            <div
              className={`grid gap-4 ${
                viewLayout === "grid" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
              }`}
            >
              {questions.map((q) => (
                <QuestionCard
                  key={q._id}
                  question={q}
                  onSelect={(question) => setSelectedQuestion(question)}
                  onEdit={(question) => {
                    setEditingQuestion(question);
                    setQuestionFormOpen(true);
                  }}
                  onDelete={(id) => deleteQuestion(id)}
                  onToggleBookmark={(id) => toggleQuestionBookmark(id)}
                  onReview={(id, status) => handleUpdateQuestionReviewStatus(id, status)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Revision Center */}
      {activeTab === "revisions" && (
        <RevisionQueue
          onSelectNote={async (id) => {
            const found = notes.find((n) => n._id === id);
            if (found) {
              setSelectedNote(found);
            } else {
              try {
                const note = await NotesApi.getNote(id);
                if (note) setSelectedNote(note);
              } catch (e) {
                console.error(e);
              }
            }
          }}
          onSelectQuestion={async (id) => {
            const found = questions.find((q) => q._id === id);
            if (found) {
              setSelectedQuestion(found);
            } else {
              try {
                const question = await NotesApi.getQuestion(id);
                if (question) setSelectedQuestion(question);
              } catch (e) {
                console.error(e);
              }
            }
          }}
        />
      )}

      {/* Note Form Modal */}
      <NoteFormModal
        open={noteFormOpen}
        onOpenChange={setNoteFormOpen}
        initialData={editingNote}
        onSubmit={async (data) => {
          if (editingNote) {
            await updateNote({ id: editingNote._id, input: data });
          } else {
            await createNote(data as any);
          }
        }}
        isSubmitting={isCreatingNote || isUpdatingNote}
      />

      {/* Note Detail Modal */}
      <NoteDetailView
        note={selectedNote}
        open={!!selectedNote}
        onOpenChange={(v) => !v && setSelectedNote(null)}
        onEdit={(n) => {
          setSelectedNote(null);
          setEditingNote(n);
          setNoteFormOpen(true);
        }}
        onDelete={(id) => deleteNote(id)}
        onTogglePin={(id) => togglePin(id)}
        onToggleBookmark={(id) => toggleNoteBookmark(id)}
        onExport={(id, format) => handleExportNote(id, format)}
        onUpdateReviewStatus={handleUpdateNoteReviewStatus}
      />

      {/* Question Form Modal */}
      <QuestionFormModal
        open={questionFormOpen}
        onOpenChange={setQuestionFormOpen}
        initialData={editingQuestion}
        onSubmit={async (data) => {
          if (editingQuestion) {
            await updateQuestion({ id: editingQuestion._id, input: data });
          } else {
            await createQuestion(data as any);
          }
        }}
        isSubmitting={isCreatingQuestion || isUpdatingQuestion}
      />

      {/* Question Detail Modal */}
      <QuestionDetailModal
        question={selectedQuestion}
        open={!!selectedQuestion}
        onOpenChange={(v) => !v && setSelectedQuestion(null)}
        onEdit={(q) => {
          setSelectedQuestion(null);
          setEditingQuestion(q);
          setQuestionFormOpen(true);
        }}
        onDelete={(id) => deleteQuestion(id)}
        onToggleBookmark={(id) => toggleQuestionBookmark(id)}
        onReview={handleUpdateQuestionReviewStatus}
      />
    </div>
  );
}

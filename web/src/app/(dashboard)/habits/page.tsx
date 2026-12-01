"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  useHabits,
  useTodayHabits,
  useHabitSummary,
  useHabitMutations,
  HabitCard,
  HabitSummaryBar,
  HabitWeeklyView,
  IHabitWithStatus,
  HabitTab,
} from "@/features/habits";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

const HabitDialog = dynamic(
  () => import("@/features/habits/components/HabitDialog").then((m) => m.HabitDialog),
  { ssr: false }
);
const HabitDetailDialog = dynamic(
  () => import("@/features/habits/components/HabitDetailDialog").then((m) => m.HabitDetailDialog),
  { ssr: false }
);
const HabitDeleteDialog = dynamic(
  () => import("@/features/habits/components/HabitDeleteDialog").then((m) => m.HabitDeleteDialog),
  { ssr: false }
);
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Flame,
  Plus,
  Search,
  CheckCircle2,
  Calendar,
  Sparkles,
  Archive,
  Layers,
} from "lucide-react";
import { getLocalDateKey } from "@/server/utils/date.utils";

export default function HabitsPage() {
  const [activeTab, setActiveTab] = useState<HabitTab>("today");
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const debouncedSearch = useDebouncedValue(search, 300);

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [habitToEdit, setHabitToEdit] = useState<IHabitWithStatus | null>(null);
  const [habitToDetail, setHabitToDetail] = useState<IHabitWithStatus | null>(null);
  const [habitToDelete, setHabitToDelete] = useState<IHabitWithStatus | null>(null);

  const todayKey = getLocalDateKey(new Date());

  // Data queries
  const { data: todayData, isLoading: todayLoading } = useTodayHabits();
  const { data: summary } = useHabitSummary();
  const { data: allActiveHabits = [], isLoading: allLoading } = useHabits({
    category,
    archived: "false",
    search: debouncedSearch,
  });
  const { data: archivedHabits = [], isLoading: archivedLoading } = useHabits({
    category,
    archived: "true",
    search: debouncedSearch,
  });

  // Mutations
  const {
    logHabit,
    undoLog,
    archiveHabit,
    restoreHabit,
    isLogging,
    isUndoing,
  } = useHabitMutations();

  const handleComplete = async (habitId: string, dateKey = todayKey) => {
    await logHabit({ id: habitId, input: { dateKey, status: "completed" } });
  };

  const handleSkip = async (habitId: string, dateKey = todayKey) => {
    await logHabit({ id: habitId, input: { dateKey, status: "skipped" } });
  };

  const handleUndo = async (habitId: string, dateKey = todayKey) => {
    await undoLog({ id: habitId, dateKey });
  };

  const handleEdit = (habit: IHabitWithStatus) => {
    setHabitToEdit(habit);
    setIsCreateOpen(true);
  };

  const handleArchive = async (habit: IHabitWithStatus) => {
    await archiveHabit(habit._id);
  };

  const handleRestore = async (habit: IHabitWithStatus) => {
    await restoreHabit(habit._id);
  };

  // Filter today's habits by category & search
  const todayHabits = (todayData?.habits || []).filter((h) => {
    if (category !== "all" && h.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        h.name.toLowerCase().includes(q) || (h.description || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5 pb-8">
      {/* Page Header */}
      <PageHeader
        title="Habits & Compounding Streaks"
        description="Daily micro-disciplines, consistency tracking, and momentum management."
      >
        <Button
          onClick={() => {
            setHabitToEdit(null);
            setIsCreateOpen(true);
          }}
          size="sm"
          className="gap-1.5 h-9 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Establish Habit</span>
        </Button>
      </PageHeader>

      {/* Summary Discipline Bar */}
      <HabitSummaryBar
        totalScheduled={todayData?.totalScheduled || 0}
        totalCompleted={todayData?.totalCompleted || 0}
        totalPending={todayData?.totalPending || 0}
        progressPercentage={todayData?.progressPercentage || 0}
        bestStreakOverall={summary?.bestStreakOverall || 0}
      />

      {/* Navigation Tabs & Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        {/* Tab Switcher */}
        <div className="flex items-center gap-1 border border-border bg-muted/40 p-1 rounded-xl text-xs overflow-x-auto scrollbar-none -mx-1 px-1 max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab("today")}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === "today"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Today&apos;s Checklist ({todayData?.totalScheduled || 0})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("weekly")}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === "weekly"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Weekly Consistency
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === "all"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All Habits ({allActiveHabits.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("archived")}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
              activeTab === "archived"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Archived ({archivedHabits.length})
          </button>
        </div>

        {/* Filters: Category and Search */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative w-full sm:w-48">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search habits..."
              className="pl-8 h-8 text-xs"
            />
          </div>

          {/* Category Dropdown */}
          <div className="w-32 shrink-0">
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-8 text-xs"
            >
              <option value="all">All Categories</option>
              <option value="Health">Health</option>
              <option value="Fitness">Fitness</option>
              <option value="Learning">Learning</option>
              <option value="Career">Career</option>
              <option value="Personal">Personal</option>
              <option value="Finance">Finance</option>
              <option value="Other">Other</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Tab 1: Today's Checklist */}
      {activeTab === "today" && (
        <div className="space-y-3">
          {todayHabits.length === 0 ? (
            <EmptyState
              icon={Flame}
              title="No habits scheduled for today"
              description="Your discipline calendar is open for today. Establish a new routine or check your weekly schedule."
              actionLabel="Establish Habit"
              onAction={() => {
                setHabitToEdit(null);
                setIsCreateOpen(true);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {todayHabits.map((habit) => (
                <HabitCard
                  key={habit._id}
                  habit={habit}
                  onComplete={handleComplete}
                  onSkip={handleSkip}
                  onUndo={handleUndo}
                  onSelect={(h) => setHabitToDetail(h)}
                  isLoading={isLogging || isUndoing}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Weekly Matrix */}
      {activeTab === "weekly" && (
        <HabitWeeklyView
          habits={allActiveHabits}
          onComplete={handleComplete}
          onUndo={handleUndo}
          onSelectHabit={(h) => setHabitToDetail(h)}
        />
      )}

      {/* Tab 3: All Active Habits */}
      {activeTab === "all" && (
        <div className="space-y-3">
          {allActiveHabits.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No active habits established"
              description="Build foundational routines that compound into exceptional long-term outcomes."
              actionLabel="Establish First Habit"
              onAction={() => {
                setHabitToEdit(null);
                setIsCreateOpen(true);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {allActiveHabits.map((habit) => (
                <HabitCard
                  key={habit._id}
                  habit={habit}
                  onComplete={handleComplete}
                  onSkip={handleSkip}
                  onUndo={handleUndo}
                  onSelect={(h) => setHabitToDetail(h)}
                  isLoading={isLogging || isUndoing}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Archived Habits */}
      {activeTab === "archived" && (
        <div className="space-y-3">
          {archivedHabits.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="No archived habits"
              description="When you pause or retire a routine, archive it to retain all historical streak logs."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {archivedHabits.map((habit) => (
                <HabitCard
                  key={habit._id}
                  habit={habit}
                  onComplete={handleComplete}
                  onSkip={handleSkip}
                  onUndo={handleUndo}
                  onSelect={(h) => setHabitToDetail(h)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Habit Dialog */}
      <HabitDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        habitToEdit={habitToEdit}
      />

      {/* Habit Details Dialog (Heatmap & Stats) */}
      <HabitDetailDialog
        open={!!habitToDetail}
        onOpenChange={(open: boolean) => !open && setHabitToDetail(null)}
        habit={habitToDetail}
        onEdit={handleEdit}
        onArchive={handleArchive}
        onRestore={handleRestore}
        onDelete={(h: IHabitWithStatus) => setHabitToDelete(h)}
      />

      {/* Habit Delete Confirmation Dialog */}
      <HabitDeleteDialog
        open={!!habitToDelete}
        onOpenChange={(open: boolean) => !open && setHabitToDelete(null)}
        habit={habitToDelete}
      />
    </div>
  );
}

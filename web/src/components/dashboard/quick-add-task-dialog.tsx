"use client";

import React, { useState } from "react";
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Select } from "../ui/select";
import { Sparkles, Wand2, Loader2 } from "lucide-react";
import { TaskPriority, TaskCategory } from "@/types";
import { useTaskMutations } from "@/features/tasks";
import { parseQuickAddWithAiAction } from "@/app/actions/ai.actions";

interface QuickAddTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTaskCreated?: () => void;
}

function getLocalTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function QuickAddTaskDialog({
  open,
  onOpenChange,
  onTaskCreated,
}: QuickAddTaskDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [category, setCategory] = useState<TaskCategory>("work");
  const [dueAt, setDueAt] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiParsing, setAiParsing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const { createTask, isCreating } = useTaskMutations();

  const handleAiFill = async () => {
    if (!aiPrompt.trim() || aiParsing) return;
    setAiParsing(true);
    setAiError(null);
    try {
      const res = await parseQuickAddWithAiAction(aiPrompt, getLocalTodayKey());
      if (!res.configured || !res.parsed) {
        setAiError("Add GEMINI_API_KEY to web/.env.local to use AI Auto-Fill.");
        return;
      }
      const p = res.parsed;
      if (p.entityType === "task") {
        setTitle(p.title);
        setDescription(p.description || "");
        setPriority(p.priority);
        setCategory(p.category);
        setDueAt(`${p.dueDateKey}T12:00`);
      } else if (p.entityType === "interview") {
        setTitle(`${p.companyName} — ${p.position} (${p.roundName})`);
        setCategory("work");
        setPriority("high");
        setDueAt(`${p.interviewDateKey}T${p.interviewTime || "12:00"}`);
      } else {
        setTitle(p.name);
        setCategory("finance");
        setPriority("medium");
        setDueAt(`${p.nextBillingDateKey}T10:00`);
      }
    } catch (err: any) {
      setAiError(err.message || "Could not parse with Gemini.");
    } finally {
      setAiParsing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isCreating) return;

    try {
      const dueDateKey = dueAt ? dueAt.split("T")[0] : getLocalTodayKey();

      await createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        dueDateKey,
        dueAt: dueAt ? new Date(dueAt).toISOString() : new Date(`${dueDateKey}T12:00:00`).toISOString(),
        status: "todo",
      });

      setTitle("");
      setDescription("");
      setPriority("medium");
      setCategory("work");
      setDueAt("");
      onOpenChange(false);
      onTaskCreated?.();
    } catch (error) {
      console.error("Failed to create task:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <form onSubmit={handleSubmit}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Quick Add Task
          </DialogTitle>
          <DialogDescription>
            Create an actionable task with priority and scheduling.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-2">
          <div className="p-2.5 rounded-lg border border-primary/25 bg-primary/5 space-y-1.5">
            <div className="flex items-center gap-2">
              <Input
                placeholder="AI Auto-Fill: e.g. Prep Redis caching tomorrow high priority..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="text-xs h-8 flex-1"
                disabled={aiParsing || isCreating}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 px-2.5 text-xs gap-1 shrink-0"
                onClick={handleAiFill}
                disabled={aiParsing || !aiPrompt.trim() || isCreating}
              >
                {aiParsing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5 text-primary" />
                )}
                <span>{aiParsing ? "..." : "AI Fill"}</span>
              </Button>
            </div>
            {aiError && <p className="text-[11px] text-amber-500">{aiError}</p>}
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Task Title <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="e.g. Implement Distributed Cache with Redis"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
              disabled={isCreating}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Description / Notes (Optional)
            </label>
            <Textarea
              rows={3}
              placeholder="Add key context, acceptance criteria or links..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isCreating}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Priority
              </label>
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                disabled={isCreating}
              >
                <option value="urgent">🔴 Urgent</option>
                <option value="high">🟠 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </Select>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Category
              </label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                disabled={isCreating}
              >
                <option value="work">Work</option>
                <option value="personal">Personal</option>
                <option value="study">Study</option>
                <option value="health">Health</option>
                <option value="finance">Finance</option>
                <option value="other">Other</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">
              Due Date & Time
            </label>
            <Input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              disabled={isCreating}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isCreating}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={!title.trim() || isCreating}>
            {isCreating ? "Creating..." : "Create Task"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

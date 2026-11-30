import { test, describe } from "node:test";
import assert from "node:assert";
import { z } from "zod";

// --- Validation schemas ---
const NOTE_CATEGORIES = [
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

const NOTE_TYPES = ["concept", "cheatsheet", "system_design", "code_snippet", "summary"];
const REVIEW_STATUSES = ["not_started", "learning", "needs_revision", "mastered"];
const QUESTION_DIFFICULTIES = ["beginner", "intermediate", "advanced"];

const createNoteSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  category: z.enum(NOTE_CATEGORIES),
  noteType: z.enum(NOTE_TYPES).default("concept"),
  contentMarkdown: z.string().max(100000).default(""),
  tags: z.array(z.string().min(1).max(50)).default([]),
  reviewStatus: z.enum(REVIEW_STATUSES).default("not_started"),
  nextReviewAt: z.union([z.string().datetime(), z.date()]).optional().nullable(),
  isPinned: z.boolean().default(false),
  isBookmarked: z.boolean().default(false),
});

const createQuestionSchema = z.object({
  title: z.string().min(1).max(200),
  question: z.string().min(1).max(2000),
  answerMarkdown: z.string().min(1).max(100000),
  technology: z.string().min(1).max(100),
  topic: z.string().max(100).optional(),
  difficulty: z.enum(QUESTION_DIFFICULTIES).default("intermediate"),
  codeExample: z.string().max(50000).optional(),
  tags: z.array(z.string().min(1).max(50)).default([]),
  reviewStatus: z.enum(REVIEW_STATUSES).default("not_started"),
  nextReviewAt: z.union([z.string().datetime(), z.date()]).optional().nullable(),
  isBookmarked: z.boolean().default(false),
});

const reviewQuestionSchema = z.object({
  status: z.enum(REVIEW_STATUSES),
  nextReviewAt: z.union([z.string().datetime(), z.date()]).optional(),
});

// --- Mock Repositories for In-Memory Testing ---
class MockNotesRepository {
  constructor() {
    this.notes = [];
    this.questions = [];
  }

  reset() {
    this.notes = [];
    this.questions = [];
  }

  // --- Notes Operations ---
  async createNote(userId, input) {
    const note = {
      _id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      title: input.title,
      description: input.description || "",
      category: input.category,
      noteType: input.noteType || "concept",
      contentMarkdown: input.contentMarkdown || "",
      tags: input.tags || [],
      isPinned: input.isPinned || false,
      isBookmarked: input.isBookmarked || false,
      isArchived: false,
      status: "active",
      reviewStatus: input.reviewStatus || "not_started",
      lastReviewedAt: null,
      nextReviewAt: input.nextReviewAt ? new Date(input.nextReviewAt).toISOString() : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.notes.unshift(note);
    return { ...note };
  }

  async findNoteById(userId, noteId) {
    const note = this.notes.find((n) => n._id === noteId && n.userId === userId);
    return note ? { ...note } : null;
  }

  async updateNote(userId, noteId, input) {
    const idx = this.notes.findIndex((n) => n._id === noteId && n.userId === userId);
    if (idx === -1) return null;

    const existing = this.notes[idx];
    const updated = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.notes[idx] = updated;
    return { ...updated };
  }

  async deleteNote(userId, noteId) {
    const idx = this.notes.findIndex((n) => n._id === noteId && n.userId === userId);
    if (idx === -1) return false;
    this.notes.splice(idx, 1);
    return true;
  }

  async togglePin(userId, noteId) {
    const note = await this.findNoteById(userId, noteId);
    if (!note) return null;
    return this.updateNote(userId, noteId, { isPinned: !note.isPinned });
  }

  async toggleBookmark(userId, noteId) {
    const note = await this.findNoteById(userId, noteId);
    if (!note) return null;
    return this.updateNote(userId, noteId, { isBookmarked: !note.isBookmarked });
  }

  async archiveNote(userId, noteId) {
    return this.updateNote(userId, noteId, { isArchived: true, status: "archived" });
  }

  async restoreNote(userId, noteId) {
    return this.updateNote(userId, noteId, { isArchived: false, status: "active" });
  }

  async findNotes(userId, filter = {}) {
    return this.notes
      .filter((n) => {
        if (n.userId !== userId) return false;
        if (filter.isArchived !== undefined && n.isArchived !== filter.isArchived) return false;
        if (filter.category && filter.category !== "all" && n.category !== filter.category) return false;
        if (filter.isBookmarked !== undefined && n.isBookmarked !== filter.isBookmarked) return false;
        if (filter.isPinned !== undefined && n.isPinned !== filter.isPinned) return false;
        if (filter.reviewStatus && n.reviewStatus !== filter.reviewStatus) return false;
        if (filter.search) {
          const q = filter.search.toLowerCase();
          const matchTitle = n.title.toLowerCase().includes(q);
          const matchDesc = n.description?.toLowerCase().includes(q);
          const matchContent = n.contentMarkdown?.toLowerCase().includes(q);
          const matchTags = n.tags?.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchContent && !matchTags) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }

  // --- Questions Operations ---
  async createQuestion(userId, input) {
    const q = {
      _id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      title: input.title,
      question: input.question,
      answerMarkdown: input.answerMarkdown,
      technology: input.technology,
      topic: input.topic || "",
      difficulty: input.difficulty || "intermediate",
      codeExample: input.codeExample || "",
      tags: input.tags || [],
      isBookmarked: input.isBookmarked || false,
      isArchived: false,
      reviewStatus: input.reviewStatus || "not_started",
      lastReviewedAt: null,
      nextReviewAt: input.nextReviewAt ? new Date(input.nextReviewAt).toISOString() : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.questions.unshift(q);
    return { ...q };
  }

  async findQuestionById(userId, qId) {
    const q = this.questions.find((x) => x._id === qId && x.userId === userId);
    return q ? { ...q } : null;
  }

  async updateQuestion(userId, qId, input) {
    const idx = this.questions.findIndex((x) => x._id === qId && x.userId === userId);
    if (idx === -1) return null;
    const existing = this.questions[idx];
    const updated = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.questions[idx] = updated;
    return { ...updated };
  }

  async deleteQuestion(userId, qId) {
    const idx = this.questions.findIndex((x) => x._id === qId && x.userId === userId);
    if (idx === -1) return false;
    this.questions.splice(idx, 1);
    return true;
  }

  async toggleQuestionBookmark(userId, qId) {
    const q = await this.findQuestionById(userId, qId);
    if (!q) return null;
    return this.updateQuestion(userId, qId, { isBookmarked: !q.isBookmarked });
  }

  async reviewQuestion(userId, qId, status, nextReviewAt) {
    const now = new Date();
    let calculatedNext = nextReviewAt;
    if (!calculatedNext) {
      const daysToAdd = status === "mastered" ? 14 : status === "needs_revision" ? 1 : 3;
      const d = new Date(now);
      d.setDate(d.getDate() + daysToAdd);
      calculatedNext = d.toISOString();
    }

    return this.updateQuestion(userId, qId, {
      reviewStatus: status,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: calculatedNext,
    });
  }

  async findQuestions(userId, filter = {}) {
    return this.questions.filter((q) => {
      if (q.userId !== userId) return false;
      if (filter.isArchived !== undefined && q.isArchived !== filter.isArchived) return false;
      if (filter.difficulty && filter.difficulty !== "all" && q.difficulty !== filter.difficulty) return false;
      if (filter.technology && q.technology.toLowerCase() !== filter.technology.toLowerCase()) return false;
      if (filter.isBookmarked !== undefined && q.isBookmarked !== filter.isBookmarked) return false;
      if (filter.reviewStatus && q.reviewStatus !== filter.reviewStatus) return false;
      if (filter.search) {
        const query = filter.search.toLowerCase();
        const matchTitle = q.title.toLowerCase().includes(query);
        const matchPrompt = q.question.toLowerCase().includes(query);
        const matchAnswer = q.answerMarkdown.toLowerCase().includes(query);
        const matchTopic = q.topic?.toLowerCase().includes(query);
        const matchTags = q.tags?.some((t) => t.toLowerCase().includes(query));
        if (!matchTitle && !matchPrompt && !matchAnswer && !matchTopic && !matchTags) return false;
      }
      return true;
    });
  }

  // --- Revisions Aggregation ---
  async getRevisionQueue(userId, filter = {}) {
    const [notes, questions] = await Promise.all([
      this.findNotes(userId, { isArchived: false }),
      this.findQuestions(userId, { isArchived: false }),
    ]);

    const now = new Date();
    const items = [];

    for (const n of notes) {
      const isDue = n.nextReviewAt && new Date(n.nextReviewAt) <= now;
      const needsRev = n.reviewStatus === "needs_revision";
      if (filter.dueOnly && !isDue && !needsRev) continue;
      if (filter.reviewStatus && n.reviewStatus !== filter.reviewStatus) continue;

      items.push({
        _id: n._id,
        type: "note",
        title: n.title,
        technologyOrCategory: n.category,
        reviewStatus: n.reviewStatus,
        lastReviewedAt: n.lastReviewedAt,
        nextReviewAt: n.nextReviewAt,
        createdAt: n.createdAt,
      });
    }

    for (const q of questions) {
      const isDue = q.nextReviewAt && new Date(q.nextReviewAt) <= now;
      const needsRev = q.reviewStatus === "needs_revision";
      if (filter.dueOnly && !isDue && !needsRev) continue;
      if (filter.reviewStatus && q.reviewStatus !== filter.reviewStatus) continue;

      items.push({
        _id: q._id,
        type: "question",
        title: q.title || q.question,
        technologyOrCategory: q.technology,
        reviewStatus: q.reviewStatus,
        lastReviewedAt: q.lastReviewedAt,
        nextReviewAt: q.nextReviewAt,
        createdAt: q.createdAt,
      });
    }

    // Sort by due urgency (due items first, then by nextReviewAt or createdAt)
    items.sort((a, b) => {
      const aDue = a.nextReviewAt ? new Date(a.nextReviewAt).getTime() : Infinity;
      const bDue = b.nextReviewAt ? new Date(b.nextReviewAt).getTime() : Infinity;
      return aDue - bDue;
    });

    return items;
  }

  async getRevisionSummary(userId) {
    const [notes, questions] = await Promise.all([
      this.findNotes(userId, { isArchived: false }),
      this.findQuestions(userId, { isArchived: false }),
    ]);

    const now = new Date();
    let dueForRevision = 0;
    let masteredCount = 0;
    let learningCount = 0;
    let needsRevisionCount = 0;

    for (const n of notes) {
      if (n.reviewStatus === "mastered") masteredCount++;
      if (n.reviewStatus === "learning") learningCount++;
      if (n.reviewStatus === "needs_revision") needsRevisionCount++;
      if (n.reviewStatus === "needs_revision" || (n.nextReviewAt && new Date(n.nextReviewAt) <= now)) {
        dueForRevision++;
      }
    }

    for (const q of questions) {
      if (q.reviewStatus === "mastered") masteredCount++;
      if (q.reviewStatus === "learning") learningCount++;
      if (q.reviewStatus === "needs_revision") needsRevisionCount++;
      if (q.reviewStatus === "needs_revision" || (q.nextReviewAt && new Date(q.nextReviewAt) <= now)) {
        dueForRevision++;
      }
    }

    return {
      totalNotes: notes.length,
      totalQuestions: questions.length,
      totalItems: notes.length + questions.length,
      dueForRevision,
      masteredCount,
      learningCount,
      needsRevisionCount,
    };
  }
}

// --- Export Markdown Generator ---
function generateExportContent(note, format = "markdown") {
  if (format === "text") {
    return `Title: ${note.title}\nCategory: ${note.category}\nReview Status: ${note.reviewStatus}\nTags: ${note.tags?.join(", ") || "None"}\n\n${note.contentMarkdown}`;
  }

  return `---
title: "${note.title.replace(/"/g, '\\"')}"
category: "${note.category}"
noteType: "${note.noteType || "concept"}"
reviewStatus: "${note.reviewStatus}"
tags: [${(note.tags || []).map((t) => `"${t}"`).join(", ")}]
createdAt: "${note.createdAt}"
updatedAt: "${note.updatedAt}"
---

# ${note.title}

${note.description ? `> ${note.description}\n` : ""}
${note.contentMarkdown}
`;
}

// --- XSS Neutralizer Utility ---
function sanitizeMarkdown(input) {
  // Neutralizes script tags, iframes, and javascript: links (HTML and Markdown)
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/\]\(\s*javascript:[^)]*\)/gi, "](#)")
    .replace(/href=["']?javascript:[^"'>]+["']?/gi, 'href="#"')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "");
}

// ==========================================
// TEST SUITE
// ==========================================
describe("DAYFLOW — PHASE 7: Notes & Knowledge Management Test Suite", () => {
  const repo = new MockNotesRepository();
  const USER_A = "user_clerk_eng_01";
  const USER_B = "user_clerk_eng_02";

  // 1. Zod Validation & Schema Checks
  describe("1. Note & Question Validation Schemas", () => {
    test("createNoteSchema accepts valid 17 categories and fields", () => {
      for (const cat of NOTE_CATEGORIES) {
        const payload = {
          title: `Deep dive into ${cat}`,
          description: `Comprehensive reference for ${cat}`,
          category: cat,
          noteType: "concept",
          contentMarkdown: `# ${cat} Guide\nDetailed architectural overview.`,
          tags: [cat, "engineering"],
          reviewStatus: "learning",
        };
        const parsed = createNoteSchema.safeParse(payload);
        assert.strictEqual(parsed.success, true, `Failed validation for category: ${cat}`);
      }
    });

    test("createNoteSchema rejects invalid categories and empty titles", () => {
      const invalidCat = createNoteSchema.safeParse({
        title: "Test Note",
        category: "invalid_category",
        contentMarkdown: "Content",
      });
      assert.strictEqual(invalidCat.success, false);

      const emptyTitle = createNoteSchema.safeParse({
        title: "",
        category: "javascript",
        contentMarkdown: "Content",
      });
      assert.strictEqual(emptyTitle.success, false);
    });

    test("createQuestionSchema validates difficulties, answers, and tags", () => {
      const valid = createQuestionSchema.safeParse({
        title: "Explain React Reconciliation",
        question: "How does the React Fiber reconciliation diffing algorithm work in React 18+?",
        answerMarkdown: "## React Fiber\nFiber uses linked list work tags with time-slicing.",
        technology: "React.js",
        topic: "Core Engine",
        difficulty: "advanced",
        tags: ["react", "fiber", "reconciliation"],
      });
      assert.strictEqual(valid.success, true);
    });

    test("createQuestionSchema rejects missing answerMarkdown or question", () => {
      const missingAnswer = createQuestionSchema.safeParse({
        title: "Missing Answer Question",
        question: "What is closure?",
        technology: "JavaScript",
      });
      assert.strictEqual(missingAnswer.success, false);
    });
  });

  // 2. Technical Notes CRUD & Lifecycle
  describe("2. Technical Note CRUD, Pinning, Bookmarking & Archival", () => {
    let createdNoteId;

    test("Creates a new technical note with Markdown content", async () => {
      const note = await repo.createNote(USER_A, {
        title: "Distributed Caching with Redis & Cache Aside Pattern",
        description: "Cache-aside vs Read-through vs Write-through architectures.",
        category: "system_design",
        noteType: "system_design",
        contentMarkdown: `## Cache Aside Pattern\n1. Check Redis cache\n2. On miss, query DB\n3. Populate Redis\n\`\`\`typescript\nasync function getCachedUser(id: string) {}\n\`\`\``,
        tags: ["caching", "redis", "system-design"],
        isPinned: false,
        isBookmarked: true,
      });

      assert.ok(note._id);
      assert.strictEqual(note.userId, USER_A);
      assert.strictEqual(note.category, "system_design");
      assert.strictEqual(note.isBookmarked, true);
      assert.strictEqual(note.isArchived, false);
      createdNoteId = note._id;
    });

    test("Finds note by ID and verifies content", async () => {
      const note = await repo.findNoteById(USER_A, createdNoteId);
      assert.ok(note);
      assert.strictEqual(note.title, "Distributed Caching with Redis & Cache Aside Pattern");
      assert.ok(note.contentMarkdown.includes("Cache Aside Pattern"));
    });

    test("Updates note content, tags, and category", async () => {
      const updated = await repo.updateNote(USER_A, createdNoteId, {
        title: "Distributed Caching with Redis & Sentinel HA",
        reviewStatus: "learning",
        tags: ["caching", "redis", "ha", "sentinel"],
      });

      assert.strictEqual(updated.title, "Distributed Caching with Redis & Sentinel HA");
      assert.strictEqual(updated.reviewStatus, "learning");
      assert.strictEqual(updated.tags.length, 4);
    });

    test("Toggles note pin state", async () => {
      const pinned = await repo.togglePin(USER_A, createdNoteId);
      assert.strictEqual(pinned.isPinned, true);

      const unpinned = await repo.togglePin(USER_A, createdNoteId);
      assert.strictEqual(unpinned.isPinned, false);
    });

    test("Toggles note bookmark state", async () => {
      const toggled = await repo.toggleBookmark(USER_A, createdNoteId);
      assert.strictEqual(toggled.isBookmarked, false);

      const rebookmarked = await repo.toggleBookmark(USER_A, createdNoteId);
      assert.strictEqual(rebookmarked.isBookmarked, true);
    });

    test("Archives and restores a note", async () => {
      const archived = await repo.archiveNote(USER_A, createdNoteId);
      assert.strictEqual(archived.isArchived, true);
      assert.strictEqual(archived.status, "archived");

      // Should not show in active notes
      const activeList = await repo.findNotes(USER_A, { isArchived: false });
      assert.ok(!activeList.some((n) => n._id === createdNoteId));

      const restored = await repo.restoreNote(USER_A, createdNoteId);
      assert.strictEqual(restored.isArchived, false);
      assert.strictEqual(restored.status, "active");
    });
  });

  // 3. User Data Isolation & Security
  describe("3. Multi-Tenant User Isolation & Security", () => {
    let noteA;
    let noteB;

    test("USER_A and USER_B have completely isolated notes", async () => {
      noteA = await repo.createNote(USER_A, {
        title: "Confidential System Architecture for Org A",
        category: "system_design",
        contentMarkdown: "Secret topology",
      });

      noteB = await repo.createNote(USER_B, {
        title: "Architecture for Org B",
        category: "database_design",
        contentMarkdown: "Another secret",
      });

      // USER_B cannot find or access USER_A's note
      const accessAttempt = await repo.findNoteById(USER_B, noteA._id);
      assert.strictEqual(accessAttempt, null);

      // USER_B cannot update USER_A's note
      const updateAttempt = await repo.updateNote(USER_B, noteA._id, { title: "Hacked Title" });
      assert.strictEqual(updateAttempt, null);

      // USER_B cannot delete USER_A's note
      const deleteAttempt = await repo.deleteNote(USER_B, noteA._id);
      assert.strictEqual(deleteAttempt, false);

      // Unchanged
      const verified = await repo.findNoteById(USER_A, noteA._id);
      assert.strictEqual(verified.title, "Confidential System Architecture for Org A");
    });
  });

  // 4. Note Search, Filtering & Sorting
  describe("4. Note Search, Filtering, and Pinned Priority Sorting", () => {
    test("Correctly filters notes by category, tag, search query, and floats pinned notes", async () => {
      await repo.createNote(USER_A, {
        title: "Next.js 14 Server Actions & Form Mutations",
        category: "nextjs",
        tags: ["nextjs", "server-actions"],
        isPinned: false,
      });

      await repo.createNote(USER_A, {
        title: "TypeScript Utility Types: Pick, Omit, Extract, Exclude",
        category: "typescript",
        tags: ["typescript", "generics"],
        isPinned: true, // Should float to top
      });

      await repo.createNote(USER_A, {
        title: "MongoDB Indexing Strategies & Compound Indexes",
        category: "mongodb",
        tags: ["mongodb", "database"],
        isPinned: false,
      });

      // Filter by category
      const nextNotes = await repo.findNotes(USER_A, { category: "nextjs", isArchived: false });
      assert.ok(nextNotes.every((n) => n.category === "nextjs"));

      // Filter by search
      const searched = await repo.findNotes(USER_A, { search: "Server Actions", isArchived: false });
      assert.strictEqual(searched.length, 1);
      assert.strictEqual(searched[0].title, "Next.js 14 Server Actions & Form Mutations");

      // Verify pinned note floats first in full list
      const allActive = await repo.findNotes(USER_A, { isArchived: false });
      assert.ok(allActive.length >= 3);
      assert.strictEqual(allActive[0].isPinned, true);
    });
  });

  // 5. Technical Interview Question Bank
  describe("5. Technical Interview Question Bank CRUD & Review Engine", () => {
    let questionId;

    test("Creates an interview question with Markdown solution and code example", async () => {
      const q = await repo.createQuestion(USER_A, {
        title: "Event Loop: Microtasks vs Macrotasks",
        question: "Explain the execution order between process.nextTick, Promise.then, and setTimeout.",
        answerMarkdown: `## Priority Order\n1. Call stack execution\n2. \`process.nextTick\` queue\n3. Microtask queue (Promises)\n4. Macrotask queue (\`setTimeout\`, \`setImmediate\`)`,
        technology: "Node.js",
        topic: "Concurrency",
        difficulty: "advanced",
        codeExample: `Promise.resolve().then(() => console.log('microtask'));\nsetTimeout(() => console.log('macrotask'), 0);`,
        tags: ["event-loop", "nodejs", "async"],
        isBookmarked: true,
      });

      assert.ok(q._id);
      assert.strictEqual(q.technology, "Node.js");
      assert.strictEqual(q.difficulty, "advanced");
      assert.strictEqual(q.reviewStatus, "not_started");
      questionId = q._id;
    });

    test("Reviews question and updates spaced repetition schedule", async () => {
      // Mark as learning (scheduled in 3 days)
      const reviewedLearning = await repo.reviewQuestion(USER_A, questionId, "learning");
      assert.strictEqual(reviewedLearning.reviewStatus, "learning");
      assert.ok(reviewedLearning.lastReviewedAt);
      assert.ok(reviewedLearning.nextReviewAt);

      const nextDate = new Date(reviewedLearning.nextReviewAt);
      const now = new Date();
      const diffDays = Math.round((nextDate.getTime() - now.getTime()) / (1000 * 3600 * 24));
      assert.ok(diffDays >= 2 && diffDays <= 4, `Expected ~3 days, got ${diffDays}`);

      // Mark as mastered (scheduled in 14 days)
      const reviewedMastered = await repo.reviewQuestion(USER_A, questionId, "mastered");
      assert.strictEqual(reviewedMastered.reviewStatus, "mastered");
      const masteredNext = new Date(reviewedMastered.nextReviewAt);
      const diffMastered = Math.round((masteredNext.getTime() - now.getTime()) / (1000 * 3600 * 24));
      assert.ok(diffMastered >= 13 && diffMastered <= 15, `Expected ~14 days, got ${diffMastered}`);
    });

    test("Filters questions by difficulty and technology", async () => {
      await repo.createQuestion(USER_A, {
        title: "Array.prototype.map vs forEach",
        question: "What is the difference between map and forEach in JavaScript?",
        answerMarkdown: "`map` returns a new array, `forEach` executes side-effects.",
        technology: "JavaScript",
        difficulty: "beginner",
      });

      const beginners = await repo.findQuestions(USER_A, { difficulty: "beginner" });
      assert.ok(beginners.length >= 1);
      assert.ok(beginners.every((q) => q.difficulty === "beginner"));

      const nodeQuestions = await repo.findQuestions(USER_A, { technology: "Node.js" });
      assert.ok(nodeQuestions.length >= 1);
      assert.ok(nodeQuestions.every((q) => q.technology === "Node.js"));
    });
  });

  // 6. Revision Queue & Summary Calculation
  describe("6. Revision Center Spaced Repetition Queue & Metrics", () => {
    test("Calculates revision summary and queues due items correctly", async () => {
      // Create a note that is due for revision (past nextReviewAt)
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 2);

      await repo.createNote(USER_A, {
        title: "TCP 3-Way Handshake & 4-Way Termination",
        category: "system_design",
        reviewStatus: "needs_revision",
        nextReviewAt: pastDate.toISOString(),
      });

      const summary = await repo.getRevisionSummary(USER_A);
      assert.ok(summary.totalNotes > 0);
      assert.ok(summary.totalQuestions > 0);
      assert.ok(summary.dueForRevision >= 1);
      assert.ok(summary.needsRevisionCount >= 1);

      // Fetch revision queue
      const queue = await repo.getRevisionQueue(USER_A, { dueOnly: true });
      assert.ok(queue.length >= 1);
      assert.ok(queue.some((i) => i.title.includes("Handshake")));
    });
  });

  // 7. Markdown Export & XSS Sanitization
  describe("7. Markdown Export Generation & XSS Sanitization", () => {
    test("Generates export document with YAML frontmatter for .md format", async () => {
      const sampleNote = {
        _id: "test_export_note",
        title: "React Server Components Architecture",
        description: "Zero bundle size server-rendered components",
        category: "react",
        noteType: "concept",
        reviewStatus: "mastered",
        tags: ["react", "rsc", "nextjs"],
        contentMarkdown: "## RSC Protocol\nRSC streams JSX payloads across the wire.",
        createdAt: "2026-11-20T10:00:00.000Z",
        updatedAt: "2026-11-22T12:00:00.000Z",
      };

      const mdExport = generateExportContent(sampleNote, "markdown");
      assert.ok(mdExport.startsWith("---\ntitle: \"React Server Components Architecture\""));
      assert.ok(mdExport.includes("category: \"react\""));
      assert.ok(mdExport.includes("# React Server Components Architecture"));
      assert.ok(mdExport.includes("Zero bundle size server-rendered components"));
      assert.ok(mdExport.includes("## RSC Protocol"));

      const txtExport = generateExportContent(sampleNote, "text");
      assert.ok(txtExport.startsWith("Title: React Server Components Architecture"));
      assert.ok(txtExport.includes("Category: react"));
    });

    test("Neutralizes malicious XSS script tags, iframes, and javascript: links", () => {
      const maliciousPayload = `
# Engineering Note
<script>alert('XSS Exploit')</script>
<iframe src="http://evil.com"></iframe>
[Click Here](javascript:alert(document.cookie))
<button onclick="stealTokens()">Click Me</button>
Safe markdown text continues here.
      `;

      const sanitized = sanitizeMarkdown(maliciousPayload);
      assert.strictEqual(sanitized.includes("<script>"), false, "Script tags must be stripped");
      assert.strictEqual(sanitized.includes("<iframe"), false, "Iframes must be stripped");
      assert.strictEqual(sanitized.includes("javascript:"), false, "javascript: scheme must be neutralized");
      assert.strictEqual(sanitized.includes("onclick="), false, "Inline event handlers must be stripped");
      assert.ok(sanitized.includes("Safe markdown text continues here."));
    });
  });
});

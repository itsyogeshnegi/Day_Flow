import { test, describe } from "node:test";
import assert from "node:assert";

// In-Memory store simulation reflecting TaskRepository logic
class MockTaskRepository {
  constructor() {
    this.tasks = [];
  }

  reset() {
    this.tasks = [];
  }

  async createTask(userId, input) {
    let dueDateKey = input.dueDateKey || null;
    if (!dueDateKey && input.dueAt) {
      dueDateKey = new Date(input.dueAt).toISOString().split("T")[0];
    }

    const subtasks = (input.subtasks || []).map((s, idx) => ({
      _id: s._id || `sub_${Date.now()}_${idx}`,
      title: s.title,
      isCompleted: !!s.isCompleted,
      completedAt: s.completedAt || null,
    }));

    const newTask = {
      _id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      title: input.title,
      description: input.description || "",
      status: input.status === "pending" ? "todo" : (input.status || "todo"),
      priority: input.priority || "medium",
      category: input.category || "work",
      tags: input.tags || [],
      dueDateKey,
      dueAt: input.dueAt || null,
      scheduledStartAt: input.scheduledStartAt || null,
      scheduledEndAt: input.scheduledEndAt || null,
      completedAt: input.status === "completed" ? new Date().toISOString() : null,
      subtasks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.tasks.unshift(newTask);
    return { ...newTask };
  }

  async findById(userId, taskId) {
    const found = this.tasks.find((t) => t._id === taskId && t.userId === userId);
    return found ? { ...found } : null;
  }

  async findTasks(userId, filters = {}) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;
    const todayKey = filters.todayKey || new Date().toISOString().split("T")[0];

    let list = this.tasks.filter((t) => t.userId === userId);

    if (filters.status && filters.status !== "all") {
      if (filters.status === "todo") {
        list = list.filter((t) => t.status === "todo" || t.status === "pending");
      } else {
        list = list.filter((t) => t.status === filters.status);
      }
    }

    if (filters.priority && filters.priority !== "all") {
      list = list.filter((t) => t.priority === filters.priority);
    }

    if (filters.category && filters.category !== "all") {
      list = list.filter((t) => t.category.toLowerCase() === filters.category.toLowerCase());
    }

    if (filters.search) {
      const s = filters.search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(s) ||
          (t.description && t.description.toLowerCase().includes(s)) ||
          t.tags.some((tg) => tg.toLowerCase().includes(s))
      );
    }

    if (filters.view) {
      switch (filters.view) {
        case "today":
          list = list.filter((t) => {
            const key = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);
            return key === todayKey;
          });
          break;
        case "upcoming":
          list = list.filter((t) => {
            if (t.status === "completed" || t.status === "cancelled") return false;
            const key = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);
            return !!key && key > todayKey;
          });
          break;
        case "overdue":
          list = list.filter((t) => {
            if (t.status === "completed" || t.status === "cancelled") return false;
            const key = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);
            return !!key && key < todayKey;
          });
          break;
        case "in_progress":
          list = list.filter((t) => t.status === "in_progress");
          break;
        case "completed":
          list = list.filter((t) => t.status === "completed");
          break;
        default:
          break;
      }
    }

    const order = filters.sortOrder === "asc" ? 1 : -1;
    const field = filters.sortBy || "createdAt";
    list.sort((a, b) => {
      if (field === "dueAt") {
        return (new Date(a.dueAt || 0).getTime() - new Date(b.dueAt || 0).getTime()) * order;
      }
      if (field === "priority") {
        const weight = { urgent: 4, high: 3, medium: 2, low: 1 };
        return ((weight[a.priority] || 0) - (weight[b.priority] || 0)) * order;
      }
      if (field === "title") {
        return a.title.localeCompare(b.title) * order;
      }
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * order;
    });

    const total = list.length;
    const paginated = list.slice(skip, skip + limit);

    return {
      tasks: paginated.map((t) => ({ ...t })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async updateTask(userId, taskId, input) {
    const index = this.tasks.findIndex((t) => t._id === taskId && t.userId === userId);
    if (index === -1) return null;

    const existing = this.tasks[index];
    const updatePayload = { ...input };
    // Ownership protection
    delete updatePayload.userId;
    delete updatePayload._id;

    const updated = {
      ...existing,
      ...updatePayload,
      updatedAt: new Date().toISOString(),
    };
    this.tasks[index] = updated;
    return { ...updated };
  }

  async deleteTask(userId, taskId) {
    const initial = this.tasks.length;
    this.tasks = this.tasks.filter((t) => !(t._id === taskId && t.userId === userId));
    return this.tasks.length < initial;
  }

  async completeTask(userId, taskId) {
    const existing = await this.findById(userId, taskId);
    if (!existing) return null;

    if (existing.status === "completed") {
      // Idempotent: return existing without updating completedAt
      return existing;
    }

    return this.updateTask(userId, taskId, {
      status: "completed",
      completedAt: new Date().toISOString(),
    });
  }

  async reopenTask(userId, taskId) {
    const existing = await this.findById(userId, taskId);
    if (!existing) return null;

    return this.updateTask(userId, taskId, {
      status: "todo",
      completedAt: null,
    });
  }

  async updateSubtask(userId, taskId, subtaskId, input) {
    const task = await this.findById(userId, taskId);
    if (!task) return null;

    const sub = task.subtasks.find((s) => s._id === subtaskId);
    if (!sub) return null;

    if (input.title !== undefined) sub.title = input.title;
    if (input.isCompleted !== undefined) {
      sub.isCompleted = input.isCompleted;
      sub.completedAt = input.isCompleted ? new Date().toISOString() : null;
    }

    return this.updateTask(userId, taskId, { subtasks: task.subtasks });
  }

  async getTaskSummary(userId, todayKey = new Date().toISOString().split("T")[0]) {
    const userTasks = this.tasks.filter((t) => t.userId === userId);

    let totalActive = 0;
    let totalCompleted = 0;
    let pendingTasks = 0;
    let inProgressTasks = 0;
    let overdueTasks = 0;
    let todayTasks = 0;
    let todayCompleted = 0;

    for (const t of userTasks) {
      const status = t.status === "pending" ? "todo" : t.status;
      const taskKey = t.dueDateKey || (t.dueAt ? t.dueAt.split("T")[0] : null);

      if (status === "completed") {
        totalCompleted++;
      } else if (status !== "cancelled") {
        totalActive++;
        if (status === "todo") pendingTasks++;
        if (status === "in_progress") inProgressTasks++;

        if (taskKey && taskKey < todayKey) {
          overdueTasks++;
        }
      }

      if (taskKey === todayKey) {
        todayTasks++;
        if (status === "completed") {
          todayCompleted++;
        }
      }
    }

    const totalCalculable = totalActive + totalCompleted;
    const completionPercentage =
      totalCalculable > 0 ? Math.round((totalCompleted / totalCalculable) * 100) : 0;

    return {
      totalActive,
      totalCompleted,
      pendingTasks,
      inProgressTasks,
      overdueTasks,
      todayTasks,
      todayCompleted,
      completionPercentage,
    };
  }
}

describe("Task Service & Security Tests", () => {
  const repo = new MockTaskRepository();
  const userA = "user_alpha_123";
  const userB = "user_beta_456";

  test("User A can create tasks with tags and subtasks", async () => {
    const task = await repo.createTask(userA, {
      title: "Design System Architecture",
      priority: "urgent",
      category: "work",
      tags: ["architecture", "scale"],
      dueDateKey: "2026-11-25",
      subtasks: [
        { title: "Define boundaries", isCompleted: false },
        { title: "Draft sequence diagram", isCompleted: true },
      ],
    });

    assert(task._id);
    assert.strictEqual(task.userId, userA);
    assert.strictEqual(task.title, "Design System Architecture");
    assert.strictEqual(task.status, "todo");
    assert.strictEqual(task.subtasks.length, 2);
    assert.strictEqual(task.subtasks[1].isCompleted, true);
  });

  test("User A cannot view User B's task (Data Isolation)", async () => {
    const taskB = await repo.createTask(userB, {
      title: "Secret Task for User B",
      priority: "high",
    });

    const readAttempt = await repo.findById(userA, taskB._id);
    assert.strictEqual(readAttempt, null, "User A must not be able to read User B's task");

    const readOwner = await repo.findById(userB, taskB._id);
    assert.notStrictEqual(readOwner, null);
    assert.strictEqual(readOwner.title, "Secret Task for User B");
  });

  test("User A cannot update User B's task", async () => {
    const taskB = await repo.createTask(userB, {
      title: "Original Title B",
    });

    const updateAttempt = await repo.updateTask(userA, taskB._id, {
      title: "Hacked by User A",
    });
    assert.strictEqual(updateAttempt, null, "Update attempt must return null");

    const unchanged = await repo.findById(userB, taskB._id);
    assert.strictEqual(unchanged.title, "Original Title B");
  });

  test("User A cannot delete User B's task", async () => {
    const taskB = await repo.createTask(userB, {
      title: "Undeletable by User A",
    });

    const deleteAttempt = await repo.deleteTask(userA, taskB._id);
    assert.strictEqual(deleteAttempt, false, "Delete attempt must return false");

    const stillExists = await repo.findById(userB, taskB._id);
    assert.notStrictEqual(stillExists, null);
  });

  test("User cannot forge userId through request payload", async () => {
    const taskA = await repo.createTask(userA, {
      title: "Ownership Tamper Test",
    });

    await repo.updateTask(userA, taskA._id, {
      userId: userB, // Attempted ownership theft
      title: "Updated Title",
    });

    const verified = await repo.findById(userA, taskA._id);
    assert.strictEqual(verified.userId, userA, "UserId must remain userA despite tampering in payload");
  });

  test("Task completion sets timestamp and is idempotent", async () => {
    const task = await repo.createTask(userA, {
      title: "Complete Me",
      status: "todo",
    });

    const completed = await repo.completeTask(userA, task._id);
    assert.strictEqual(completed.status, "completed");
    assert(completed.completedAt, "completedAt timestamp must be set");
    const firstStamp = completed.completedAt;

    // Call again to verify idempotency
    const reCompleted = await repo.completeTask(userA, task._id);
    assert.strictEqual(reCompleted.completedAt, firstStamp, "completedAt must not change upon repeat completion");
  });

  test("Task reopen resets status to 'todo' and clears completedAt", async () => {
    const task = await repo.createTask(userA, {
      title: "Reopen Me",
      status: "completed",
    });

    const reopened = await repo.reopenTask(userA, task._id);
    assert.strictEqual(reopened.status, "todo");
    assert.strictEqual(reopened.completedAt, null, "completedAt must be cleared to null");
  });

  test("Subtask completion updates subtask and parent", async () => {
    const task = await repo.createTask(userA, {
      title: "Parent with Subtasks",
      subtasks: [{ title: "Child 1", isCompleted: false }],
    });

    const subId = task.subtasks[0]._id;
    const updated = await repo.updateSubtask(userA, task._id, subId, {
      isCompleted: true,
    });

    assert.strictEqual(updated.subtasks[0].isCompleted, true);
    assert(updated.subtasks[0].completedAt, "Subtask completedAt must be set");
  });

  test("Pagination and search filtering works accurately", async () => {
    repo.reset();
    for (let i = 1; i <= 25; i++) {
      await repo.createTask(userA, {
        title: `Feature Item ${i}`,
        priority: i % 2 === 0 ? "urgent" : "medium",
        category: i % 3 === 0 ? "study" : "work",
      });
    }

    // Page 1 with limit 10
    const page1 = await repo.findTasks(userA, { page: 1, limit: 10 });
    assert.strictEqual(page1.tasks.length, 10);
    assert.strictEqual(page1.pagination.total, 25);
    assert.strictEqual(page1.pagination.totalPages, 3);

    // Page 3 with limit 10
    const page3 = await repo.findTasks(userA, { page: 3, limit: 10 });
    assert.strictEqual(page3.tasks.length, 5);

    // Search
    const searchResult = await repo.findTasks(userA, { search: "Item 12" });
    assert.strictEqual(searchResult.tasks.length, 1);
    assert.strictEqual(searchResult.tasks[0].title, "Feature Item 12");

    // Priority filter
    const urgentResult = await repo.findTasks(userA, { priority: "urgent", limit: 50 });
    assert.strictEqual(urgentResult.tasks.every((t) => t.priority === "urgent"), true);
  });

  test("Task Summary calculates accurate real statistics", async () => {
    repo.reset();
    const today = "2026-11-21";
    const past = "2026-11-19";
    const future = "2026-11-25";

    // 2 Completed tasks
    await repo.createTask(userA, { title: "C1", status: "completed", dueDateKey: today });
    await repo.createTask(userA, { title: "C2", status: "completed", dueDateKey: past });

    // 1 In progress
    await repo.createTask(userA, { title: "IP1", status: "in_progress", dueDateKey: today });

    // 1 Overdue pending task
    await repo.createTask(userA, { title: "OD1", status: "todo", dueDateKey: past });

    // 1 Future task
    await repo.createTask(userA, { title: "F1", status: "todo", dueDateKey: future });

    const summary = await repo.getTaskSummary(userA, today);

    assert.strictEqual(summary.totalCompleted, 2);
    assert.strictEqual(summary.totalActive, 3); // IP1, OD1, F1
    assert.strictEqual(summary.pendingTasks, 2); // OD1, F1
    assert.strictEqual(summary.inProgressTasks, 1); // IP1
    assert.strictEqual(summary.overdueTasks, 1); // OD1 (past due, active)
    assert.strictEqual(summary.todayTasks, 2); // C1 (completed) + IP1 (in_progress)
    assert.strictEqual(summary.todayCompleted, 1); // C1
    assert.strictEqual(summary.completionPercentage, 40); // 2 / (3+2) = 40%
  });
});

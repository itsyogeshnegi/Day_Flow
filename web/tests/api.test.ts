import assert from "node:assert";
import { TaskService } from "../src/server/services/task.service";
import { HabitService } from "../src/server/services/habit.service";
import { NoteRepository } from "../src/server/repositories/note.repository";
import { EventRepository } from "../src/server/repositories/event.repository";
import { FocusRepository } from "../src/server/repositories/focus.repository";
import { AnalyticsService } from "../src/server/services/analytics.service";

async function runTests() {
  console.log("🚀 Starting DayFlow Backend & Domain Unit/Integration Tests...\n");
  const testUserId = "user_dayflow_demo_default";

  // Test 1: Task Listing
  console.log("Checking Task Listing...");
  const taskResult = await TaskService.listTasks(testUserId);
  assert(Array.isArray(taskResult.tasks), "Tasks should be an array");
  console.log(`✓ Fetched ${taskResult.tasks.length} initial tasks`);

  // Test 2: Task Creation
  console.log("\nChecking Task Creation...");
  const newTask = await TaskService.createTask(testUserId, {
    title: "Verify Monorepo CI/CD Pipeline",
    description: "Ensure test coverage and builds pass cleanly on Windows, Linux, and iOS.",
    priority: "urgent",
    category: "work",
    status: "todo",
    tags: ["ci", "devops", "automation"],
    dueAt: new Date().toISOString(),
  });
  assert(newTask._id, "Created task must have an _id");
  assert.strictEqual(newTask.title, "Verify Monorepo CI/CD Pipeline");
  assert.strictEqual(newTask.priority, "urgent");
  console.log(`✓ Created task with ID: ${newTask._id}`);

  // Test 3: Task Completion
  console.log("\nChecking Task Completion Toggle...");
  const completedTask = await TaskService.completeTask(testUserId, newTask._id);
  assert(completedTask, "Completed task should be returned");
  assert.strictEqual(completedTask.status, "completed");
  assert(completedTask.completedAt, "Completed task should have completedAt timestamp");
  console.log(`✓ Toggled task status to: ${completedTask.status} at ${completedTask.completedAt}`);

  // Test 4: Task Update
  console.log("\nChecking Task Update...");
  const updatedTask = await TaskService.updateTask(testUserId, newTask._id, {
    title: "Verify Monorepo CI/CD Pipeline (Updated)",
    priority: "high",
  });
  assert(updatedTask, "Updated task should be returned");
  assert.strictEqual(updatedTask.title, "Verify Monorepo CI/CD Pipeline (Updated)");
  assert.strictEqual(updatedTask.priority, "high");
  console.log(`✓ Updated task title to: ${updatedTask.title}`);

  // Test 5: Task Deletion
  console.log("\nChecking Task Deletion...");
  const deleted = await TaskService.deleteTask(testUserId, newTask._id);
  assert.strictEqual(deleted, true, "Task deletion should succeed");
  const taskAfterDelete = await TaskService.getTaskById(testUserId, newTask._id);
  assert.strictEqual(taskAfterDelete, null, "Deleted task should no longer exist");
  console.log("✓ Task deleted successfully");

  // Test 6: Habits & Logs
  console.log("\nChecking Habits & Logging...");
  const habits = await HabitService.listHabits(testUserId);
  assert(habits.length > 0, "Initial habits should exist");
  const firstHabit = habits[0];
  const todayKey = new Date().toISOString().split("T")[0];
  const logged = await HabitService.logHabit(testUserId, firstHabit._id, {
    dateKey: todayKey,
    status: "completed",
  });
  assert.strictEqual(logged.log.habitId, firstHabit._id);
  assert.strictEqual(logged.log.dateKey, todayKey);
  console.log(`✓ Habit "${firstHabit.name}" logged for dateKey: ${logged.log.dateKey}`);

  // Test 7: Focus Session Logging
  console.log("\nChecking Focus Sessions...");
  const focusSession = await FocusRepository.createSession(testUserId, {
    mode: "focus",
    plannedDurationSeconds: 1500,
    actualDurationSeconds: 1500,
    notes: "Completed deep architecture review.",
  });
  assert(focusSession._id, "Focus session must have an _id");
  assert.strictEqual(focusSession.actualDurationSeconds, 1500);
  console.log(`✓ Focus session recorded: ${focusSession._id} (${focusSession.actualDurationSeconds}s)`);

  // Test 8: Technical Notes
  console.log("\nChecking Technical Notes...");
  const newNote = await NoteRepository.createNote(testUserId, {
    title: "Paxos vs Raft Consensus Tradeoffs",
    category: "system_design",
    contentMarkdown: "Raft decomposes consensus into Leader Election, Log Replication, and Safety.",
    tags: ["consensus", "distributed"],
    isPinned: true,
  });
  assert(newNote._id, "Note must have an _id");
  assert.strictEqual(newNote.isPinned, true);
  console.log(`✓ Created note: "${newNote.title}" with category: ${newNote.category}`);

  // Test 9: Calendar Events
  console.log("\nChecking Calendar Events...");
  const event = await EventRepository.createEvent(testUserId, {
    title: "Production Readiness Review",
    description: "Verify SLA metrics and telemetry dashboards.",
    startAt: new Date().toISOString(),
    endAt: new Date(Date.now() + 3600000).toISOString(),
    allDay: false,
    reminderOffsetsMinutes: [15, 30],
  });
  assert(event._id, "Event must have an _id");
  console.log(`✓ Scheduled event: "${event.title}"`);

  // Test 10: Analytics Aggregations
  console.log("\nChecking Analytics Summary...");
  const summary = await AnalyticsService.getSummary(testUserId);
  assert(summary.todayStats, "Today stats should be populated");
  assert(typeof summary.todayStats.completionRate === "number", "Completion rate must be numeric");
  assert(Array.isArray(summary.weeklyActivity), "Weekly activity must be an array");
  console.log(`✓ Analytics computed: ${summary.todayStats.completionRate}% completion rate across ${summary.todayStats.tasksTotal} tasks`);

  console.log("\n=========================================");
  console.log("✨ ALL 10 TEST SUITES PASSED FLAWLESSLY!");
  console.log("=========================================\n");
}

runTests().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});

import assert from "node:assert";

const BASE_URL = process.env.TEST_API_URL || "http://127.0.0.1:3000/api/v1";

const AUTH_HEADERS = {
  "Content-Type": "application/json",
  "Authorization": "Bearer user_dayflow_demo_default",
};

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(retries = 30) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/me`, { headers: AUTH_HEADERS });
      if (res.status === 200) {
        return true;
      }
    } catch (e) {
      // wait for next attempt
    }
    await wait(1000);
  }
  throw new Error("Server did not become ready within timeout");
}

async function runE2ETests() {
  console.log(`\n🌐 Waiting for Next.js API server at ${BASE_URL}...`);
  await waitForServer();
  console.log("✓ Connected to Next.js API server successfully!\n");

  // 1. GET /api/v1/me
  console.log("1. GET /api/v1/me");
  const meRes = await fetch(`${BASE_URL}/me`, { headers: AUTH_HEADERS });
  assert.strictEqual(meRes.status, 200);
  const meJson = await meRes.json();
  assert.strictEqual(meJson.success, true);
  assert(meJson.data.userId, "Must return valid userId");
  console.log(`   ✓ Authenticated as: ${meJson.data.name} (${meJson.data.timezone})`);

  // 2. GET /api/v1/tasks
  console.log("\n2. GET /api/v1/tasks");
  const tasksRes = await fetch(`${BASE_URL}/tasks`, { headers: AUTH_HEADERS });
  assert.strictEqual(tasksRes.status, 200);
  const tasksJson = await tasksRes.json();
  assert.strictEqual(tasksJson.success, true);
  assert(Array.isArray(tasksJson.data));
  console.log(`   ✓ Found ${tasksJson.data.length} tasks in database`);

  // 3. POST /api/v1/tasks
  console.log("\n3. POST /api/v1/tasks (Create Deliverable)");
  const createRes = await fetch(`${BASE_URL}/tasks`, {
    method: "POST",
    headers: AUTH_HEADERS,
    body: JSON.stringify({
      title: "Design Event-Driven Transactional Outbox Pattern",
      description: "Ensure guaranteed delivery of domain events without distributed transactions.",
      status: "pending",
      priority: "urgent",
      category: "work",
      tags: ["architecture", "microservices"],
    }),
  });
  assert.strictEqual(createRes.status, 201);
  const createJson = await createRes.json();
  assert.strictEqual(createJson.success, true);
  const createdId = createJson.data._id;
  assert(createdId, "Task must have an ID");
  console.log(`   ✓ Created task ID: ${createdId}`);

  // 4. POST /api/v1/tasks/[id]/complete
  console.log("\n4. POST /api/v1/tasks/[id]/complete (Toggle Complete)");
  const toggleRes = await fetch(`${BASE_URL}/tasks/${createdId}/complete`, {
    method: "POST",
    headers: AUTH_HEADERS,
  });
  assert.strictEqual(toggleRes.status, 200);
  const toggleJson = await toggleRes.json();
  assert.strictEqual(toggleJson.success, true);
  assert.strictEqual(toggleJson.data.status, "completed");
  console.log(`   ✓ Task toggled to completed at: ${toggleJson.data.completedAt}`);

  // 5. PATCH /api/v1/tasks/[id]
  console.log("\n5. PATCH /api/v1/tasks/[id] (Update Task)");
  const patchRes = await fetch(`${BASE_URL}/tasks/${createdId}`, {
    method: "PATCH",
    headers: AUTH_HEADERS,
    body: JSON.stringify({
      title: "Design Event-Driven Transactional Outbox Pattern (Reviewed)",
      priority: "high",
    }),
  });
  assert.strictEqual(patchRes.status, 200);
  const patchJson = await patchRes.json();
  assert.strictEqual(patchJson.data.title, "Design Event-Driven Transactional Outbox Pattern (Reviewed)");
  console.log(`   ✓ Task updated successfully`);

  // 6. DELETE /api/v1/tasks/[id]
  console.log("\n6. DELETE /api/v1/tasks/[id]");
  const deleteRes = await fetch(`${BASE_URL}/tasks/${createdId}`, {
    method: "DELETE",
    headers: AUTH_HEADERS,
  });
  assert.strictEqual(deleteRes.status, 200);
  console.log(`   ✓ Task deleted successfully`);

  // 7. GET /api/v1/habits
  console.log("\n7. GET /api/v1/habits");
  const habitsRes = await fetch(`${BASE_URL}/habits`, { headers: AUTH_HEADERS });
  assert.strictEqual(habitsRes.status, 200);
  const habitsJson = await habitsRes.json();
  assert(habitsJson.data.length > 0);
  const habitId = habitsJson.data[0]._id;
  console.log(`   ✓ Retrieved ${habitsJson.data.length} active habits`);

  // 8. POST /api/v1/habits/[id]/logs
  console.log("\n8. POST /api/v1/habits/[id]/logs (Log Daily Repetition)");
  const todayKey = new Date().toISOString().split("T")[0];
  const logRes = await fetch(`${BASE_URL}/habits/${habitId}/logs`, {
    method: "POST",
    headers: AUTH_HEADERS,
    body: JSON.stringify({ dateKey: todayKey, status: "completed" }),
  });
  assert.strictEqual(logRes.status, 200);
  console.log(`   ✓ Logged habit completion for ${todayKey}`);

  // 9. GET /api/v1/focus-sessions & POST /api/v1/focus-sessions
  console.log("\n9. POST /api/v1/focus-sessions & GET /api/v1/focus-sessions");
  const focusPostRes = await fetch(`${BASE_URL}/focus-sessions`, {
    method: "POST",
    headers: AUTH_HEADERS,
    body: JSON.stringify({
      mode: "focus",
      plannedDurationSeconds: 1500,
      actualDurationSeconds: 1500,
      notes: "Architected distributed caching topology.",
    }),
  });
  assert.strictEqual(focusPostRes.status, 201);
  const focusGetRes = await fetch(`${BASE_URL}/focus-sessions`, { headers: AUTH_HEADERS });
  assert.strictEqual(focusGetRes.status, 200);
  const focusGetJson = await focusGetRes.json();
  assert(focusGetJson.data.length > 0);
  console.log(`   ✓ Recorded and retrieved ${focusGetJson.data.length} focus sessions`);

  // 10. GET & POST /api/v1/notes
  console.log("\n10. GET & POST /api/v1/notes");
  const notePostRes = await fetch(`${BASE_URL}/notes`, {
    method: "POST",
    headers: AUTH_HEADERS,
    body: JSON.stringify({
      title: "Gossip Protocol in Distributed Cluster Membership",
      category: "system_design",
      contentMarkdown: "SWIM protocol achieves O(1) failure detection with low network overhead.",
      tags: ["distributed", "clustering"],
      isPinned: true,
    }),
  });
  assert.strictEqual(notePostRes.status, 201);
  const notesRes = await fetch(`${BASE_URL}/notes`, { headers: AUTH_HEADERS });
  assert.strictEqual(notesRes.status, 200);
  const notesJson = await notesRes.json();
  assert(notesJson.data.length > 0);
  console.log(`   ✓ Retrieved ${notesJson.data.length} technical interview notes`);

  // 11. GET & POST /api/v1/events
  console.log("\n11. GET & POST /api/v1/events");
  const eventPostRes = await fetch(`${BASE_URL}/events`, {
    method: "POST",
    headers: AUTH_HEADERS,
    body: JSON.stringify({
      title: "Q3 System Architecture Alignment",
      description: "Review multi-region active-active database replication.",
      startAt: new Date().toISOString(),
      endAt: new Date(Date.now() + 3600000).toISOString(),
      allDay: false,
    }),
  });
  assert.strictEqual(eventPostRes.status, 201);
  const eventsRes = await fetch(`${BASE_URL}/events`, { headers: AUTH_HEADERS });
  assert.strictEqual(eventsRes.status, 200);
  console.log(`   ✓ Successfully scheduled and retrieved calendar events`);

  // 12. GET /api/v1/analytics/summary
  console.log("\n12. GET /api/v1/analytics/summary");
  const analyticsRes = await fetch(`${BASE_URL}/analytics/summary`, { headers: AUTH_HEADERS });
  assert.strictEqual(analyticsRes.status, 200);
  const analyticsJson = await analyticsRes.json();
  assert(analyticsJson.data.todayStats);
  assert(analyticsJson.data.weeklyActivity.length === 7);
  console.log(`   ✓ Analytics summary confirmed: ${analyticsJson.data.todayStats.completionRate}% completion rate`);

  console.log("\n========================================================");
  console.log("🎉 ALL 12 E2E REST API ROUTE HANDLERS PASSED COMPLETELY!");
  console.log("========================================================\n");
}

runE2ETests().catch((err) => {
  console.error("\n❌ E2E API Test Failed:", err);
  process.exit(1);
});

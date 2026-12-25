import { ITask, IHabit, IHabitLog, IFocusSession, IInterviewNote, IInterviewQuestion, IEvent, IUser, IReminder, ISubscription, ISavedCard, IInterview, IShoppingList, IWish } from "@/types";

export interface InMemoryDb {
  users: IUser[];
  tasks: ITask[];
  habits: IHabit[];
  habitLogs: IHabitLog[];
  focusSessions: IFocusSession[];
  notes: IInterviewNote[];
  questions: IInterviewQuestion[];
  events: IEvent[];
  reminders: IReminder[];
  subscriptions: ISubscription[];
  cards: ISavedCard[];
  credentials: any[];
  pushSubscriptions: any[];
  cashflowEntries: any[];
  cashflowPlans: any[];
  vaultPinHashes: Record<string, string>;
  foodEntries: any[];
  exerciseEntries: any[];
  fitnessGoals: Record<string, { dailyCalorieGoal: number; dailyBurnGoal: number }>;
  interviews: IInterview[];
  shoppingLists: IShoppingList[];
  wishes: IWish[];
}

const defaultUserId = "user_dayflow_demo_default";
const today = new Date();
const todayStr = today.toISOString().split("T")[0];

const initialUsers: IUser[] = [
  {
    _id: "user_1",
    userId: defaultUserId,
    email: "alex.mercer@dayflow.dev",
    name: "Alex Mercer",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    timezone: "Asia/Kolkata",
    theme: "system",
    focusSettings: {
      focusDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15,
      longBreakInterval: 4,
      autoStartBreaks: false,
      autoStartFocus: false,
      soundEnabled: true,
      notificationEnabled: true,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialTasks: ITask[] = [
  {
    _id: "task_1",
    userId: defaultUserId,
    title: "Finalize High-Level System Architecture Diagram",
    description: "Map microservices boundaries, API Gateway routing, and message queue topology for Q3 scale.",
    status: "in_progress",
    priority: "urgent",
    category: "work",
    tags: ["architecture", "backend", "system-design"],
    dueDateKey: todayStr,
    dueAt: new Date(today.getTime() + 1000 * 60 * 60 * 3).toISOString(),
    scheduledStartAt: new Date(today.getTime() - 1000 * 60 * 60 * 1).toISOString(),
    scheduledEndAt: new Date(today.getTime() + 1000 * 60 * 60 * 3).toISOString(),
    completedAt: null,
    subtasks: [
      { _id: "sub_1", title: "Map event broker topics", isCompleted: true, completedAt: new Date().toISOString() },
      { _id: "sub_2", title: "Document boundary contexts", isCompleted: false, completedAt: null },
    ],
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "task_2",
    userId: defaultUserId,
    title: "Implement Distributed Rate Limiter with Redis & Token Bucket",
    description: "Write unit tests for sliding window counter and benchmark 10k requests/sec throughput.",
    status: "todo",
    priority: "high",
    category: "study",
    tags: ["redis", "dsa", "concurrency"],
    dueDateKey: todayStr,
    dueAt: new Date(today.getTime() + 1000 * 60 * 60 * 8).toISOString(),
    scheduledStartAt: null,
    scheduledEndAt: null,
    completedAt: null,
    subtasks: [
      { _id: "sub_3", title: "Set up Redis cluster local mock", isCompleted: true, completedAt: new Date().toISOString() },
      { _id: "sub_4", title: "Implement Lua script atomic token bucket", isCompleted: false, completedAt: null },
    ],
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 12).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "task_3",
    userId: defaultUserId,
    title: "Practice Mock Interview: LRU Cache & Consistent Hashing",
    description: "Record 45-min timed whiteboarding session explaining rehashing tradeoffs with virtual nodes.",
    status: "todo",
    priority: "high",
    category: "study",
    tags: ["interview-prep", "algorithms"],
    dueDateKey: todayStr,
    dueAt: new Date(today.getTime() + 1000 * 60 * 60 * 6).toISOString(),
    scheduledStartAt: null,
    scheduledEndAt: null,
    completedAt: null,
    subtasks: [],
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "task_4",
    userId: defaultUserId,
    title: "Morning 5km Zone-2 Run & Hydration",
    description: "Aerobic base building session followed by 10 minutes stretching.",
    status: "completed",
    priority: "medium",
    category: "health",
    tags: ["fitness", "routine"],
    dueDateKey: todayStr,
    dueAt: new Date(today.getTime() - 1000 * 60 * 60 * 4).toISOString(),
    scheduledStartAt: null,
    scheduledEndAt: null,
    completedAt: new Date(today.getTime() - 1000 * 60 * 60 * 5).toISOString(),
    subtasks: [],
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "task_5",
    userId: defaultUserId,
    title: "Review Sprint Pull Requests for Authentication Service",
    description: "Check JWT refresh token rotation logic and security headers across endpoints.",
    status: "completed",
    priority: "urgent",
    category: "work",
    tags: ["code-review", "security"],
    dueDateKey: todayStr,
    dueAt: new Date(today.getTime() - 1000 * 60 * 60 * 2).toISOString(),
    scheduledStartAt: null,
    scheduledEndAt: null,
    completedAt: new Date(today.getTime() - 1000 * 60 * 60 * 2).toISOString(),
    subtasks: [],
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 30).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialHabits: IHabit[] = [
  {
    _id: "habit_1",
    userId: defaultUserId,
    name: "Deep Work Focus Session (90 mins)",
    description: "Zero notifications, dedicated deep engineering blocks.",
    category: "Career",
    icon: "Brain",
    color: "#6366f1",
    schedule: { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDateKey: "2026-01-01",
    reminderTimeLocal: "09:30",
    reminderEnabled: true,
    archivedAt: null,
    streakCurrent: 14,
    streakBest: 28,
    totalCompletions: 42,
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 30).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "habit_2",
    userId: defaultUserId,
    name: "Solve 1 Hard/Medium LeetCode Problem",
    description: "Focus on graphs, dynamic programming, or trie data structures.",
    category: "Learning",
    icon: "Code",
    color: "#3b82f6",
    schedule: { type: "selected_days", daysOfWeek: [1, 2, 3, 4, 5] },
    daysOfWeek: [1, 2, 3, 4, 5],
    startDateKey: "2026-01-01",
    reminderTimeLocal: "18:00",
    reminderEnabled: false,
    archivedAt: null,
    streakCurrent: 9,
    streakBest: 21,
    totalCompletions: 35,
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 30).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "habit_3",
    userId: defaultUserId,
    name: "Read 15 Pages of Engineering Book",
    description: "Currently reading Designing Data-Intensive Applications.",
    category: "Learning",
    icon: "BookOpen",
    color: "#10b981",
    schedule: { type: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDateKey: "2026-01-01",
    reminderTimeLocal: "22:00",
    reminderEnabled: false,
    archivedAt: null,
    streakCurrent: 22,
    streakBest: 30,
    totalCompletions: 64,
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 40).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialHabitLogs: IHabitLog[] = [
  {
    _id: "hlog_1",
    userId: defaultUserId,
    habitId: "habit_1",
    dateKey: todayStr,
    status: "completed",
    completedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialFocusSessions: IFocusSession[] = [
  {
    _id: "focus_1",
    userId: defaultUserId,
    taskId: "task_1",
    taskTitle: "Finalize High-Level System Architecture Diagram",
    mode: "focus",
    status: "completed",
    plannedDurationSeconds: 1500,
    remainingSeconds: 0,
    actualDurationSeconds: 1500,
    startedAt: new Date(today.getTime() - 1000 * 60 * 60 * 3).toISOString(),
    completedAt: new Date(today.getTime() - 1000 * 60 * 35).toISOString(),
    endedAt: new Date(today.getTime() - 1000 * 60 * 35).toISOString(),
    cycleNumber: 1,
    sequenceInCycle: 1,
    notes: "Completed service boundary specifications for auth and billing.",
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    _id: "focus_2",
    userId: defaultUserId,
    taskId: "task_5",
    taskTitle: "Code Review: Authentication & Session Management PR",
    mode: "focus",
    status: "completed",
    plannedDurationSeconds: 1500,
    remainingSeconds: 0,
    actualDurationSeconds: 1500,
    startedAt: new Date(today.getTime() - 1000 * 60 * 60 * 2).toISOString(),
    completedAt: new Date(today.getTime() - 1000 * 60 * 35).toISOString(),
    endedAt: new Date(today.getTime() - 1000 * 60 * 35).toISOString(),
    cycleNumber: 1,
    sequenceInCycle: 2,
    notes: "Finished pull request code review on session management.",
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 2).toISOString(),
  },
];

const initialNotes: IInterviewNote[] = [
  {
    _id: "note_1",
    userId: defaultUserId,
    title: "System Design: Designing a Globally Distributed Key-Value Store",
    description: "Map microservices boundaries, API Gateway routing, and message queue topology for high scale.",
    category: "System Design",
    noteType: "concept",
    status: "published",
    reviewStatus: "mastered",
    contentMarkdown: `## Core Requirements
- **Throughput**: 1 Million+ writes/sec, 10 Million+ reads/sec.
- **Latency**: < 10ms p99 read and write.
- **Availability**: High availability with tunable consistency (PACELC theorem).

### Key Architecture Components
1. **Partitioning**: Consistent Hashing with virtual nodes (e.g. 256 virtual nodes per physical host) to avoid hot spots.
2. **Replication**: Quorum consensus (N=3, W=2, R=2) guarantees strong consistency for read-your-writes.
3. **Storage Engine**: LSM-Tree (Log-Structured Merge-Tree) with MemTable in memory, Write-Ahead Log (WAL), and SSTables on NVMe disk.
4. **Conflict Resolution**: Vector clocks or Last-Write-Wins (LWW) with NTP synchronized clocks.
5. **Anti-Entropy**: Merkle trees for efficient replica synchronization.`,
    tags: ["system-design", "lsm-tree", "consistent-hashing", "distributed-systems"],
    isPinned: true,
    isBookmarked: true,
    isArchived: false,
    lastReviewedAt: new Date().toISOString(),
    nextReviewAt: null,
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "note_2",
    userId: defaultUserId,
    title: "DSA Deep Dive: LRU Cache Implementation with O(1) Operations",
    description: "Doubly linked list combined with hash map for constant time operations.",
    category: "DSA",
    noteType: "snippet",
    status: "published",
    reviewStatus: "needs_revision",
    contentMarkdown: `## LRU Cache Design
Combines a **Doubly Linked List** and a **Hash Map**:
- \`HashMap<Key, Node>\` offers $O(1)$ lookup for existing keys.
- \`DoublyLinkedList\` maintains usage order with dummy \`head\` and \`tail\` pointers.

\`\`\`typescript
class Node {
  key: number;
  val: number;
  prev: Node | null = null;
  next: Node | null = null;
}
\`\`\`

### Invariants
- Most recently accessed element moved directly after \`head\`.
- Evictions remove the item right before \`tail\`.`,
    tags: ["dsa", "leetcode", "lru", "data-structures"],
    isPinned: true,
    isBookmarked: false,
    isArchived: false,
    lastReviewedAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    nextReviewAt: todayStr,
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 72).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialQuestions: IInterviewQuestion[] = [
  {
    _id: "q_1",
    userId: defaultUserId,
    title: "Explain React Reconciliation & Fiber Architecture",
    question: "How does the React Fiber reconciler work, and how does it achieve cooperative multitasking during rendering?",
    technology: "React.js",
    topic: "Internal Architecture",
    difficulty: "advanced",
    tags: ["react", "fiber", "reconciliation", "vdom"],
    codeExample: `// Fiber Node linked list structure
interface FiberNode {
  tag: WorkTag;
  key: null | string;
  elementType: any;
  child: FiberNode | null;
  sibling: FiberNode | null;
  return: FiberNode | null;
  alternate: FiberNode | null; // double buffering
}`,
    answerMarkdown: `React Fiber is a complete rewrite of the React core reconciliation engine. It enables **incremental rendering** by splitting rendering work into small units of work called **Fibers**.

### Key Mechanisms
1. **Work Loop with Time Slicing**: Uses \`requestIdleCallback\` / \`scheduler\` to yield execution back to the browser's main thread every 5ms.
2. **2-Phase Lifecycle**:
   - **Render Phase (Interruptible)**: Traverses fiber tree, computes diffs, tags side-effects. Can be paused, aborted, or restarted.
   - **Commit Phase (Synchronous)**: Applies DOM mutations, runs \`useLayoutEffect\` and \`useEffect\`.
3. **Double Buffering**: Maintains \`current\` tree (what is on screen) and \`workInProgress\` tree in memory. On commit, swapping root pointer updates the UI instantly.`,
    isBookmarked: true,
    isArchived: false,
    reviewStatus: "learning",
    lastReviewedAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    nextReviewAt: todayStr,
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "q_2",
    userId: defaultUserId,
    title: "How does JavaScript Event Loop handle Microtasks vs Macrotasks?",
    question: "Explain the execution priority between Call Stack, Microtask Queue (Promise callbacks, queueMicrotask), and Macrotask/Task Queue (setTimeout, setInterval, I/O).",
    technology: "JavaScript",
    topic: "Event Loop & Concurrency",
    difficulty: "intermediate",
    tags: ["javascript", "event-loop", "promises", "concurrency"],
    codeExample: `console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
queueMicrotask(() => console.log('4'));
console.log('5');
// Output: 1, 5, 3, 4, 2`,
    answerMarkdown: `### Event Loop Execution Cycle
1. **Synchronous Code**: Executes on the Call Stack until empty.
2. **Microtask Queue Exhaustion**: Every single queued microtask (Promises, \`queueMicrotask\`, \`MutationObserver\`) executes until the microtask queue is completely drained. If a microtask queues another microtask, it runs in the same cycle!
3. **Rendering Pipeline**: Browser decides whether to perform style recalculation, layout, and paint.
4. **Single Macrotask**: Exactly ONE macrotask (from \`setTimeout\`, \`setImmediate\`, or I/O) is dequeued and executed.
5. Cycle repeats.`,
    isBookmarked: true,
    isArchived: false,
    reviewStatus: "mastered",
    lastReviewedAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    nextReviewAt: null,
    createdAt: new Date(today.getTime() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialEvents: IEvent[] = [
  {
    _id: "event_1",
    userId: defaultUserId,
    title: "Staff Architecture Sync",
    description: "Weekly architectural alignment on event streaming and Kafka schema registry.",
    startAt: new Date(today.getTime() + 1000 * 60 * 60 * 2).toISOString(),
    endAt: new Date(today.getTime() + 1000 * 60 * 60 * 3).toISOString(),
    allDay: false,
    startDateKey: todayStr,
    endDateKey: todayStr,
    location: "Conference Room B / Meet",
    category: "work",
    color: "#4F46E5",
    reminderOffsetsMinutes: [15],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "event_2",
    userId: defaultUserId,
    title: "Tech Lead 1-on-1 Mentorship",
    description: "Quarterly career progression and engineering impact roadmap review.",
    startAt: new Date(today.getTime() + 1000 * 60 * 60 * 5).toISOString(),
    endAt: new Date(today.getTime() + 1000 * 60 * 60 * 6).toISOString(),
    allDay: false,
    startDateKey: todayStr,
    endDateKey: todayStr,
    location: "Executive Briefing Room",
    category: "meeting",
    color: "#059669",
    reminderOffsetsMinutes: [15, 60],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialReminders: IReminder[] = [
  {
    _id: "reminder_1",
    userId: defaultUserId,
    eventId: "event_1",
    eventTitle: "Staff Architecture Sync",
    eventStartAt: new Date(today.getTime() + 1000 * 60 * 60 * 2).toISOString(),
    scheduledAt: new Date(today.getTime() + 1000 * 60 * 60 * 2 - 15 * 60 * 1000).toISOString(),
    offsetMinutes: 15,
    status: "scheduled",
    deliveredAt: null,
    dismissedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const in2DaysStr = new Date(today.getTime() + 1000 * 60 * 60 * 24 * 2).toISOString().split("T")[0];
const in9DaysStr = new Date(today.getTime() + 1000 * 60 * 60 * 24 * 9).toISOString().split("T")[0];
const in18DaysStr = new Date(today.getTime() + 1000 * 60 * 60 * 24 * 18).toISOString().split("T")[0];

const initialSubscriptions: ISubscription[] = [
  {
    _id: "sub_1",
    userId: defaultUserId,
    kind: "subscription",
    name: "GitHub Copilot Pro",
    provider: "GitHub",
    category: "SaaS",
    amount: 850,
    currency: "INR",
    billingCycle: "monthly",
    startDateKey: "2026-01-15",
    nextBillingDateKey: in2DaysStr,
    endDateKey: null,
    reminderEnabled: true,
    reminderDaysBefore: [1, 3],
    autoRenew: true,
    status: "active",
    cardId: "card_1",
    paymentMethodLabel: "HDFC Millennia •••• 4821",
    websiteUrl: "https://github.com/settings/billing",
    notes: "AI coding assistant monthly developer plan.",
    color: "#6366f1",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "sub_2",
    userId: defaultUserId,
    kind: "subscription",
    name: "Netflix 4K Ultra HD",
    provider: "Netflix",
    category: "Streaming",
    amount: 649,
    currency: "INR",
    billingCycle: "monthly",
    startDateKey: "2025-11-05",
    nextBillingDateKey: in9DaysStr,
    endDateKey: null,
    reminderEnabled: true,
    reminderDaysBefore: [1, 3, 7],
    autoRenew: true,
    status: "active",
    cardId: "card_2",
    paymentMethodLabel: "ICICI Amazon Pay •••• 9104",
    websiteUrl: "https://netflix.com/account",
    notes: "Family 4K streaming plan.",
    color: "#ef4444",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "sub_3",
    userId: defaultUserId,
    kind: "subscription",
    name: "MongoDB Atlas M10",
    provider: "MongoDB",
    category: "Cloud",
    amount: 4200,
    currency: "INR",
    billingCycle: "monthly",
    startDateKey: "2026-02-01",
    nextBillingDateKey: in18DaysStr,
    endDateKey: null,
    reminderEnabled: true,
    reminderDaysBefore: [3, 7],
    autoRenew: true,
    status: "active",
    cardId: "card_1",
    paymentMethodLabel: "HDFC Millennia •••• 4821",
    websiteUrl: "https://cloud.mongodb.com",
    notes: "Production cluster hosting.",
    color: "#10b981",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const initialCards: ISavedCard[] = [
  {
    _id: "card_1",
    userId: defaultUserId,
    nickname: "HDFC Millennia",
    cardholderName: "ALEX MERCER",
    bankName: "HDFC Bank",
    cardType: "credit",
    network: "visa",
    cardNumber: "4532019283744821",
    last4: "4821",
    expiryMonth: "09",
    expiryYear: "29",
    cvv: "419",
    billingCycleDay: 15,
    creditLimit: 250000,
    color: "#4F46E5",
    isDefault: true,
    notes: "Primary card for SaaS, cloud hosting & online bills.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "card_2",
    userId: defaultUserId,
    nickname: "ICICI Amazon Pay",
    cardholderName: "ALEX MERCER",
    bankName: "ICICI Bank",
    cardType: "credit",
    network: "mastercard",
    cardNumber: "5412751234569104",
    last4: "9104",
    expiryMonth: "04",
    expiryYear: "28",
    cvv: "827",
    billingCycleDay: 20,
    creditLimit: 180000,
    color: "#0F172A",
    isDefault: false,
    notes: "5% cashback on Amazon & entertainment subscriptions.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

declare global {
  var __dayflow_memory_db__: InMemoryDb | undefined;
}

if (!global.__dayflow_memory_db__) {
  global.__dayflow_memory_db__ = {
    users: initialUsers,
    tasks: initialTasks,
    habits: initialHabits,
    habitLogs: initialHabitLogs,
    focusSessions: initialFocusSessions,
    notes: initialNotes,
    questions: initialQuestions,
    events: initialEvents,
    reminders: initialReminders,
    subscriptions: initialSubscriptions,
    cards: initialCards,
    credentials: [],
    pushSubscriptions: [],
    cashflowEntries: [],
    cashflowPlans: [],
    vaultPinHashes: {},
    foodEntries: [],
    exerciseEntries: [],
    fitnessGoals: {},
    interviews: [],
    shoppingLists: [],
    wishes: [],
  };
}

export const memoryDb = global.__dayflow_memory_db__;

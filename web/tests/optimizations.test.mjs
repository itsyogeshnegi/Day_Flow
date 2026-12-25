import { test, describe } from "node:test";
import assert from "node:assert";

describe("DayFlow Optimizations: Query Bounds, Offline Queue & Logger Suite", () => {
  test("clampQueryLimit enforces safe lower and upper bounds", () => {
    const clampQueryLimit = (raw, fallback = 100, max = 300) => {
      if (raw == null || !Number.isFinite(raw)) return fallback;
      const rounded = Math.floor(raw);
      if (rounded < 1) return 1;
      return Math.min(rounded, max);
    };

    assert.strictEqual(clampQueryLimit(undefined, 100, 250), 100);
    assert.strictEqual(clampQueryLimit(0, 100, 250), 1);
    assert.strictEqual(clampQueryLimit(-10, 100, 250), 1);
    assert.strictEqual(clampQueryLimit(50, 100, 250), 50);
    assert.strictEqual(clampQueryLimit(9999, 100, 250), 250);
  });

  test("Offline queue deduplicates rapid shopping item toggles and flushes FIFO", async () => {
    let queue = [];
    const enqueue = (type, payload) => {
      const filtered =
        type === "shopping:toggleItem"
          ? queue.filter(
              (q) =>
                !(
                  q.type === "shopping:toggleItem" &&
                  q.payload.listId === payload.listId &&
                  q.payload.itemId === payload.itemId
                )
            )
          : queue;
      queue = [...filtered, { id: String(Date.now() + Math.random()), type, payload, retries: 0 }];
    };

    enqueue("shopping:toggleItem", { listId: "l1", itemId: "i1", checked: true });
    enqueue("shopping:toggleItem", { listId: "l1", itemId: "i1", checked: false });
    enqueue("shopping:addItem", { listId: "l1", name: "Milk" });

    assert.strictEqual(queue.length, 2);
    assert.strictEqual(queue[0].payload.checked, false);
    assert.strictEqual(queue[1].type, "shopping:addItem");

    const applied = [];
    for (const item of queue) {
      applied.push(item.type);
    }
    queue = [];
    assert.deepStrictEqual(applied, ["shopping:toggleItem", "shopping:addItem"]);
    assert.strictEqual(queue.length, 0);
  });

  test("Logger redacts sensitive keys recursively before emitting alerts or logs", () => {
    const SENSITIVE_KEY_PATTERN =
      /password|passwd|cvv|cardnumber|card_number|pin|secret|token|authorization|cookie|apikey|api_key|hash/i;

    function redact(value) {
      if (value === null || value === undefined || typeof value !== "object") return value;
      if (Array.isArray(value)) return value.map(redact);
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        out[k] = SENSITIVE_KEY_PATTERN.test(k) ? "[REDACTED]" : redact(v);
      }
      return out;
    }

    const sanitized = redact({
      action: "saveCard",
      userId: "u1",
      password: "super-secret-password",
      nested: { cvv: "419", cardNumber: "4532000011112222", nickname: "HDFC" },
      headers: { authorization: "Bearer xyz" },
    });

    assert.strictEqual(sanitized.action, "saveCard");
    assert.strictEqual(sanitized.password, "[REDACTED]");
    assert.strictEqual(sanitized.nested.cvv, "[REDACTED]");
    assert.strictEqual(sanitized.nested.cardNumber, "[REDACTED]");
    assert.strictEqual(sanitized.nested.nickname, "HDFC");
    assert.strictEqual(sanitized.headers.authorization, "[REDACTED]");
  });
});

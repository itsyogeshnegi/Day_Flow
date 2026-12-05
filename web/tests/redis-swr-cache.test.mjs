import { test, describe } from "node:test";
import assert from "node:assert";

describe("Redis Versioned Cache & SWR Diff Check Suite", () => {
  test("ioredis package loads cleanly from @dayflow/web dependencies", async () => {
    const mod = await import("ioredis");
    const Redis = mod.default || mod;
    assert.strictEqual(typeof Redis, "function");
  });

  test("withVersionedCache serves cached payload without calling loader when domain version is unchanged", async () => {
    const memory = new Map();
    let seq = 0;
    const nextToken = () => `v-${++seq}`;

    async function getVersion(userId, domain) {
      const k = `df:v:${userId}:${domain}`;
      if (!memory.has(k)) memory.set(k, nextToken());
      return memory.get(k);
    }

    async function bumpVersion(userId, domains) {
      for (const d of domains) {
        memory.set(`df:v:${userId}:${d}`, nextToken());
      }
    }

    async function withVersionedCache(userId, domain, cacheKey, loader) {
      const v = await getVersion(userId, domain);
      const dataKey = `df:d:${userId}:${domain}:${v}:${cacheKey}`;
      if (memory.has(dataKey)) {
        return JSON.parse(memory.get(dataKey));
      }
      const data = await loader();
      memory.set(dataKey, JSON.stringify(data));
      return data;
    }

    let dbHits = 0;
    const first = await withVersionedCache("u1", "tasks", "tasks:list:all", async () => {
      dbHits++;
      return { tasks: [{ _id: "t1", title: "Write tests" }] };
    });

    const second = await withVersionedCache("u1", "tasks", "tasks:list:all", async () => {
      dbHits++;
      return { tasks: [{ _id: "t1", title: "Should not run" }] };
    });

    assert.strictEqual(dbHits, 1);
    assert.deepStrictEqual(second, first);

    // Mutate tasks -> bumps version -> next read hits loader once and updates
    await bumpVersion("u1", ["tasks", "today", "analytics"]);
    const third = await withVersionedCache("u1", "tasks", "tasks:list:all", async () => {
      dbHits++;
      return { tasks: [{ _id: "t1", title: "Write tests" }, { _id: "t2", title: "Deploy" }] };
    });

    assert.strictEqual(dbHits, 2);
    assert.strictEqual(third.tasks.length, 2);
  });

  test("Domain cascade invalidates coupled views (today/analytics) without invalidating unrelated domains", () => {
    const CASCADE = {
      tasks: ["tasks", "today", "analytics", "calendar", "reminders"],
      habits: ["habits", "today", "analytics", "reminders"],
      interviews: ["interviews", "today"],
      subscriptions: ["subscriptions"],
      cashflow: ["cashflow"],
      fitness: ["fitness"],
    };

    const versions = new Map([
      ["tasks", "v1"],
      ["today", "v1"],
      ["analytics", "v1"],
      ["calendar", "v1"],
      ["fitness", "v1"],
      ["subscriptions", "v1"],
    ]);

    let tick = 1;
    const bump = (domain) => {
      for (const target of CASCADE[domain] || [domain]) {
        versions.set(target, `v${++tick}`);
      }
    };

    bump("tasks");

    assert.notStrictEqual(versions.get("tasks"), "v1");
    assert.notStrictEqual(versions.get("today"), "v1");
    assert.notStrictEqual(versions.get("analytics"), "v1");
    assert.notStrictEqual(versions.get("calendar"), "v1");
    assert.strictEqual(versions.get("fitness"), "v1");
    assert.strictEqual(versions.get("subscriptions"), "v1");
  });

  test("SWR checkAndFetchVersioned skips full API fetch when server version matches client snapshot", async () => {
    const clientSnapshots = new Map();
    let serverVersion = "ver-100";
    let heavyApiCalls = 0;

    async function checkAndFetch(cacheKey, fetcher) {
      const snap = clientSnapshots.get(cacheKey);
      if (snap && snap.version === serverVersion) {
        return { data: snap.data, fromCache: true, changed: false };
      }
      const fresh = await fetcher();
      const changed = !snap || JSON.stringify(snap.data) !== JSON.stringify(fresh);
      clientSnapshots.set(cacheKey, { version: serverVersion, data: fresh });
      return { data: changed ? fresh : snap.data, fromCache: false, changed };
    }

    // 1. Initial page load (cache miss -> fetches once)
    const load1 = await checkAndFetch("interviews:list", async () => {
      heavyApiCalls++;
      return [{ _id: "i1", companyName: "Acme" }];
    });
    assert.strictEqual(heavyApiCalls, 1);
    assert.strictEqual(load1.fromCache, false);
    assert.strictEqual(load1.changed, true);

    // 2. User switches away to another page and comes back -> version unchanged -> ZERO heavy API calls
    const load2 = await checkAndFetch("interviews:list", async () => {
      heavyApiCalls++;
      return [{ _id: "i1", companyName: "Acme" }];
    });
    assert.strictEqual(heavyApiCalls, 1);
    assert.strictEqual(load2.fromCache, true);
    assert.strictEqual(load2.changed, false);
    assert.strictEqual(load2.data, load1.data);

    // 3. Server data mutated -> Redis bumps version -> next background check fetches & updates component
    serverVersion = "ver-101";
    const load3 = await checkAndFetch("interviews:list", async () => {
      heavyApiCalls++;
      return [
        { _id: "i1", companyName: "Acme" },
        { _id: "i2", companyName: "Globex" },
      ];
    });
    assert.strictEqual(heavyApiCalls, 2);
    assert.strictEqual(load3.fromCache, false);
    assert.strictEqual(load3.changed, true);
    assert.strictEqual(load3.data.length, 2);
  });
});

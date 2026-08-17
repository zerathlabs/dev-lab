import fs from "node:fs";
import path from "node:path";
import express from "express";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { cacheMiddleware } from "../src/middleware/cache.middleware.js";
import { SqliteCacheStore } from "../src/utils/cache/sqlite-cache.js";

const testDbPath = path.join(process.cwd(), "temp", "test-cache.sqlite");

describe("SqliteCacheStore Unit & Integration Suite", () => {
  let cacheStore: SqliteCacheStore;

  beforeEach(() => {
    if (fs.existsSync(testDbPath)) {
      // eslint-disable-next-line style/max-statements-per-line
      try { fs.unlinkSync(testDbPath); }
      catch {}
    }
    cacheStore = new SqliteCacheStore({ dbPath: testDbPath, defaultTtlMs: 1000 });
  });

  afterEach(() => {
    if (cacheStore) {
      cacheStore.close();
    }
  });

  afterAll(() => {
    if (fs.existsSync(testDbPath)) {
      // eslint-disable-next-line style/max-statements-per-line
      try { fs.unlinkSync(testDbPath); }
      catch {}
    }
  });

  it("should persist entries in SQLite database across re-instantiation", () => {
    cacheStore.set("query:1", { name: "Oracle Table Data", total: 42 });

    const retrieved1 = cacheStore.get("query:1");
    expect(retrieved1).not.toBeNull();
    expect(retrieved1?.value).toEqual({ name: "Oracle Table Data", total: 42 });

    // Re-instantiate store pointing to same database file
    const newStore = new SqliteCacheStore({ dbPath: testDbPath });
    const retrieved2 = newStore.get("query:1");
    expect(retrieved2?.value).toEqual({ name: "Oracle Table Data", total: 42 });
    newStore.close();
  });

  it("should return stale cached data when Oracle DB or downstream service fails (Stale-on-Error)", async () => {
    let shouldFail = false;
    const testApp = express();
    testApp.use(cacheMiddleware({ store: cacheStore, durationMs: 10, staleOnError: true }));

    testApp.get("/oracle-tables", (_req, res) => {
      if (shouldFail) {
        return res.status(500).json({ error: "Oracle Connection Timeout" });
      }
      res.json({ tables: ["USERS", "ACCOUNTS", "TRANSACTIONS"] });
    });

    // 1st request succeeds -> saved to SQLite cache
    const res1 = await request(testApp).get("/oracle-tables");
    expect(res1.status).toBe(200);
    expect(res1.headers["x-cache"]).toBe("MISS");

    // Wait for TTL to expire
    await new Promise(resolve => setTimeout(resolve, 30));

    // Simulated Oracle connection failure
    shouldFail = true;

    // 2nd request fails -> falls back to stale SQLite cache!
    const res2 = await request(testApp).get("/oracle-tables");
    expect(res2.status).toBe(200);
    expect(res2.headers["x-cache"]).toBe("STALE-FALLBACK");
    expect(res2.body).toEqual({ tables: ["USERS", "ACCOUNTS", "TRANSACTIONS"] });
  });

  it("should delete entries by pattern in SQLite", () => {
    cacheStore.set("user:101", { id: 101 });
    cacheStore.set("user:102", { id: 102 });
    cacheStore.set("product:1", { name: "Gadget" });

    const count = cacheStore.deleteByPattern("^user:");
    expect(count).toBe(2);

    expect(cacheStore.get("user:101")).toBeNull();
    expect(cacheStore.get("product:1")).not.toBeNull();
  });
});

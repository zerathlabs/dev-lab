import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheMiddleware, clearCache, getCacheStats, loggerMiddleware, purgeCacheKey } from "../src/middleware/index.js";
import { InMemoryCacheStore } from "../src/utils/cache/index.js";
import { Logger } from "../src/utils/logger/index.js";

describe("Logger Middleware Suite", () => {
  it("should calculate duration and call Logger.http on request completion", async () => {
    const httpSpy = vi.spyOn(Logger, "http").mockImplementation(() => {});

    const testApp = express();
    testApp.use(loggerMiddleware());
    testApp.get("/test-log", (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const res = await request(testApp).get("/test-log");

    expect(res.status).toBe(200);
    expect(httpSpy).toHaveBeenCalledWith(
      "GET",
      "/test-log",
      200,
      expect.any(Number),
      expect.any(Object),
    );

    httpSpy.mockRestore();
  });

  it("should skip logging for configured skipPaths", async () => {
    const httpSpy = vi.spyOn(Logger, "http").mockImplementation(() => {});

    const testApp = express();
    testApp.use(loggerMiddleware({ skipPaths: ["/health-check"] }));
    testApp.get("/health-check", (_req, res) => {
      res.status(200).send("OK");
    });

    await request(testApp).get("/health-check");

    expect(httpSpy).not.toHaveBeenCalled();

    httpSpy.mockRestore();
  });
});

describe("InMemoryCacheStore Unit Suite", () => {
  let cacheStore: InMemoryCacheStore;

  beforeEach(() => {
    cacheStore = new InMemoryCacheStore({ maxSize: 2, defaultTtlMs: 1000 });
  });

  it("should store and retrieve non-expired values", () => {
    cacheStore.set("key1", "value1");
    const entry = cacheStore.get("key1");
    expect(entry).not.toBeNull();
    expect(entry?.value).toBe("value1");
  });

  it("should return null for expired keys", async () => {
    cacheStore.set("key1", "value1", 10); // 10ms TTL
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(cacheStore.get("key1")).toBeNull();
  });

  it("should evict oldest key when exceeding maxSize (LRU)", () => {
    cacheStore.set("key1", "val1");
    cacheStore.set("key2", "val2");
    cacheStore.set("key3", "val3"); // max size is 2

    expect(cacheStore.get("key1")).toBeNull();
    expect(cacheStore.get("key2")?.value).toBe("val2");
    expect(cacheStore.get("key3")?.value).toBe("val3");
  });

  it("should delete entries by pattern", () => {
    const store = new InMemoryCacheStore({ maxSize: 10 });
    store.set("user:1", "alice");
    store.set("user:2", "bob");
    store.set("post:1", "hello");

    const deleted = store.deleteByPattern("^user:");
    expect(deleted).toBe(2);
    expect(store.get("user:1")).toBeNull();
    expect(store.get("post:1")?.value).toBe("hello");
  });
});

describe("Cache Middleware Suite", () => {
  beforeEach(() => {
    clearCache();
  });

  it("should return MISS on first request and HIT on second request", async () => {
    let callCount = 0;
    const testApp = express();
    testApp.use(cacheMiddleware({ durationMs: 5000 }));
    testApp.get("/data", (_req, res) => {
      callCount++;
      res.json({ count: callCount, timestamp: Date.now() });
    });

    // 1st request -> Cache MISS
    const res1 = await request(testApp).get("/data");
    expect(res1.headers["x-cache"]).toBe("MISS");
    const firstBody = res1.body;
    expect(firstBody.count).toBe(1);

    // 2nd request -> Cache HIT
    const res2 = await request(testApp).get("/data");
    expect(res2.headers["x-cache"]).toBe("HIT");
    expect(res2.body.count).toBe(1);
    expect(res2.body.timestamp).toBe(firstBody.timestamp);
    expect(callCount).toBe(1);
  });

  it("should respect cache invalidation via purgeCacheKey", async () => {
    let callCount = 0;
    const testApp = express();
    testApp.use(cacheMiddleware({ durationMs: 5000 }));
    testApp.get("/items", (_req, res) => {
      callCount++;
      res.json({ count: callCount });
    });

    await request(testApp).get("/items");
    expect(callCount).toBe(1);

    // Purge the key
    purgeCacheKey("GET:/items");

    const res2 = await request(testApp).get("/items");
    expect(res2.headers["x-cache"]).toBe("MISS");
    expect(callCount).toBe(2);
  });

  it("should track cache stats (hits, misses, size)", async () => {
    const testApp = express();
    testApp.use(cacheMiddleware({ durationMs: 5000 }));
    testApp.get("/stats-test", (_req, res) => {
      res.json({ status: "ok" });
    });

    await request(testApp).get("/stats-test");
    await request(testApp).get("/stats-test");
    await request(testApp).get("/stats-test");

    const stats = getCacheStats();
    expect(stats.hits).toBe(2);
    expect(stats.misses).toBe(1);
    expect(stats.size).toBe(1);
    expect(stats.hitRate).toBeCloseTo(66.66, 1);
  });
});

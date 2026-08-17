import type { CacheEntry, CacheStoreOptions, ICacheStore } from "./types.js";
import { env } from "../../env.js";

import { SqliteCacheStore } from "./sqlite-cache.js";

export * from "./sqlite-cache.js";
export * from "./types.js";

export class InMemoryCacheStore<T = unknown> implements ICacheStore<T> {
  private cache = new Map<string, CacheEntry<T>>();
  private maxSize: number;
  private defaultTtlMs: number;
  private hits = 0;
  private misses = 0;

  constructor(options: CacheStoreOptions = {}) {
    this.maxSize = options.maxSize ?? 1000;
    this.defaultTtlMs = options.defaultTtlMs ?? 60_000; // 1 minute default
  }

  set(key: string, value: T, ttlMs?: number, headers?: Record<string, string | string[] | undefined>, statusCode?: number): void {
    const ttl = ttlMs ?? this.defaultTtlMs;
    const expiresAt = Date.now() + ttl;

    // Enforce LRU capacity limit if exceeded
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }

    // Refresh position for LRU
    this.cache.delete(key);
    this.cache.set(key, { value, expiresAt, headers, statusCode });
  }

  get(key: string): CacheEntry<T> | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.misses++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.misses++;
      return null;
    }

    // Move to end for LRU freshness
    this.cache.delete(key);
    this.cache.set(key, entry);
    this.hits++;
    return entry;
  }

  getStale(key: string): CacheEntry<T> | null {
    return this.cache.get(key) || null;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  deleteByPattern(pattern: string | RegExp): number {
    let deletedCount = 0;
    const regex = typeof pattern === "string" ? new RegExp(pattern) : pattern;

    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        if (this.cache.delete(key)) {
          deletedCount++;
        }
      }
    }

    return deletedCount;
  }

  clear(): void {
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
  }

  size(): number {
    this.cleanExpired();
    return this.cache.size;
  }

  getStats() {
    return {
      size: this.size(),
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits + this.misses > 0 ? (this.hits / (this.hits + this.misses)) * 100 : 0,
    };
  }

  private cleanExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }
}

// Global default cache instances for application-wide reuse
export const inMemoryCacheStore = new InMemoryCacheStore();

let _sqliteCacheStore: SqliteCacheStore | null = null;
export function getSqliteCacheStore(): SqliteCacheStore {
  if (!_sqliteCacheStore) {
    _sqliteCacheStore = new SqliteCacheStore();
  }
  return _sqliteCacheStore;
}

function getActiveStore(): ICacheStore {
  return env.CACHE_DRIVER === "memory" ? inMemoryCacheStore : getSqliteCacheStore();
}

export const defaultCacheStore: ICacheStore = {
  set: (...args) => getActiveStore().set(...args),
  get: (...args) => getActiveStore().get(...args),
  getStale: key => getActiveStore().getStale?.(key) || null,
  delete: (...args) => getActiveStore().delete(...args),
  deleteByPattern: (...args) => getActiveStore().deleteByPattern(...args),
  clear: () => getActiveStore().clear(),
  size: () => getActiveStore().size(),
  getStats: () => getActiveStore().getStats(),
};

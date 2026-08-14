import type { NextFunction, Request, Response } from "express";
import type { ICacheStore } from "../utils/cache/index.js";
import { defaultCacheStore } from "../utils/cache/index.js";

export type CacheMiddlewareOptions = {
  /**
   * Custom cache store instance (InMemoryCacheStore or SqliteCacheStore). Defaults to defaultCacheStore.
   */
  store?: ICacheStore;
  /**
   * Time to live for cache entries in milliseconds (default: 60000 = 60s).
   */
  durationMs?: number;
  /**
   * Custom cache key generator function. Default generates key from method + path.
   */
  keyGenerator?: (req: Request) => string;
  /**
   * Predicate function to bypass caching for specific requests.
   */
  skip?: (req: Request) => boolean;
  /**
   * Cache only HTTP 2xx status responses (default: true).
   */
  onlySuccess?: boolean;
  /**
   * Serve stale cached data if downstream handler/database throws an error or fails with 5xx (default: true).
   */
  staleOnError?: boolean;
};

export function cacheMiddleware(options: CacheMiddlewareOptions = {}) {
  const store = options.store || defaultCacheStore;
  const durationMs = options.durationMs ?? 60_000;
  const onlySuccess = options.onlySuccess ?? true;
  const staleOnError = options.staleOnError ?? true;

  const keyGenerator
    = options.keyGenerator
      || ((req: Request) => `${req.method}:${req.originalUrl || req.url}`);

  return (req: Request, res: Response, next: NextFunction): void => {
    // Only cache GET or HEAD requests by default
    if (req.method !== "GET" && req.method !== "HEAD") {
      return next();
    }

    if (options.skip && options.skip(req)) {
      return next();
    }

    const key = keyGenerator(req);
    const cachedEntry = store.get(key);

    if (cachedEntry) {
      res.setHeader("X-Cache", "HIT");
      res.setHeader("Cache-Control", `public, max-age=${Math.floor(durationMs / 1000)}`);

      if (cachedEntry.headers) {
        Object.entries(cachedEntry.headers).forEach(([header, val]) => {
          if (val !== undefined && header.toLowerCase() !== "x-cache") {
            res.setHeader(header, val);
          }
        });
      }

      res.status(cachedEntry.statusCode || 200).send(cachedEntry.value);
      return;
    }

    // Cache Miss handling
    res.setHeader("X-Cache", "MISS");

    const originalSend = res.send.bind(res);
    const originalJson = res.json.bind(res);

    // Override res.send to capture body
    res.send = function (body: unknown): Response {
      const statusCode = res.statusCode;
      const isSuccess = statusCode >= 200 && statusCode < 300;
      const isError = statusCode >= 500;

      // Handle Stale-on-Error if Oracle DB or downstream service failed
      if (isError && staleOnError && store.getStale) {
        const staleEntry = store.getStale(key);
        if (staleEntry) {
          res.status(staleEntry.statusCode || 200);
          res.setHeader("X-Cache", "STALE-FALLBACK");
          if (staleEntry.headers) {
            Object.entries(staleEntry.headers).forEach(([header, val]) => {
              if (val !== undefined && header.toLowerCase() !== "x-cache") {
                res.setHeader(header, val);
              }
            });
          }
          return originalSend(staleEntry.value);
        }
      }

      if (!onlySuccess || isSuccess) {
        store.set(
          key,
          body,
          durationMs,
          {
            "content-type": res.getHeader("content-type") as string | string[] | undefined,
          },
          statusCode,
        );
      }

      return originalSend(body);
    };

    // Override res.json to capture object/json body
    res.json = function (jsonBody: unknown): Response {
      const statusCode = res.statusCode;
      const isSuccess = statusCode >= 200 && statusCode < 300;
      const isError = statusCode >= 500;

      if (isError && staleOnError && store.getStale) {
        const staleEntry = store.getStale(key);
        if (staleEntry) {
          res.status(staleEntry.statusCode || 200);
          res.setHeader("X-Cache", "STALE-FALLBACK");
          if (staleEntry.headers) {
            Object.entries(staleEntry.headers).forEach(([header, val]) => {
              if (val !== undefined && header.toLowerCase() !== "x-cache") {
                res.setHeader(header, val);
              }
            });
          }
          const payload = typeof staleEntry.value === "string" ? staleEntry.value : JSON.stringify(staleEntry.value);
          return originalSend(payload);
        }
      }

      if (!onlySuccess || isSuccess) {
        store.set(
          key,
          jsonBody,
          durationMs,
          {
            "content-type": "application/json; charset=utf-8",
          },
          statusCode,
        );
      }

      return originalJson(jsonBody);
    };

    next();
  };
}

// Utility functions for external cache management
export function clearCache(store: ICacheStore = defaultCacheStore): void {
  store.clear();
}

export function purgeCacheKey(key: string, store: ICacheStore = defaultCacheStore): boolean {
  return store.delete(key);
}

export function purgeCacheByPattern(pattern: string | RegExp, store: ICacheStore = defaultCacheStore): number {
  return store.deleteByPattern(pattern);
}

export function getCacheStats(store: ICacheStore = defaultCacheStore) {
  return store.getStats();
}

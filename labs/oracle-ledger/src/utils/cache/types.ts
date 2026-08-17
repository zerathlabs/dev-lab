export type CacheEntry<T = unknown> = {
  value: T;
  expiresAt: number;
  headers?: Record<string, string | string[] | undefined>;
  statusCode?: number;
};

export type CacheStoreOptions = {
  maxSize?: number;
  defaultTtlMs?: number;
};

export type ICacheStore<T = unknown> = {
  set: (
    key: string,
    value: T,
    ttlMs?: number,
    headers?: Record<string, string | string[] | undefined>,
    statusCode?: number,
  ) => void;
  get: (key: string) => CacheEntry<T> | null;
  getStale?: (key: string) => CacheEntry<T> | null;
  delete: (key: string) => boolean;
  deleteByPattern: (pattern: string | RegExp) => number;
  clear: () => void;
  size: () => number;
  getStats: () => {
    size: number;
    hits: number;
    misses: number;
    hitRate: number;
  };
};

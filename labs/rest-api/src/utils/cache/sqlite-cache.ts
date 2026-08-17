import type { CacheEntry, CacheStoreOptions, ICacheStore } from "./types.js";
import fs from "node:fs";
import path from "node:path";

// Try importing native node:sqlite
let DatabaseSyncClass: any;
try {
  // eslint-disable-next-line ts/no-require-imports
  const sqlite = require("node:sqlite");
  DatabaseSyncClass = sqlite.DatabaseSync;
}
catch {
  // Fallback if node:sqlite isn't available
  DatabaseSyncClass = null;
}

export type SqliteCacheStoreOptions = {
  dbPath?: string;
} & CacheStoreOptions;

export class SqliteCacheStore<T = unknown> implements ICacheStore<T> {
  private db: any = null;
  private defaultTtlMs: number;
  private hits = 0;
  private misses = 0;

  constructor(options: SqliteCacheStoreOptions = {}) {
    this.defaultTtlMs = options.defaultTtlMs ?? 60_000;
    const dbPath = options.dbPath || path.join(process.cwd(), "temp", "cache.sqlite");

    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (DatabaseSyncClass) {
      try {
        this.db = new DatabaseSyncClass(dbPath);
        // Set busy_timeout and WAL mode to prevent locking issues
        this.db.exec("PRAGMA journal_mode = WAL;");
        this.db.exec("PRAGMA busy_timeout = 5000;");
        this.initSchema();
      }
      catch (err) {
        console.warn("[SqliteCacheStore] Failed to initialize SQLite DB, falling back to memory.", err);
      }
    }
  }

  private initSchema(): void {
    if (!this.db)
      return;
    try {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS http_cache (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          headers TEXT,
          status_code INTEGER DEFAULT 200,
          expires_at INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_expires_at ON http_cache(expires_at);
      `);
    }
    catch (err) {
      console.error("[SqliteCacheStore] Schema init error:", err);
    }
  }

  set(
    key: string,
    value: T,
    ttlMs?: number,
    headers?: Record<string, string | string[] | undefined>,
    statusCode?: number,
  ): void {
    if (!this.db)
      return;

    try {
      const ttl = ttlMs ?? this.defaultTtlMs;
      const now = Date.now();
      const expiresAt = now + ttl;

      const serializedValue = typeof value === "string" ? value : JSON.stringify(value);
      const serializedHeaders = headers ? JSON.stringify(headers) : null;
      const status = statusCode ?? 200;

      const stmt = this.db.prepare(`
        INSERT INTO http_cache (key, value, headers, status_code, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET
          value = excluded.value,
          headers = excluded.headers,
          status_code = excluded.status_code,
          expires_at = excluded.expires_at,
          created_at = excluded.created_at
      `);

      stmt.run(key, serializedValue, serializedHeaders, status, expiresAt, now);
    }
    catch (err) {
      console.warn("[SqliteCacheStore] Error writing to cache:", err);
    }
  }

  get(key: string): CacheEntry<T> | null {
    if (!this.db) {
      this.misses++;
      return null;
    }

    try {
      const stmt = this.db.prepare("SELECT * FROM http_cache WHERE key = ?");
      const row = stmt.get(key) as any;

      if (!row) {
        this.misses++;
        return null;
      }

      if (Date.now() > row.expires_at) {
        this.misses++;
        return null;
      }

      this.hits++;
      return this.parseRow(row);
    }
    catch {
      this.misses++;
      return null;
    }
  }

  getStale(key: string): CacheEntry<T> | null {
    if (!this.db)
      return null;

    try {
      const stmt = this.db.prepare("SELECT * FROM http_cache WHERE key = ?");
      const row = stmt.get(key) as any;

      if (!row)
        return null;
      return this.parseRow(row);
    }
    catch {
      return null;
    }
  }

  delete(key: string): boolean {
    if (!this.db)
      return false;

    try {
      const stmt = this.db.prepare("DELETE FROM http_cache WHERE key = ?");
      const result = stmt.run(key);
      return (result.changes ?? 0) > 0;
    }
    catch {
      return false;
    }
  }

  deleteByPattern(pattern: string | RegExp): number {
    if (!this.db)
      return 0;

    try {
      const regex = typeof pattern === "string" ? new RegExp(pattern) : pattern;
      const stmtSelect = this.db.prepare("SELECT key FROM http_cache");
      const rows = stmtSelect.all() as Array<{ key: string }>;
      let deletedCount = 0;

      for (const row of rows) {
        if (regex.test(row.key)) {
          if (this.delete(row.key)) {
            deletedCount++;
          }
        }
      }

      return deletedCount;
    }
    catch {
      return 0;
    }
  }

  clear(): void {
    if (!this.db)
      return;

    try {
      this.db.exec("DELETE FROM http_cache");
      this.hits = 0;
      this.misses = 0;
    }
    catch {
      // Ignored
    }
  }

  size(): number {
    if (!this.db)
      return 0;

    try {
      this.cleanExpired();
      const stmt = this.db.prepare("SELECT COUNT(*) as count FROM http_cache");
      const row = stmt.get() as any;
      return row?.count ?? 0;
    }
    catch {
      return 0;
    }
  }

  getStats() {
    return {
      size: this.size(),
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits + this.misses > 0 ? (this.hits / (this.hits + this.misses)) * 100 : 0,
    };
  }

  close(): void {
    if (this.db) {
      try {
        this.db.close();
      }
      catch {}
      this.db = null;
    }
  }

  private cleanExpired(): void {
    if (!this.db)
      return;
    try {
      const stmt = this.db.prepare("DELETE FROM http_cache WHERE expires_at < ?");
      stmt.run(Date.now());
    }
    catch {
      // Ignored
    }
  }

  private parseRow(row: any): CacheEntry<T> {
    let value: T = row.value;
    try {
      value = JSON.parse(row.value);
    }
    catch {
      // Raw string
    }

    let headers: Record<string, string | string[] | undefined> | undefined;
    if (row.headers) {
      try {
        headers = JSON.parse(row.headers);
      }
      catch {
        // Ignored
      }
    }

    return {
      value,
      expiresAt: row.expires_at,
      headers,
      statusCode: row.status_code,
    };
  }
}

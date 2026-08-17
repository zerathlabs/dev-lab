/* eslint-disable node/no-process-env */
import type { PostgresDatabase } from "./types.js";
import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";

const { Pool } = pg;

export type PostgresConfig = {
  connectionString?: string;
  max?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
};

let pgPool: pg.Pool | null = null;
let pgKysely: Kysely<PostgresDatabase> | null = null;

export function getPgPool(config: PostgresConfig = {}): pg.Pool {
  if (!pgPool) {
    const connectionString = config.connectionString || process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/dev_lab";
    pgPool = new Pool({
      connectionString,
      max: config.max ?? 20,
      idleTimeoutMillis: config.idleTimeoutMillis ?? 30000,
      connectionTimeoutMillis: config.connectionTimeoutMillis ?? 5000,
    });
  }
  return pgPool;
}

export function getPgDb(config: PostgresConfig = {}): Kysely<PostgresDatabase> {
  if (!pgKysely) {
    const pool = getPgPool(config);
    pgKysely = new Kysely<PostgresDatabase>({
      dialect: new PostgresDialect({
        pool,
      }),
    });
  }
  return pgKysely;
}

export const pgDb = getPgDb();

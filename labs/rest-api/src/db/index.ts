import type { Database } from "./types.js";
import { Kysely } from "kysely";
import { OracleDialect } from "kysely-oracledb";
import oracledb from "oracledb";
import { env } from "@/env.js";
import { Logger } from "@/utils/logger/index.js";

export let db: Kysely<Database>;

export async function initDatabase(): Promise<Kysely<Database>> {
  const user = env.DB_USERNAME;
  const password = env.DB_PASSWORD;
  const connectString = env.DB_CONNECT_STRING;

  Logger.info(`[Oracle] Connecting to ${connectString} as user "${user}"...`);

  const pool = await oracledb.createPool({
    user,
    password,
    connectString,
    poolMin: 0,
    poolMax: 10,
    poolIncrement: 1,
    poolTimeout: 60, // Close idle connections after 60 seconds
    poolPingInterval: 1, // Ping connection on checkout if idle for >1s (Prevents NJS-500/NJS-501/ECONNRESET)
    connectTimeout: 15, // 15 seconds connection timeout
  });

  db = new Kysely<Database>({
    dialect: new OracleDialect({ pool }),
  });

  return db;
}

/**
 * Executes a database operation with automatic retry on transient connection drops (NJS-500, NJS-501, ECONNRESET).
 */
export async function withDbRetry<T>(fn: () => Promise<T>, retries = 2, delayMs = 500): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    }
    catch (err: any) {
      attempt++;
      const errorMessage = err?.message || String(err);
      const isConnectionError
        = errorMessage.includes("NJS-500")
          || errorMessage.includes("NJS-501")
          || errorMessage.includes("ECONNRESET")
          || errorMessage.includes("ORA-03113")
          || errorMessage.includes("ORA-03114");

      if (isConnectionError && attempt <= retries) {
        Logger.warn(`[Oracle DB Retry] Connection dropped (${errorMessage.split("\n")[0]}). Retrying attempt ${attempt}/${retries}...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
}

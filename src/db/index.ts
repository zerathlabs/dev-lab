import { env } from "@/env.js";
import { Logger } from "@/utils/logger/index.js";
import { Kysely } from "kysely";
import { OracleDialect } from "kysely-oracledb";
import oracledb from "oracledb";
import type { Database } from "./types.js";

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
    poolMin: 1,
    poolMax: 5,
    poolIncrement: 1,
  });

  db = new Kysely<Database>({
    dialect: new OracleDialect({ pool } as any),
  });

  return db;
}

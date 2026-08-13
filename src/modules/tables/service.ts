import { db } from "@/db/index.js";
import { sql } from "kysely";
import type { TablesResponse } from "./model.js";

export async function fetchUserTables(): Promise<TablesResponse> {
  const result = await sql<{ TABLE_NAME: string }>`
    SELECT TABLE_NAME FROM USER_TABLES ORDER BY TABLE_NAME ASC
  `.execute(db);

  const tables = result.rows.map((r) => r.TABLE_NAME);

  return {
    success: true,
    count: tables.length,
    tables,
  };
}

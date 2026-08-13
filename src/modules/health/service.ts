import { db } from "@/db/index.js";
import { env } from "@/env.js";
import { sql } from "kysely";
import type { HealthStatusResponse } from "./model.js";

export async function checkHealth(): Promise<HealthStatusResponse> {
  const result = await sql<{ CURRENT_TIME: string }>`
    SELECT TO_CHAR(SYSDATE, 'YYYY-MM-DD HH24:MI:SS') AS CURRENT_TIME FROM DUAL
  `.execute(db);

  return {
    status: "connected",
    dbType: env.DB_TYPE,
    currentTime: result.rows[0]?.CURRENT_TIME,
  };
}

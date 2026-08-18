import type { JsonTestResponse } from "./model.js";
import { oracleDb } from "@dev-lab/db";
import { sql } from "kysely";

export async function executeJsonTest(): Promise<JsonTestResponse> {
  const result = await sql<{ JSON_DATA: string }>`
    SELECT JSON_OBJECT(
      'status' VALUE 'ok',
      'serverTime' VALUE TO_CHAR(SYSDATE, 'YYYY-MM-DD HH24:MI:SS'),
      'items' VALUE JSON_ARRAY(10, 20, 30)
    ) AS JSON_DATA FROM DUAL
  `.execute(oracleDb);

  const rawJson = result.rows[0]?.JSON_DATA ?? "{}";
  const parsed = JSON.parse(rawJson);

  return {
    success: true,
    rawSqlOutput: rawJson,
    parsedJson: parsed,
  };
}

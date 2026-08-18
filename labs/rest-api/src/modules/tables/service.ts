import type {
  ColumnDetail,
  ConstraintDetail,
  DatabaseSummaryResponse,
  TableDataResponse,
  TableDetailsResponse,
  TablesResponse,
  TableSummaryItem,
} from "./model.js";
import { oracleDb } from "@dev-lab/db";
import { sql } from "kysely";

export async function fetchUserTables(options?: {
  search?: string;
  details?: boolean;
}): Promise<TablesResponse> {
  const searchPattern = options?.search ? `%${options.search.trim().toUpperCase()}%` : null;

  if (options?.details) {
    const result = searchPattern
      ? await sql<{
          TABLE_NAME: string;
          NUM_ROWS: number | null;
          LAST_ANALYZED: string | null;
        }>`
          SELECT TABLE_NAME, NUM_ROWS, TO_CHAR(LAST_ANALYZED, 'YYYY-MM-DD HH24:MI:SS') AS LAST_ANALYZED 
          FROM USER_TABLES 
          WHERE TABLE_NAME LIKE ${searchPattern}
          ORDER BY TABLE_NAME ASC
        `.execute(oracleDb)
      : await sql<{
          TABLE_NAME: string;
          NUM_ROWS: number | null;
          LAST_ANALYZED: string | null;
        }>`
          SELECT TABLE_NAME, NUM_ROWS, TO_CHAR(LAST_ANALYZED, 'YYYY-MM-DD HH24:MI:SS') AS LAST_ANALYZED 
          FROM USER_TABLES 
          ORDER BY TABLE_NAME ASC
        `.execute(oracleDb);

    const tables: TableSummaryItem[] = result.rows.map(r => ({
      tableName: r.TABLE_NAME,
      numRows: r.NUM_ROWS !== null ? Number(r.NUM_ROWS) : null,
      lastAnalyzed: r.LAST_ANALYZED,
    }));

    return {
      success: true,
      count: tables.length,
      search: options?.search,
      tables,
    };
  }

  const result = searchPattern
    ? await sql<{ TABLE_NAME: string }>`
        SELECT TABLE_NAME FROM USER_TABLES 
        WHERE TABLE_NAME LIKE ${searchPattern}
        ORDER BY TABLE_NAME ASC
      `.execute(oracleDb)
    : await sql<{ TABLE_NAME: string }>`
        SELECT TABLE_NAME FROM USER_TABLES ORDER BY TABLE_NAME ASC
      `.execute(oracleDb);

  const tables = result.rows.map(r => r.TABLE_NAME);

  return {
    success: true,
    count: tables.length,
    search: options?.search,
    tables,
  };
}

export async function fetchTableDetails(tableName: string): Promise<TableDetailsResponse> {
  const formattedTableName = tableName.trim().toUpperCase();

  const colsResult = await sql<{
    COLUMN_NAME: string;
    DATA_TYPE: string;
    DATA_LENGTH: number;
    DATA_PRECISION: number | null;
    DATA_SCALE: number | null;
    NULLABLE: string;
    COLUMN_ID: number;
  }>`
    SELECT 
      COLUMN_NAME, 
      DATA_TYPE, 
      DATA_LENGTH, 
      DATA_PRECISION, 
      DATA_SCALE, 
      NULLABLE, 
      COLUMN_ID 
    FROM USER_TAB_COLUMNS 
    WHERE TABLE_NAME = ${formattedTableName} 
    ORDER BY COLUMN_ID ASC
  `.execute(oracleDb);

  if (colsResult.rows.length === 0) {
    throw new Error(`Table "${formattedTableName}" does not exist in schema or has no columns.`);
  }

  const columns: ColumnDetail[] = colsResult.rows.map(c => ({
    columnName: c.COLUMN_NAME,
    dataType: c.DATA_TYPE,
    dataLength: Number(c.DATA_LENGTH),
    dataPrecision: c.DATA_PRECISION !== null ? Number(c.DATA_PRECISION) : null,
    dataScale: c.DATA_SCALE !== null ? Number(c.DATA_SCALE) : null,
    nullable: c.NULLABLE === "Y",
    columnId: Number(c.COLUMN_ID),
  }));

  const constrResult = await sql<{
    CONSTRAINT_NAME: string;
    CONSTRAINT_TYPE: string;
    COLUMN_NAME: string;
    REF_TABLE: string | null;
    REF_COLUMN: string | null;
  }>`
    SELECT 
      c.CONSTRAINT_NAME, 
      c.CONSTRAINT_TYPE, 
      cc.COLUMN_NAME, 
      r_cc.TABLE_NAME AS REF_TABLE,
      r_cc.COLUMN_NAME AS REF_COLUMN
    FROM USER_CONSTRAINTS c
    JOIN USER_CONS_COLUMNS cc ON c.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
    LEFT JOIN USER_CONS_COLUMNS r_cc ON c.R_CONSTRAINT_NAME = r_cc.CONSTRAINT_NAME AND cc.POSITION = r_cc.POSITION
    WHERE c.TABLE_NAME = ${formattedTableName}
      AND c.CONSTRAINT_TYPE IN ('P', 'R', 'U', 'C')
    ORDER BY c.CONSTRAINT_TYPE, c.CONSTRAINT_NAME, cc.POSITION
  `.execute(oracleDb);

  const constraintTypeMap: Record<string, string> = {
    P: "PRIMARY KEY",
    R: "FOREIGN KEY",
    U: "UNIQUE",
    C: "CHECK",
  };

  const constraints: ConstraintDetail[] = constrResult.rows.map(r => ({
    constraintName: r.CONSTRAINT_NAME,
    constraintType: constraintTypeMap[r.CONSTRAINT_TYPE] || r.CONSTRAINT_TYPE,
    columnName: r.COLUMN_NAME,
    refTable: r.REF_TABLE,
    refColumn: r.REF_COLUMN,
  }));

  return {
    success: true,
    tableName: formattedTableName,
    columns,
    constraints,
  };
}

export async function fetchTableData(
  tableName: string,
  limit = 10,
  offset = 0,
): Promise<TableDataResponse> {
  const formattedTableName = tableName.trim().toUpperCase();

  // Validate table existence against USER_TABLES
  const existsResult = await sql<{ TABLE_NAME: string }>`
    SELECT TABLE_NAME FROM USER_TABLES WHERE TABLE_NAME = ${formattedTableName}
  `.execute(oracleDb);

  if (existsResult.rows.length === 0) {
    throw new Error(`Table "${formattedTableName}" does not exist in schema.`);
  }

  const safeLimit = Math.max(1, Math.min(limit, 100));
  const safeOffset = Math.max(0, offset);

  const dataResult = await sql<Record<string, unknown>>`
    SELECT * FROM ${sql.table(formattedTableName)} 
    OFFSET ${safeOffset} ROWS FETCH NEXT ${safeLimit} ROWS ONLY
  `.execute(oracleDb);

  return {
    success: true,
    tableName: formattedTableName,
    count: dataResult.rows.length,
    limit: safeLimit,
    offset: safeOffset,
    data: dataResult.rows,
  };
}

export async function fetchDatabaseSummary(): Promise<DatabaseSummaryResponse> {
  const countResult = await sql<{ TOTAL_TABLES: number }>`
    SELECT COUNT(*) AS TOTAL_TABLES FROM USER_TABLES
  `.execute(oracleDb);

  const topTablesResult = await sql<{ TABLE_NAME: string; NUM_ROWS: number | null }>`
    SELECT TABLE_NAME, NVL(NUM_ROWS, 0) AS NUM_ROWS 
    FROM USER_TABLES 
    ORDER BY NVL(NUM_ROWS, 0) DESC 
    FETCH NEXT 5 ROWS ONLY
  `.execute(oracleDb);

  return {
    success: true,
    totalTables: Number(countResult.rows[0]?.TOTAL_TABLES ?? 0),
    topTablesByRows: topTablesResult.rows.map(r => ({
      tableName: r.TABLE_NAME,
      numRows: Number(r.NUM_ROWS ?? 0),
    })),
  };
}

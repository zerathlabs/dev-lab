/* eslint-disable node/no-process-env */

/**
 * ==============================================================================
 * Oracle Remote-to-Local Database Synchronizer & Resilient Clone Tool
 * ==============================================================================
 *
 * @description
 * This script automates cloning schema DDLs and data records from a remote
 * Oracle Database instance into your local Docker Oracle DB instance.
 *
 * Resilience & Features:
 * 1. ResultSet streaming cursor (prevents NJS-500 WAN network buffer drops).
 * 2. Native Date Handling (Fixes ORA-01858 format issues).
 * 3. Auto-Resume (Skips already populated local tables).
 * 4. High-Performance Batch Inserts via `oracledb.executeMany()`.
 *
 * Usage:
 *   pnpm run sync:db
 * ==============================================================================
 */

import oracledb from "oracledb";
import { env } from "../env.js";
import { Logger } from "../utils/logger/index.js";

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [oracledb.CLOB];

const REMOTE_CONFIG = {
  user: env.DB_USERNAME,
  password: env.DB_PASSWORD,
  connectString: process.env.REMOTE_DB_CONNECT_STRING || env.DB_CONNECT_STRING,
  connectTimeout: 30,
};

const LOCAL_CONFIG = {
  user: process.env.LOCAL_DB_USERNAME || "accts",
  password: process.env.LOCAL_DB_PASSWORD || "accts",
  connectString: process.env.LOCAL_DB_CONNECT_STRING || "localhost:1521/FREEPDB1",
};

function mapColumnType(col: { DATA_TYPE: string; DATA_LENGTH: number; DATA_PRECISION: number | null; DATA_SCALE: number | null }): string {
  const type = col.DATA_TYPE.toUpperCase();

  if (type.includes("VARCHAR2") || type.includes("NVARCHAR2")) {
    return `VARCHAR2(${Math.min(col.DATA_LENGTH || 255, 4000)})`;
  }
  if (type.includes("CHAR")) {
    return `CHAR(${Math.min(col.DATA_LENGTH || 1, 2000)})`;
  }
  if (type.includes("NUMBER")) {
    if (col.DATA_PRECISION !== null && col.DATA_PRECISION !== undefined) {
      if (col.DATA_SCALE !== null && col.DATA_SCALE !== undefined) {
        return `NUMBER(${col.DATA_PRECISION}, ${col.DATA_SCALE})`;
      }
      return `NUMBER(${col.DATA_PRECISION})`;
    }
    return "NUMBER";
  }
  if (type.includes("DATE")) {
    return "DATE";
  }
  if (type.includes("TIMESTAMP")) {
    return "TIMESTAMP";
  }
  if (type.includes("CLOB")) {
    return "CLOB";
  }
  if (type.includes("BLOB")) {
    return "BLOB";
  }

  return "VARCHAR2(4000)";
}

async function getRemoteConn(existingConn: oracledb.Connection | null, retries = 5, delayMs = 3000): Promise<oracledb.Connection | null> {
  if (existingConn) {
    try {
      await existingConn.ping();
      return existingConn;
    }
    catch {
      try {
        await existingConn.close();
      }
      catch {
        // Ignored
      }
    }
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await oracledb.getConnection(REMOTE_CONFIG);
    }
    catch (err: any) {
      if (attempt === retries) {
        Logger.warn(`  └─ [Remote] Connection failed: ${err?.message?.split("\n")[0]}`);
        return null;
      }
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  return null;
}

async function syncRemoteOracleDatabase() {
  let remoteConn: oracledb.Connection | null = null;
  let localConn: oracledb.Connection | null = null;

  try {
    Logger.info("==================================================");
    Logger.info("🚀 Starting Remote Oracle -> Local Docker DB Sync");
    Logger.info(`Remote: ${REMOTE_CONFIG.connectString} (User: ${REMOTE_CONFIG.user})`);
    Logger.info(`Local:  ${LOCAL_CONFIG.connectString} (User: ${LOCAL_CONFIG.user})`);
    Logger.info("==================================================");

    remoteConn = await getRemoteConn(null);
    if (!remoteConn) {
      Logger.error("❌ Failed to connect to Remote Oracle DB initially.");
      return;
    }
    Logger.info("✅ Connected to Remote Oracle DB!");

    Logger.info("[2/4] Connecting to Local Docker Oracle DB...");
    localConn = await oracledb.getConnection(LOCAL_CONFIG);
    Logger.info("✅ Connected to Local Oracle DB!");

    const tablesResult = await remoteConn.execute<{ TABLE_NAME: string }>(`
      SELECT TABLE_NAME FROM USER_TABLES ORDER BY TABLE_NAME
    `);

    const tables = (tablesResult.rows || []).map(r => r.TABLE_NAME);
    Logger.info(`[3/4] Found ${tables.length} tables in schema "${REMOTE_CONFIG.user}".`);

    for (let i = 0; i < tables.length; i++) {
      const tableName = tables[i];
      Logger.info(`\n[${i + 1}/${tables.length}] Table: ${tableName}`);

      let existingRows = 0;
      try {
        const countRes = await localConn.execute<{ CNT: number }>(`SELECT COUNT(*) AS CNT FROM "${tableName}"`);
        existingRows = countRes.rows?.[0]?.CNT || 0;
      }
      catch {
        // Table doesn't exist locally yet
      }

      if (existingRows > 0) {
        Logger.info(`  └─ Local table "${tableName}" already has ${existingRows} rows. Skipping.`);
        continue;
      }

      remoteConn = await getRemoteConn(remoteConn);
      if (!remoteConn) {
        Logger.warn(`  └─ Skipping "${tableName}" due to remote DB connection error.`);
        continue;
      }

      // 1. Get column metadata
      let columns: any[] = [];
      try {
        const colsResult = await remoteConn.execute<{
          COLUMN_NAME: string;
          DATA_TYPE: string;
          DATA_LENGTH: number;
          DATA_PRECISION: number | null;
          DATA_SCALE: number | null;
          NULLABLE: string;
        }>(`
          SELECT COLUMN_NAME, DATA_TYPE, DATA_LENGTH, DATA_PRECISION, DATA_SCALE, NULLABLE
          FROM USER_TAB_COLUMNS
          WHERE TABLE_NAME = :tbl
          ORDER BY COLUMN_ID
        `, [tableName]);
        columns = colsResult.rows || [];
      }
      catch (err: any) {
        Logger.warn(`  └─ Remote error reading columns for "${tableName}": ${err?.message?.split("\n")[0]}`);
        continue;
      }

      if (columns.length === 0) {
        Logger.warn(`Skipping ${tableName} (no columns found).`);
        continue;
      }

      // 2. Create table locally if missing
      const colDefs = columns.map(c => `"${c.COLUMN_NAME}" ${mapColumnType(c)}`).join(", ");
      const createSql = `CREATE TABLE "${tableName}" (${colDefs})`;

      try {
        await localConn.execute(createSql);
        Logger.info(`  └─ Created local table "${tableName}".`);
      }
      catch (err: any) {
        if (!err?.message?.includes("ORA-00955")) {
          Logger.warn(`  └─ Warning creating table "${tableName}": ${err?.message?.split("\n")[0]}`);
        }
      }

      // 3. Stream data from Remote with ResultSet
      const colNames = columns.map(c => `"${c.COLUMN_NAME}"`).join(", ");
      const placeholders = columns.map((_, idx) => `:${idx + 1}`).join(", ");
      const insertSql = `INSERT INTO "${tableName}" (${colNames}) VALUES (${placeholders})`;

      let insertedCount = 0;
      const chunkSize = 250;

      try {
        const selectQuery = tableName === "ACTLEDGER"
          ? `SELECT * FROM "${tableName}" WHERE COMP_CODE = 'CAP' AND yearcode >= 2024`
          : `SELECT * FROM "${tableName}"`;

        const queryRes = await remoteConn.execute(selectQuery, [], { resultSet: true, fetchArraySize: chunkSize });
        const rs = queryRes.resultSet;

        if (rs) {
          while (true) {
            const rows = (await rs.getRows(chunkSize)) as Array<Record<string, unknown>>;
            if (!rows || rows.length === 0)
              break;

            const bindMatrix = rows.map(row => columns.map(c => row[c.COLUMN_NAME] ?? null));
            try {
              const res = await localConn.executeMany(insertSql, bindMatrix, { autoCommit: true });
              insertedCount += res.rowsAffected || rows.length;
            }
            catch (err: any) {
              Logger.error(`  └─ Error inserting batch into "${tableName}":`, err?.message?.split("\n")[0]);
            }
          }
          await rs.close();
        }
      }
      catch (err: any) {
        Logger.warn(`  └─ Error streaming remote data for "${tableName}": ${err?.message?.split("\n")[0]}`);
      }

      Logger.info(`  └─ Successfully migrated ${insertedCount} rows into "${tableName}".`);
    }

    Logger.info("\n==================================================");
    Logger.info("🎉 Database Synchronization Completed Successfully!");
    Logger.info("==================================================");
  }
  catch (error) {
    Logger.error("❌ Synchronization failed:", error);
  }
  finally {
    if (remoteConn) {
      try {
        await remoteConn.close();
      }
      catch {
        // Ignored
      }
    }
    if (localConn) {
      try {
        await localConn.close();
      }
      catch {
        // Ignored
      }
    }
  }
}

syncRemoteOracleDatabase();

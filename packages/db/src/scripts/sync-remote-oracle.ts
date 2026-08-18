/* eslint-disable no-console */
/* eslint-disable node/no-process-env */
import oracledb from "oracledb";
import "dotenv/config";

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [oracledb.CLOB];

const REMOTE_CONFIG = {
  user: process.env.REMOTE_DB_USERNAME || process.env.DB_USERNAME || "accts",
  password: process.env.REMOTE_DB_PASSWORD || process.env.DB_PASSWORD || "accts",
  connectString: process.env.REMOTE_DB_CONNECT_STRING || "otantiktest.dyndns.biz:1521/orcl",
  connectTimeout: 30,
};

const LOCAL_CONFIG = {
  user: process.env.DB_USERNAME || "accts",
  password: process.env.DB_PASSWORD || "accts",
  connectString: process.env.DB_CONNECT_STRING || "localhost:1521/FREEPDB1",
};

function mapColumnType(col: {
  DATA_TYPE: string;
  DATA_LENGTH: number;
  DATA_PRECISION: number | null;
  DATA_SCALE: number | null;
}): string {
  const type = col.DATA_TYPE.toUpperCase();

  if (type === "NUMBER") {
    if (col.DATA_PRECISION !== null) {
      if (col.DATA_SCALE !== null && col.DATA_SCALE > 0) {
        return `NUMBER(${col.DATA_PRECISION}, ${col.DATA_SCALE})`;
      }
      return `NUMBER(${col.DATA_PRECISION})`;
    }
    return "NUMBER";
  }

  if (type.includes("CHAR") || type === "VARCHAR2") {
    const len = col.DATA_LENGTH > 0 ? col.DATA_LENGTH : 255;
    return `VARCHAR2(${Math.min(len, 4000)})`;
  }

  if (type === "NVARCHAR2") {
    return `NVARCHAR2(${Math.min(col.DATA_LENGTH || 255, 2000)})`;
  }

  if (type === "DATE")
    return "DATE";
  if (type.includes("TIMESTAMP"))
    return "TIMESTAMP";
  if (type === "CLOB")
    return "CLOB";
  if (type === "BLOB")
    return "BLOB";
  if (type === "RAW")
    return `RAW(${col.DATA_LENGTH || 2000})`;

  return "VARCHAR2(255)";
}

export async function syncRemoteOracle() {
  console.log("==================================================");
  console.log("🚀 Oracle Remote -> Local DB Sync & Cloning Tool");
  console.log("==================================================");
  console.log(`📡 Remote DB: ${REMOTE_CONFIG.connectString} (User: ${REMOTE_CONFIG.user})`);
  console.log(`🏠 Local DB:  ${LOCAL_CONFIG.connectString} (User: ${LOCAL_CONFIG.user})`);
  console.log("==================================================\n");

  let remoteConn: oracledb.Connection | null = null;
  let localConn: oracledb.Connection | null = null;

  try {
    console.log("[1/4] Connecting to Remote Oracle Database...");
    remoteConn = await oracledb.getConnection(REMOTE_CONFIG);
    console.log("✓ Connected to Remote Oracle DB.");

    console.log("[2/4] Connecting to Local Docker Oracle Database...");
    localConn = await oracledb.getConnection(LOCAL_CONFIG);
    console.log("✓ Connected to Local Docker Oracle DB.");

    console.log("[3/4] Fetching all user tables from Remote Database...");
    const tablesResult = await remoteConn.execute<{ TABLE_NAME: string }>(
      "SELECT TABLE_NAME FROM USER_TABLES ORDER BY TABLE_NAME ASC",
    );

    const tables = tablesResult.rows?.map(r => r.TABLE_NAME) || [];
    console.log(`✓ Found ${tables.length} tables to clone.\n`);

    // Pre-check local tables to support auto-resume
    const localTablesResult = await localConn.execute<{ TABLE_NAME: string }>(
      "SELECT TABLE_NAME FROM USER_TABLES",
    );
    const existingLocalTables = new Set(
      localTablesResult.rows?.map(r => r.TABLE_NAME) || [],
    );

    let clonedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < tables.length; i++) {
      const tableName = tables[i]!;
      const progress = `[${i + 1}/${tables.length}]`;

      // 1. Create table locally if missing
      if (!existingLocalTables.has(tableName)) {
        try {
          const colsResult = await remoteConn.execute<{
            COLUMN_NAME: string;
            DATA_TYPE: string;
            DATA_LENGTH: number;
            DATA_PRECISION: number | null;
            DATA_SCALE: number | null;
            NULLABLE: string;
          }>(
            `SELECT COLUMN_NAME, DATA_TYPE, DATA_LENGTH, DATA_PRECISION, DATA_SCALE, NULLABLE 
             FROM USER_TAB_COLUMNS 
             WHERE TABLE_NAME = :t 
             ORDER BY COLUMN_ID ASC`,
            [tableName],
          );

          if (colsResult.rows && colsResult.rows.length > 0) {
            const colDefs = colsResult.rows.map((c) => {
              const typeDef = mapColumnType(c);
              const nullDef = c.NULLABLE === "N" ? " NOT NULL" : "";
              return `"${c.COLUMN_NAME}" ${typeDef}${nullDef}`;
            });

            const createSql = `CREATE TABLE "${tableName}" (\n  ${colDefs.join(",\n  ")}\n)`;
            await localConn.execute(createSql);
            existingLocalTables.add(tableName);
          }
        }
        catch (err: any) {
          console.warn(`⚠️ ${progress} Failed to create table "${tableName}": ${err.message}`);
          continue;
        }
      }

      // 2. Check if local table already has data (Auto-resume feature)
      try {
        const localCountRes = await localConn.execute<{ CNT: number }>(
          `SELECT COUNT(*) AS CNT FROM "${tableName}"`,
        );
        const localRows = Number(localCountRes.rows?.[0]?.CNT || 0);
        if (localRows > 0) {
          skippedCount++;
          continue;
        }
      }
      catch {}

      // 3. Stream data from remote via ResultSet cursor & batch insert locally
      try {
        const remoteStreamResult = await remoteConn.execute(
          `SELECT * FROM "${tableName}"`,
          [],
          { resultSet: true, fetchArraySize: 500 },
        );

        const rs = remoteStreamResult.resultSet;
        if (!rs)
          continue;

        const metaData = remoteStreamResult.metaData || [];
        const colNames = metaData.map(m => `"${m.name}"`);
        const bindPlaceholders = metaData.map((_, idx) => `:${idx + 1}`);

        const insertSql = `INSERT INTO "${tableName}" (${colNames.join(", ")}) VALUES (${bindPlaceholders.join(", ")})`;

        let totalTableRows = 0;

        while (true) {
          const batch = await rs.getRows(500);
          if (!batch || batch.length === 0) {
            break;
          }

          // Convert row objects/arrays into bind parameters
          const binds = batch.map((row: any) => {
            if (Array.isArray(row)) {
              return row;
            }
            return metaData.map(m => row[m.name]);
          });

          await localConn.executeMany(insertSql, binds, {
            autoCommit: false,
          });

          totalTableRows += batch.length;
        }

        await rs.close();
        await localConn.commit();

        if (totalTableRows > 0) {
          console.log(`✓ ${progress} Synced "${tableName}" (${totalTableRows} rows)`);
          clonedCount++;
        }
        else {
          skippedCount++;
        }
      }
      catch (err: any) {
        console.warn(`⚠️ ${progress} Error syncing data for "${tableName}": ${err.message}`);
        try {
          await localConn.rollback();
        }
        catch {}
      }
    }

    console.log("\n==================================================");
    console.log(`🎉 Sync Complete! Cloned: ${clonedCount} tables | Skipped/Empty: ${skippedCount}`);
    console.log("==================================================");
  }
  finally {
    if (remoteConn) {
      try {
        await remoteConn.close();
      }
      catch {}
    }
    if (localConn) {
      try {
        await localConn.close();
      }
      catch {}
    }
  }
}

if (process.argv[1]?.endsWith("sync-remote-oracle.ts")) {
  syncRemoteOracle()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Fatal Sync Error:", err);
      process.exit(1);
    });
}

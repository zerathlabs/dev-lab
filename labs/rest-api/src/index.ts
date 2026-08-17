import { sql } from "kysely";
import { app } from "./app.js";
import { initDatabase } from "./db/index.js";
import { env } from "./env.js";
import { Logger } from "./utils/logger/index.js";
import { getNetworkIpAddresses } from "./utils/network.js";

async function startServer() {
  try {
    Logger.info("[Playground] Initializing Oracle Database connection...");
    const db = await initDatabase();

    // Startup check query
    const testResult = await sql<{ CURRENT_TIME: string }>`
      SELECT TO_CHAR(SYSDATE, 'YYYY-MM-DD HH24:MI:SS') AS CURRENT_TIME FROM DUAL
    `.execute(db);

    Logger.info(
      `[Playground] Connected to Oracle DB! Server SYSDATE: ${testResult.rows[0]?.CURRENT_TIME}`,
    );

    app.listen(env.PORT, env.HOST, () => {
      const networkIps = getNetworkIpAddresses();

      Logger.info(`\n==================================================`);
      Logger.info(`Oracle Playground server running on http://${env.HOST}:${env.PORT}`);
      Logger.info(`Local access:       http://localhost:${env.PORT}/`);
      if (networkIps.length === 0) {
        Logger.info(`Network access:     http://127.0.0.1:${env.PORT}/`);
      }
      else {
        for (const net of networkIps) {
          Logger.info(`Network access (${net.name}): http://${net.address}:${env.PORT}/`);
        }
      }
      Logger.info(`- API Health Check: http://localhost:${env.PORT}/api/health`);
      Logger.info(`- Schema Tables:    http://localhost:${env.PORT}/api/tables`);
      Logger.info(`- Oracle JSON Test: http://localhost:${env.PORT}/api/test-json`);
      Logger.info(`==================================================\n`);
    });
  }
  catch (error) {
    Logger.error("[Playground] Failed to connect to Oracle Database:", error);
    process.exit(1);
  }
}

startServer();

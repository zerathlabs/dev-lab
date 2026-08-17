/* eslint-disable node/no-process-env */
import type { OracleDatabase } from "./types.js";
import { Kysely } from "kysely";
import { OracleDialect } from "kysely-oracledb";
import oracledb from "oracledb";

export type OracleConfig = {
  user?: string;
  password?: string;
  connectString?: string;
  poolMin?: number;
  poolMax?: number;
  poolIncrement?: number;
  poolTimeout?: number;
  poolPingInterval?: number;
  connectTimeout?: number;
};

let oraclePoolPromise: Promise<oracledb.Pool> | null = null;
let oracleDbPromise: Promise<Kysely<OracleDatabase>> | null = null;

export async function getOraclePool(config: OracleConfig = {}): Promise<oracledb.Pool> {
  if (!oraclePoolPromise) {
    const user = config.user || process.env.DB_USERNAME || "accts";
    const password = config.password || process.env.DB_PASSWORD || "accts";
    const connectString
      = config.connectString
        || process.env.DB_CONNECT_STRING
        || "localhost:1521/FREEPDB1";

    oraclePoolPromise = oracledb.createPool({
      user,
      password,
      connectString,
      poolMin: config.poolMin ?? 1,
      poolMax: config.poolMax ?? 10,
      poolIncrement: config.poolIncrement ?? 1,
      poolTimeout: config.poolTimeout ?? 60,
      poolPingInterval: config.poolPingInterval ?? 1,
      connectTimeout: config.connectTimeout ?? 15,
    });
  }
  return oraclePoolPromise;
}

export async function initOracleDb(config: OracleConfig = {}): Promise<Kysely<OracleDatabase>> {
  if (!oracleDbPromise) {
    oracleDbPromise = (async () => {
      const pool = await getOraclePool(config);
      return new Kysely<OracleDatabase>({
        dialect: new OracleDialect({ pool }),
      });
    })();
  }
  return oracleDbPromise;
}

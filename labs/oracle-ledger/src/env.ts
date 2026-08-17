/* eslint-disable node/no-process-env */
import "dotenv/config";

function parseDatabaseUrl(url?: string) {
  if (!url)
    return null;
  try {
    const formattedUrl = url.startsWith("oracle://") ? url : `oracle://${url}`;
    const parsed = new URL(formattedUrl);
    const pathname = parsed.pathname.startsWith("/") ? parsed.pathname.slice(1) : parsed.pathname;
    return {
      username: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      connectString: `${parsed.hostname}${parsed.port ? `:${parsed.port}` : ""}/${pathname}`,
    };
  }
  catch {
    return null;
  }
}

const parsedDbUrl = parseDatabaseUrl(process.env.DATABASE_URL);

export const env = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 3005,
  HOST: process.env.HOST || "0.0.0.0",
  NODE_ENV: process.env.NODE_ENV || "development",

  DB_USERNAME: parsedDbUrl?.username || process.env.DB_USERNAME || "accts",
  DB_PASSWORD: parsedDbUrl?.password || process.env.DB_PASSWORD || "accts",
  DB_HOST: process.env.DB_HOST || "localhost",
  DB_PORT: process.env.DB_PORT || "1521",
  DB_SERVICE: process.env.DB_SERVICE || "orcl",
  DB_TYPE: process.env.DB_TYPE || "oracle",
  DB_CONNECT_STRING:
    parsedDbUrl?.connectString
    || process.env.DB_CONNECT_STRING
    || `${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || "1521"}/${process.env.DB_SERVICE || "orcl"}`,

  CACHE_DRIVER: process.env.CACHE_DRIVER || (process.env.NODE_ENV === "test" ? "memory" : "sqlite"),
  CACHE_TTL_MS: process.env.CACHE_TTL_MS ? Number.parseInt(process.env.CACHE_TTL_MS, 10) : 60_000,

  REMOTE_DB_CONNECT_STRING: process.env.REMOTE_DB_CONNECT_STRING || "otantiktest.dyndns.biz:1521/orcl",
  REMOTE_DB_USERNAME: process.env.REMOTE_DB_USERNAME || "accts",
  REMOTE_DB_PASSWORD: process.env.REMOTE_DB_PASSWORD || "accts",
};

import "dotenv/config";

export const env = {
  HOST: process.env.HOST || "0.0.0.0",
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 3005,
  NODE_ENV: process.env.NODE_ENV || "development",
  DB_TYPE: process.env.DB_TYPE || "oracle",
  DB_HOST: process.env.DB_HOST || "localhost",
  DB_PORT: process.env.DB_PORT || "1521",
  DB_USERNAME: process.env.DB_USERNAME || "accts",
  DB_PASSWORD: process.env.DB_PASSWORD || "accts",
  DB_SERVICE: process.env.DB_SERVICE || "orcl",
  DB_SID: process.env.DB_SID || "orcl",
  DB_CONNECT_STRING:
    process.env.DB_CONNECT_STRING
    || `${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || "1521"}/${process.env.DB_SERVICE || "orcl"}`,
};

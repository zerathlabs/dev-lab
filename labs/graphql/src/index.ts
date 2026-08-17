/* eslint-disable no-console */
import { pgDb } from "@dev-lab/db";
import { serve } from "@hono/node-server";
import { createYoga } from "graphql-yoga";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { env } from "./env.js";
import { createGraphQLContext } from "./graphql/context.js";
import { schema } from "./graphql/schema.js";
import { getRedisClient } from "./utils/redis.js";

export const app = new Hono();

// Middlewares
app.use("*", logger());
app.use("*", cors());

// Create GraphQL Yoga Server
export const yoga = createYoga({
  schema,
  context: createGraphQLContext,
  graphqlEndpoint: "/graphql",
  graphiql: env.NODE_ENV !== "production",
});

// Mount Yoga on Hono
app.all("/graphql", async (c) => {
  return yoga.fetch(c.req.raw, c);
});

// REST Health & Diagnostics
app.get("/", (c) => {
  return c.json({
    status: "OK",
    service: "@dev-lab/graphql",
    graphql: `http://localhost:${env.PORT}/graphql`,
    engine: "GraphQL Yoga + Hono + @dev-lab/db + PostgreSQL + Redis",
  });
});

app.get("/health", async (c) => {
  let dbStatus = "unknown";
  let redisStatus = "unknown";

  try {
    await pgDb.selectFrom("users").select("id").limit(1).execute();
    dbStatus = "connected";
  }
  catch (e: any) {
    dbStatus = `error: ${e.message}`;
  }

  try {
    const redis = getRedisClient();
    const ping = await redis.ping();
    redisStatus = ping === "PONG" ? "connected" : "degraded";
  }
  catch (e: any) {
    redisStatus = `error: ${e.message}`;
  }

  return c.json({
    status: "healthy",
    database: dbStatus,
    redis: redisStatus,
    timestamp: new Date().toISOString(),
  });
});

// Start Server if executed directly
if (process.argv[1]?.endsWith("index.ts") || process.argv[1]?.endsWith("index.js")) {
  serve(
    {
      fetch: app.fetch,
      port: env.PORT,
      hostname: env.HOST,
    },
    (info) => {
      console.log("==================================================");
      console.log(`🚀 GraphQL Yoga Server running on http://${env.HOST === "0.0.0.0" ? "localhost" : env.HOST}:${info.port}`);
      console.log(`🎮 GraphiQL Explorer: http://localhost:${info.port}/graphql`);
      console.log(`🏥 Health Check:      http://localhost:${info.port}/health`);
      console.log("==================================================");
    },
  );
}

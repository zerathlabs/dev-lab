/* eslint-disable no-console */
import { Redis } from "ioredis";
import { env } from "../env.js";

let redisClient: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        const delay = Math.min(times * 200, 2000);
        return delay;
      },
      lazyConnect: true,
    });

    redisClient.on("error", (err) => {
      console.warn("[Redis] Connection warning (fallback to direct DB):", err.message);
    });

    redisClient.on("connect", () => {
      console.log("[Redis] Connected to Redis Cache Server successfully.");
    });
  }

  return redisClient;
}

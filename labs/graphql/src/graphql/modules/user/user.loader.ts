import type { User } from "@dev-lab/db";
import { pgDb } from "@dev-lab/db";
import DataLoader from "dataloader";
import { getRedisClient } from "../../../utils/redis.js";

/**
 * Batched User DataLoader with Redis L2 Caching.
 * Eliminates GraphQL N+1 query problem and caches user profiles.
 */
export function createUserLoader() {
  const redis = getRedisClient();

  return new DataLoader<number, User | null>(async (userIds) => {
    const keys = userIds.map(id => `user:${id}`);
    const cachedUsers: (User | null)[] = [];
    const missingIds: number[] = [];

    // 1. Try fetching from Redis L2 cache
    try {
      if (redis.status === "ready") {
        const cachedRaw = await redis.mget(...keys);
        for (let i = 0; i < userIds.length; i++) {
          const raw = cachedRaw[i];
          if (raw) {
            cachedUsers[i] = JSON.parse(raw);
          }
          else {
            cachedUsers[i] = null;
            missingIds.push(userIds[i]!);
          }
        }
      }
      else {
        missingIds.push(...userIds);
      }
    }
    catch {
      missingIds.push(...userIds);
    }

    // 2. Fetch missing users from PostgreSQL in a single batched query
    let fetchedUsers: User[] = [];
    if (missingIds.length > 0) {
      fetchedUsers = await pgDb
        .selectFrom("users")
        .selectAll()
        .where("id", "in", missingIds)
        .execute();

      // Write newly fetched users to Redis with 1-hour TTL
      try {
        if (redis.status === "ready" && fetchedUsers.length > 0) {
          const pipeline = redis.pipeline();
          for (const u of fetchedUsers) {
            pipeline.set(`user:${u.id}`, JSON.stringify(u), "EX", 3600);
          }
          await pipeline.exec();
        }
      }
      catch {}
    }

    // Map fetched and cached users back in the exact order of requested userIds
    const userMap = new Map<number, User>();
    for (const u of fetchedUsers) {
      userMap.set(u.id, u);
    }

    return userIds.map((id, index) => {
      if (cachedUsers[index]) {
        return cachedUsers[index];
      }
      return userMap.get(id) || null;
    });
  });
}

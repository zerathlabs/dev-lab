/* eslint-disable no-console */
import { pgDb } from "./client.js";

export async function seedPgDatabase() {
  console.log("[Seed] Seeding PostgreSQL database with demo data...");

  // 1. Clean existing records
  await pgDb.deleteFrom("posts").execute();
  await pgDb.deleteFrom("categories").execute();
  await pgDb.deleteFrom("users").execute();

  // 2. Insert Users
  const users = await pgDb
    .insertInto("users")
    .values([
      {
        name: "Admin User",
        email: "admin@devlab.io",
        password_hash: "hash_admin123",
        role: "ADMIN",
      },
      {
        name: "Luffy Monkey",
        email: "luffy@devlab.io",
        password_hash: "hash_luffy123",
        role: "USER",
      },
      {
        name: "Zoro Roronoa",
        email: "zoro@devlab.io",
        password_hash: "hash_zoro123",
        role: "USER",
      },
    ])
    .returningAll()
    .execute();

  console.log(`[Seed] Created ${users.length} users.`);

  // 3. Insert Categories
  const categories = await pgDb
    .insertInto("categories")
    .values([
      { name: "Engineering", slug: "engineering" },
      { name: "GraphQL & Caching", slug: "graphql-caching" },
      { name: "Database Internals", slug: "database-internals" },
    ])
    .returningAll()
    .execute();

  console.log(`[Seed] Created ${categories.length} categories.`);

  // 4. Insert Posts
  const posts = await pgDb
    .insertInto("posts")
    .values([
      {
        title: "Solving the N+1 Problem with DataLoader & Redis",
        content: "How to batch and cache relational database queries in GraphQL Yoga...",
        published: true,
        author_id: users[0]!.id,
        category_id: categories[1]!.id,
      },
      {
        title: "PostgreSQL 17 Performance Features",
        content: "Deep dive into query planner improvements and memory management...",
        published: true,
        author_id: users[1]!.id,
        category_id: categories[2]!.id,
      },
      {
        title: "Building Microservices with Hono & Fastify",
        content: "Comparing standard Fetch API handlers with Node.js fast routers...",
        published: true,
        author_id: users[2]!.id,
        category_id: categories[0]!.id,
      },
    ])
    .returningAll()
    .execute();

  console.log(`[Seed] Created ${posts.length} posts.`);
  console.log("🎉 PostgreSQL database seeding completed successfully!");
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seedPgDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("[Seed] Failed to seed PostgreSQL database:", err);
      process.exit(1);
    });
}

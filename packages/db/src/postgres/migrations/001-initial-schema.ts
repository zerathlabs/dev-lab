import type { Kysely } from "kysely";
import { sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
  // 1. Create Users Table
  await db.schema
    .createTable("users")
    .ifNotExists()
    .addColumn("id", "serial", col => col.primaryKey())
    .addColumn("name", "varchar(255)", col => col.notNull())
    .addColumn("email", "varchar(255)", col => col.notNull().unique())
    .addColumn("password_hash", "varchar(255)", col => col.notNull())
    .addColumn("role", "varchar(50)", col => col.defaultTo("USER").notNull())
    .addColumn("created_at", "timestamp", col => col.defaultTo(sql`now()`).notNull())
    .execute();

  // 2. Create Categories Table
  await db.schema
    .createTable("categories")
    .ifNotExists()
    .addColumn("id", "serial", col => col.primaryKey())
    .addColumn("name", "varchar(255)", col => col.notNull())
    .addColumn("slug", "varchar(255)", col => col.notNull().unique())
    .execute();

  // 3. Create Posts Table
  await db.schema
    .createTable("posts")
    .ifNotExists()
    .addColumn("id", "serial", col => col.primaryKey())
    .addColumn("title", "varchar(255)", col => col.notNull())
    .addColumn("content", "text", col => col.notNull())
    .addColumn("published", "boolean", col => col.defaultTo(false).notNull())
    .addColumn("author_id", "integer", col => col.references("users.id").onDelete("cascade").notNull())
    .addColumn("category_id", "integer", col => col.references("categories.id").onDelete("set null"))
    .addColumn("created_at", "timestamp", col => col.defaultTo(sql`now()`).notNull())
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable("posts").ifExists().execute();
  await db.schema.dropTable("categories").ifExists().execute();
  await db.schema.dropTable("users").ifExists().execute();
}

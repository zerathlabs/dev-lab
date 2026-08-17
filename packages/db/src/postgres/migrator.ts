/* eslint-disable no-console */
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FileMigrationProvider, Migrator } from "kysely";
import { pgDb } from "./client.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runPgMigrations(direction: "latest" | "down" = "latest") {
  const migrator = new Migrator({
    db: pgDb,
    provider: new FileMigrationProvider({
      fs,
      path,
      migrationFolder: path.join(__dirname, "migrations"),
    }),
  });

  const { error, results } = direction === "down"
    ? await migrator.migrateDown()
    : await migrator.migrateToLatest();

  results?.forEach((it) => {
    if (it.status === "Success") {
      console.log(`[PG Migration] ${it.migrationName} was executed successfully`);
    }
    else if (it.status === "Error") {
      console.error(`[PG Migration] Failed to execute ${it.migrationName}`);
    }
  });

  if (error) {
    console.error("[PG Migration] Error running migrations:", error);
    throw error;
  }

  return results;
}

if (process.argv[1] === __filename) {
  const direction = process.argv[2] === "down" ? "down" : "latest";
  runPgMigrations(direction)
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

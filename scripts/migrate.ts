import { readdir, readFile } from "node:fs/promises";
import { pool, transaction } from "../backend/src/db.ts";
try {
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(503132)");
    await db.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, applied_at timestamptz DEFAULT now())",
    );
    const directory = new URL("../database/migrations/", import.meta.url);
    for (const name of (await readdir(directory))
      .filter((name) => name.endsWith(".sql"))
      .sort()) {
      if (
        (
          await db.query("SELECT 1 FROM schema_migrations WHERE name=$1", [
            name,
          ])
        ).rowCount
      )
        continue;
      await db.query(await readFile(new URL(name, directory), "utf8"));
      await db.query("INSERT INTO schema_migrations(name) VALUES($1)", [name]);
      console.log("Applied", name);
    }
  });
  if (process.argv.includes("--seed")) await import("./seed.ts");
} finally {
  await pool.end();
}

import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
async function main() {
  const { getMigrations } = await import("better-auth/db/migration");
  const { getPool, models } = await import("../lib/db");
  if (!process.env.DATABASE_URL) {
    console.log(
      "Database not configured; schema setup skipped. Account features stay unavailable.",
    );
  } else {
    const pool = getPool();
    try {
      const { toBeAdded, toBeCreated, runMigrations } = await getMigrations({
        database: pool,
        ...models,
        rateLimit: { enabled: true, storage: "database" },
      });
      if (toBeAdded.length)
        throw new Error("EXISTING_AUTH_SCHEMA_REQUIRES_REVIEW");
      if (toBeCreated.length) await runMigrations();
      await pool.query(`CREATE TABLE IF NOT EXISTS daywise_task (
      id text PRIMARY KEY,
      "userId" text NOT NULL REFERENCES daywise_user(id) ON DELETE CASCADE,
      title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
      priority text NOT NULL CHECK (priority IN ('low','medium','high')),
      "dueDate" text NOT NULL DEFAULT '',
      completed boolean NOT NULL DEFAULT false,
      "createdAt" timestamptz NOT NULL DEFAULT now(),
      "updatedAt" timestamptz NOT NULL DEFAULT now()
    ); CREATE INDEX IF NOT EXISTS daywise_task_user_idx ON daywise_task("userId");`);
      console.log("Daywise database schema is ready.");
    } catch {
      console.error(
        "Daywise schema setup failed. Check database connectivity and migration compatibility. No credential values are logged.",
      );
      process.exitCode = 1;
    } finally {
      await pool.end();
    }
  }
}
main().catch(() => {
  console.error("Database setup unavailable.");
  process.exitCode = 1;
});

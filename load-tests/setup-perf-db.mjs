/**
 * Prepare a disposable local PostgreSQL database for load testing.
 *
 * Safety: this drops and recreates the public schema. It refuses to run unless
 * DATABASE_URL points at localhost/127.0.0.1, so it can never touch Supabase or
 * a production database.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is required (local disposable database only).");
}

const host = new URL(DATABASE_URL).hostname;
if (host !== "127.0.0.1" && host !== "localhost") {
  throw new Error(`Refusing to initialise a non-local database: ${host}`);
}

const OUT_DIR = path.resolve(process.env.PERF_OUT_DIR ?? "load-tests/.perf");
const users = JSON.parse(await readFile(path.join(OUT_DIR, "users.json"), "utf8"));

const migrations = [
  "apps/api/drizzle/0000_past_unus.sql",
  "apps/api/drizzle/0001_nervous_wallop.sql",
];

const sql = postgres(DATABASE_URL, { prepare: false, max: 2, onnotice: () => {} });

try {
  await sql.unsafe(`DROP SCHEMA IF EXISTS public CASCADE;
    CREATE SCHEMA public;
    DROP SCHEMA IF EXISTS auth CASCADE;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULL::uuid $$;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        CREATE ROLE authenticated NOLOGIN;
      END IF;
    END $$;`);

  for (const file of migrations) {
    const source = await readFile(path.resolve(file), "utf8");
    for (const statement of source.split("--> statement-breakpoint")) {
      const trimmed = statement.trim();
      if (trimmed) await sql.unsafe(trimmed);
    }
  }

  for (const user of users) {
    await sql`INSERT INTO auth.users (id) VALUES (${user.id}) ON CONFLICT DO NOTHING`;
  }

  const [{ count }] = await sql`SELECT count(*)::int AS count FROM auth.users`;
  console.log(`[perf-db] schema ready, ${count} auth users seeded`);
} finally {
  await sql.end({ timeout: 5 });
}

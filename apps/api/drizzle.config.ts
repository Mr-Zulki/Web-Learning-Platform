import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = __dirname;
const workspaceRoot = path.resolve(packageRoot, "..", "..");

// Load candidate env files matching runtime precedence
const envCandidateFiles = [
  path.resolve(packageRoot, ".env.local"),
  path.resolve(packageRoot, ".env"),
  path.resolve(workspaceRoot, ".env.local"),
  path.resolve(workspaceRoot, ".env"),
  path.resolve(process.cwd(), ".env.local"),
  path.resolve(process.cwd(), ".env")
];

for (const envPath of envCandidateFiles) {
  dotenv.config({ path: envPath });
}

/**
 * ARCHITECTURAL RULE:
 * Migrations and schema pushes MUST use the DIRECT connection (DIRECT_DATABASE_URL),
 * NOT the transaction pooler (DATABASE_URL).
 *
 * Transaction poolers (e.g. PgBouncer on port 6543) break DDL operations,
 * session-level migrations, advisory locks, and temporary tables. Direct database connections
 * (e.g. Supabase port 5432) provide full session support required for migrations.
 */
const directUrl =
  process.env.DIRECT_DATABASE_URL ||
  process.env.DIRECT_URL ||
  process.env.SUPABASE_DIRECT_DATABASE_URL;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  schemaFilter: ["public"],
  dbCredentials: {
    // If DIRECT_DATABASE_URL is absent, fallback to empty string so offline
    // config loading and TypeScript typechecking succeed without error.
    url: directUrl || ""
  }
});

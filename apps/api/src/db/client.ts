import postgres, { type Sql } from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { env } from "../config/env.js";
import * as schema from "./schema/index.js";

export type AppSchema = typeof schema;
export type AppDatabase = PostgresJsDatabase<AppSchema>;

export interface DatabaseConfig {
  /**
   * Supabase transaction-pooler connection URL.
   * If omitted, falls back to env.DATABASE_URL.
   */
  readonly databaseUrl?: string;
  /**
   * Maximum number of connections in the pool. Defaults to env.DB_MAX_CONNECTIONS (10).
   */
  readonly max?: number;
  /**
   * Idle timeout in seconds before closing idle connections. Defaults to env.DB_IDLE_TIMEOUT_SECONDS (20).
   */
  readonly idleTimeoutSeconds?: number;
  /**
   * Timeout in seconds to establish a connection. Defaults to env.DB_CONNECT_TIMEOUT_SECONDS (10).
   */
  readonly connectTimeoutSeconds?: number;
}

export interface InitializedDb {
  readonly db: AppDatabase;
  readonly client: Sql;
}

// Module-level singletons, explicitly null on module import to guarantee zero side-effects
let sqlClient: Sql | null = null;
let dbInstance: AppDatabase | null = null;

/**
 * Check whether the database client has been initialized.
 */
export function isDbInitialized(): boolean {
  return sqlClient !== null && dbInstance !== null;
}

/**
 * Initialize the database connection pool and Drizzle ORM instance.
 *
 * Requirements enforced:
 * 1. Transaction-mode pooler compatible: `prepare: false` disables server-side
 *    prepared statements which are incompatible with PgBouncer transaction pooling.
 * 2. Controlled pool sizing and timeout limits.
 * 3. Never logs connection strings or credentials.
 * 4. Fails safely and immediately if database URL is missing without falling back
 *    to an unrelated database.
 */
export function initDb(config?: DatabaseConfig): InitializedDb {
  if (sqlClient && dbInstance) {
    return { db: dbInstance, client: sqlClient };
  }

  const databaseUrl = config?.databaseUrl ?? env.DATABASE_URL;

  if (!databaseUrl || databaseUrl.trim() === "") {
    throw new Error(
      "Database initialization failed: DATABASE_URL is not configured. Please supply a valid Supabase transaction-pooler connection URL in your environment."
    );
  }

  const max = config?.max ?? env.DB_MAX_CONNECTIONS;
  const idleTimeout = config?.idleTimeoutSeconds ?? env.DB_IDLE_TIMEOUT_SECONDS;
  const connectTimeout = config?.connectTimeoutSeconds ?? env.DB_CONNECT_TIMEOUT_SECONDS;

  // Initialize postgres.js client with strict settings for Supabase transaction pooler
  const client = postgres(databaseUrl, {
    prepare: false, // CRITICAL: Supabase transaction pooler does not support prepared statements
    max,
    idle_timeout: idleTimeout,
    connect_timeout: connectTimeout,
    onnotice: () => {} // Suppress noisy database notices in production logs
  });

  const db = drizzle(client, { schema });

  sqlClient = client;
  dbInstance = db;

  return { db, client };
}

/**
 * Retrieve the active Drizzle ORM database instance.
 * Throws if initDb() has not been called.
 */
export function getDb(): AppDatabase {
  if (!dbInstance) {
    throw new Error(
      "Database has not been initialized. Call initDb() before accessing the database."
    );
  }
  return dbInstance;
}

/**
 * Retrieve the underlying postgres.js SQL client.
 * Returns null if uninitialized.
 */
export function getSqlClient(): Sql | null {
  return sqlClient;
}

/**
 * Gracefully close the database connection pool.
 * Idempotent: safe to invoke multiple times or when uninitialized.
 */
export async function closeDb(): Promise<void> {
  if (!sqlClient) {
    return;
  }

  const clientToClose = sqlClient;
  sqlClient = null;
  dbInstance = null;

  try {
    await clientToClose.end({ timeout: 5 });
  } catch {
    // Suppress errors during shutdown so lifecycle completions continue cleanly
  }
}

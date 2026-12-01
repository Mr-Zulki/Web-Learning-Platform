import type { Sql } from "postgres";
import { getSqlClient, initDb } from "./client.js";

/**
 * Coarse, client-safe failure reasons for a health probe.
 *
 * The raw driver error is never returned or logged: only this category is used,
 * so connection strings, hostnames, and credentials cannot leak through the
 * health endpoint.
 */
export type DatabaseErrorCategory =
  | "not_configured"
  | "connection_refused"
  | "dns_failure"
  | "authentication_failed"
  | "timeout"
  | "ssl_error"
  | "unexpected_result"
  | "query_failed";

export interface DatabaseHealthResult {
  readonly ok: boolean;
  readonly errorCategory?: DatabaseErrorCategory;
  readonly durationMs: number;
}

/** Injectable contract so routes/tests can run without a live database. */
export interface DatabaseHealthChecker {
  check(): Promise<DatabaseHealthResult>;
}

export interface DatabaseHealthOptions {
  /** Returns the SQL client to probe. Defaults to the shared pool, created on demand. */
  getClient?: () => Sql | null;
  /** Hard upper bound on the probe. Defaults to 5000ms. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 5_000;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Map a driver error message to a coarse category (case-insensitive). */
export function categorizeDatabaseError(message: string): DatabaseErrorCategory {
  const text = message.toLowerCase();

  if (text.includes("not configured") || text.includes("database_url is not")) {
    return "not_configured";
  }
  if (text.includes("econnrefused") || text.includes("connection refused")) {
    return "connection_refused";
  }
  if (
    text.includes("enotfound") ||
    text.includes("getaddrinfo") ||
    text.includes("eai_again") ||
    text.includes("dns")
  ) {
    return "dns_failure";
  }
  if (
    text.includes("password authentication failed") ||
    text.includes("sasl") ||
    text.includes("authentication")
  ) {
    return "authentication_failed";
  }
  if (text.includes("timeout") || text.includes("timed out") || text.includes("etimedout")) {
    return "timeout";
  }
  if (
    text.includes("ssl") ||
    text.includes("tls") ||
    text.includes("handshake") ||
    text.includes("certificate")
  ) {
    return "ssl_error";
  }
  return "query_failed";
}

/** Reject after `ms` so a stuck probe cannot hold the health request open. */
async function withTimeout<T>(
  operation: PromiseLike<T>,
  ms: number,
  onTimeout: () => Error
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race<T>([
      Promise.resolve(operation),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(onTimeout()), ms);
      })
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Create a database health checker backed by the existing Drizzle/postgres.js
 * client and `DATABASE_URL` (Supabase transaction pooler).
 *
 * The probe runs `SELECT 1`, never writes data, and never closes the shared pool:
 * pool lifetime stays with application shutdown (`onClose` in `app.ts`).
 */
export function createDatabaseHealthChecker(
  options: DatabaseHealthOptions = {}
): DatabaseHealthChecker {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const resolveClient = options.getClient ?? (() => getSqlClient() ?? initDb().client);

  return {
    async check(): Promise<DatabaseHealthResult> {
      const startedAt = Date.now();
      const duration = () => Date.now() - startedAt;

      let client: Sql | null;
      try {
        // First probe initializes the pool; later probes reuse it.
        client = resolveClient();
      } catch (error) {
        return {
          ok: false,
          errorCategory: categorizeDatabaseError(errorMessage(error)),
          durationMs: duration()
        };
      }

      if (!client) {
        return { ok: false, errorCategory: "not_configured", durationMs: duration() };
      }

      try {
        const rows = await withTimeout(
          client`SELECT 1 AS ok`,
          timeoutMs,
          () => new Error("Database health check timed out.")
        );

        const first = Array.isArray(rows) && rows.length > 0 ? (rows[0] as { ok?: unknown }) : null;
        if (!first || first.ok !== 1) {
          return { ok: false, errorCategory: "unexpected_result", durationMs: duration() };
        }

        return { ok: true, durationMs: duration() };
      } catch (error) {
        return {
          ok: false,
          errorCategory: categorizeDatabaseError(errorMessage(error)),
          durationMs: duration()
        };
      }
    }
  };
}

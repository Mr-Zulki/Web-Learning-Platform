import type { FastifyInstance } from "fastify";
import { buildConfigHealth, type EnvConfig } from "../config/env.js";
import { createDatabaseHealthChecker, type DatabaseHealthChecker } from "../db/health.js";
import { buildErrorResponse } from "../errors/index.js";

/** 503 code used when the API is up but the database probe fails. */
export const DATABASE_UNAVAILABLE_CODE = "database_unavailable";

export interface HealthRouteOptions {
  /** Override the database probe (tests inject a stub checker). */
  database?: DatabaseHealthChecker;
  /** Configuration reported by GET /health/config. */
  config?: EnvConfig;
  /** Clock override for deterministic timestamps in tests. */
  now?: () => Date;
}

/**
 * Public health endpoint.
 *
 * Deliberately registered without the auth pre-handler: health checks must not
 * require an access token. The endpoint reports 200 only after a live `SELECT 1`
 * succeeds against PostgreSQL, so it can never claim health while the database
 * is unreachable.
 */
export function registerHealthRoutes(
  app: FastifyInstance,
  options: HealthRouteOptions = {}
): void {
  const database = options.database ?? createDatabaseHealthChecker();
  const now = options.now ?? (() => new Date());

  app.get("/health", async (request, reply) => {
    const result = await database.check();
    const timestamp = now().toISOString();

    if (result.ok) {
      return reply
        .header("Cache-Control", "no-store")
        .status(200)
        .send({ status: "ok", database: "up", timestamp });
    }

    // Only the coarse category is logged; driver messages, hostnames, and
    // connection strings stay out of both the log and the response.
    request.log.warn(
      { databaseErrorCategory: result.errorCategory, durationMs: result.durationMs },
      "Health check failed: database unavailable"
    );

    const payload = buildErrorResponse({
      statusCode: 503,
      code: DATABASE_UNAVAILABLE_CODE,
      message: "Database is unavailable.",
      details: { status: "error", database: "down", timestamp }
    });

    return reply.header("Cache-Control", "no-store").status(503).send(payload);
  });

  // Production configuration health check. Public and value-free: it reports
  // only whether required settings are present, never URLs or credentials.
  app.get("/health/config", async (request, reply) => {
    if (!options.config) {
      const payload = buildErrorResponse({
        statusCode: 503,
        code: "config_unavailable",
        message: "Configuration health is unavailable."
      });
      return reply.header("Cache-Control", "no-store").status(503).send(payload);
    }

    const report = buildConfigHealth(options.config);
    const timestamp = now().toISOString();
    const statusCode = report.status === "ok" ? 200 : 503;

    if (report.status !== "ok") {
      request.log.warn(
        { environment: report.environment, checks: report.checks },
        "Configuration health check failed"
      );
    }

    return reply
      .header("Cache-Control", "no-store")
      .status(statusCode)
      .send({ ...report, timestamp });
  });
}

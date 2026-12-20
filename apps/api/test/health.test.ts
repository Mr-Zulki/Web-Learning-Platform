import { describe, it } from "node:test";
import assert from "node:assert/strict";
import postgres, { type Sql } from "postgres";
import { buildApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { closeDb, initDb, isDbInitialized } from "../src/db/index.js";
import { createDatabaseHealthChecker, type DatabaseHealthChecker } from "../src/db/health.js";

const FIXED_TIME = new Date("2026-12-01T12:34:56.000Z");

function makeApp(database: DatabaseHealthChecker) {
  return buildApp({
    logger: false,
    config: loadEnv({ NODE_ENV: "test" }),
    health: { database, now: () => FIXED_TIME }
  });
}

describe("GET /health - database connectivity", () => {
  it("returns 200 with status, database state, and an ISO timestamp when PostgreSQL responds", async () => {
    const app = makeApp({ check: async () => ({ ok: true, durationMs: 3 }) });
    try {
      const response = await app.inject({ method: "GET", url: "/health" });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), {
        status: "ok",
        database: "up",
        timestamp: "2026-12-01T12:34:56.000Z"
      });
      assert.equal(response.headers["cache-control"], "no-store");
      assert.equal(response.headers["www-authenticate"], undefined);
    } finally {
      await app.close();
    }
  });

  it("requires no access token", async () => {
    const app = makeApp({ check: async () => ({ ok: true, durationMs: 1 }) });
    try {
      const response = await app.inject({
        method: "GET",
        url: "/health"
      });

      // No Authorization header was supplied and the probe still ran.
      assert.equal(response.statusCode, 200);
    } finally {
      await app.close();
    }
  });

  it("returns a standardized 503 when the database probe fails", async () => {
    const app = makeApp({
      check: async () => ({ ok: false, errorCategory: "connection_refused", durationMs: 4 })
    });
    try {
      const response = await app.inject({ method: "GET", url: "/health" });

      assert.equal(response.statusCode, 503);
      const body = response.json();
      assert.deepEqual(Object.keys(body).sort(), [
        "code",
        "details",
        "error",
        "message",
        "statusCode"
      ]);
      assert.equal(body.statusCode, 503);
      assert.equal(body.error, "Service Unavailable");
      assert.equal(body.code, "database_unavailable");
      assert.equal(body.message, "Database is unavailable.");
      assert.deepEqual(body.details, {
        status: "error",
        database: "down",
        timestamp: "2026-12-01T12:34:56.000Z"
      });
      assert.equal(response.headers["cache-control"], "no-store");
      assert.ok(!response.payload.includes("connection_refused"));
      assert.ok(!response.payload.includes("stack"));
      assert.ok(!response.payload.includes("postgres"));
    } finally {
      await app.close();
    }
  });

  it("probes with SELECT 1 and reports success only for a valid result", async () => {
    const calls: unknown[][] = [];
    const stub = ((strings: TemplateStringsArray, ...values: unknown[]) => {
      calls.push([...strings, ...values]);
      return Promise.resolve([{ ok: 1 }]);
    }) as unknown as Sql;

    const checker = createDatabaseHealthChecker({ getClient: () => stub });
    const result = await checker.check();

    assert.equal(result.ok, true);
    assert.equal(result.errorCategory, undefined);
    assert.equal(typeof result.durationMs, "number");
    assert.equal(calls.length, 1);
    assert.match(String(calls[0][0]), /SELECT 1 AS ok/i);
  });

  it("treats an unexpected query result as a failed probe", async () => {
    const stub = (() => Promise.resolve([{ ok: 2 }])) as unknown as Sql;
    const result = await createDatabaseHealthChecker({ getClient: () => stub }).check();

    assert.equal(result.ok, false);
    assert.equal(result.errorCategory, "unexpected_result");
  });

  it("categorizes a driver error without exposing its message", async () => {
    const stub = (() =>
      Promise.reject(
        new Error("connect ECONNREFUSED 127.0.0.1:6543 (password=supersecret)")
      )) as unknown as Sql;

    const result = await createDatabaseHealthChecker({ getClient: () => stub }).check();

    assert.equal(result.ok, false);
    assert.equal(result.errorCategory, "connection_refused");
    assert.ok(!JSON.stringify(result).includes("supersecret"));
    assert.ok(!JSON.stringify(result).includes("127.0.0.1"));
  });

  it("reports not_configured instead of healthy when no client is available", async () => {
    const checker = createDatabaseHealthChecker({ getClient: () => null });
    const result = await checker.check();

    assert.equal(result.ok, false);
    assert.equal(result.errorCategory, "not_configured");
  });

  it("reports timeout when the probe exceeds its budget", async () => {
    const stub = (() => new Promise(() => {})) as unknown as Sql;
    const result = await createDatabaseHealthChecker({ getClient: () => stub, timeoutMs: 25 }).check();

    assert.equal(result.ok, false);
    assert.equal(result.errorCategory, "timeout");
    assert.ok(result.durationMs >= 20);
  });

  it("does not falsely report healthy against an unreachable PostgreSQL server", async () => {
    const client = postgres("postgresql://healthcheck:wrong@127.0.0.1:59991/postgres", {
      prepare: false,
      max: 1,
      connect_timeout: 2,
      onnotice: () => {}
    });

    const checker = createDatabaseHealthChecker({
      getClient: () => client,
      timeoutMs: 4_000
    });
    const app = makeApp(checker);

    try {
      const response = await app.inject({ method: "GET", url: "/health" });

      assert.equal(response.statusCode, 503);
      const body = response.json();
      assert.equal(body.code, "database_unavailable");
      assert.ok(!response.payload.includes("127.0.0.1"));
      assert.ok(!response.payload.includes("59991"));
      assert.ok(!response.payload.includes("healthcheck"));
      assert.ok(!response.payload.includes("wrong"));
      assert.ok(!response.payload.includes("ECONNREFUSED"));
    } finally {
      await app.close();
      await client.end({ timeout: 5 });
    }
  });

  it("reports a complete production configuration without exposing secrets", async () => {
    const config = loadEnv({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://healthuser:supersecret@db.internal:5432/postgres",
      SUPABASE_URL: "https://demo.supabase.co"
    });
    const app = buildApp({
      logger: false,
      config,
      health: {
        database: { check: async () => ({ ok: true, durationMs: 1 }) },
        config,
        now: () => FIXED_TIME
      }
    });
    try {
      const response = await app.inject({ method: "GET", url: "/health/config" });

      assert.equal(response.statusCode, 200);
      assert.equal(response.headers["cache-control"], "no-store");
      assert.equal(response.headers["www-authenticate"], undefined);
      assert.deepEqual(response.json(), {
        status: "ok",
        environment: "test",
        checks: {
          databaseUrl: "configured",
          supabaseUrl: "configured",
          jwtVerification: "configured",
          aiTutor: "missing"
        },
        timestamp: "2026-12-01T12:34:56.000Z"
      });
      assert.ok(!response.payload.includes("supersecret"));
      assert.ok(!response.payload.includes("healthuser"));
      assert.ok(!response.payload.includes("db.internal"));
      assert.ok(!response.payload.includes("supabase.co"));
    } finally {
      await app.close();
    }
  });

  it("returns 503 with value-free missing checks when configuration is incomplete", async () => {
    const config = loadEnv({ NODE_ENV: "test" });
    const app = buildApp({
      logger: false,
      config,
      health: {
        database: { check: async () => ({ ok: true, durationMs: 1 }) },
        config,
        now: () => FIXED_TIME
      }
    });
    try {
      const response = await app.inject({ method: "GET", url: "/health/config" });

      assert.equal(response.statusCode, 503);
      const body = response.json();
      assert.equal(body.status, "degraded");
      assert.equal(body.environment, "test");
      assert.deepEqual(body.checks, {
        databaseUrl: "missing",
        supabaseUrl: "missing",
        jwtVerification: "missing",
        aiTutor: "missing"
      });
      assert.equal(response.headers["cache-control"], "no-store");
    } finally {
      await app.close();
    }
  });

  it("accepts explicit JWKS URL and issuer as configured production auth", async () => {
    const config = loadEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/codecraft",
      SUPABASE_JWKS_URL: "https://demo.supabase.co/auth/v1/.well-known/jwks.json",
      SUPABASE_JWT_ISSUER: "https://demo.supabase.co/auth/v1"
    });
    const app = buildApp({
      logger: false,
      config,
      health: {
        database: { check: async () => ({ ok: true, durationMs: 1 }) },
        config,
        now: () => FIXED_TIME
      }
    });
    try {
      const response = await app.inject({ method: "GET", url: "/health/config" });
      assert.equal(response.statusCode, 200);
      const body = response.json();
      assert.equal(body.status, "ok");
      assert.equal(body.checks.jwtVerification, "configured");
      assert.equal(body.checks.supabaseUrl, "missing");
      assert.ok(!response.payload.includes("supabase.co"));
    } finally {
      await app.close();
    }
  });

  it("closes the shared database pool during application shutdown", async () => {
    initDb({
      databaseUrl: "postgresql://shutdown:check@127.0.0.1:59992/postgres",
      connectTimeoutSeconds: 1
    });
    assert.equal(isDbInitialized(), true);

    const app = buildApp({
      logger: false,
      config: loadEnv({ NODE_ENV: "test" }),
      health: { database: { check: async () => ({ ok: true, durationMs: 0 }) } }
    });

    try {
      await app.ready();
    } finally {
      await app.close();
    }

    assert.equal(isDbInitialized(), false);
    await closeDb();
  });
});

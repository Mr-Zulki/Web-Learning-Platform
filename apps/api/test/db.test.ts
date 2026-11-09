import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../src/app.js";
import { createShutdownHandler } from "../src/index.js";
import {
  loadEnv,
  parseDatabaseUrl,
  parsePositiveInt,
  redactDatabaseUrl
} from "../src/config/env.js";
import {
  initDb,
  getDb,
  getSqlClient,
  closeDb,
  isDbInitialized,
  verifyDatabaseConnectivity
} from "../src/db/index.js";

describe("Database Configuration & Validation (config/env.ts)", () => {
  it("defaults connection limits and timeouts to safe values", () => {
    const config = loadEnv({});
    assert.equal(config.DB_MAX_CONNECTIONS, 10);
    assert.equal(config.DB_IDLE_TIMEOUT_SECONDS, 20);
    assert.equal(config.DB_CONNECT_TIMEOUT_SECONDS, 10);
    assert.equal(config.DATABASE_URL, undefined);
    assert.equal(config.DIRECT_DATABASE_URL, undefined);
  });

  it("parses valid custom connection pool limits and timeouts", () => {
    const config = loadEnv({
      DB_MAX_CONNECTIONS: "25",
      DB_IDLE_TIMEOUT_SECONDS: "45",
      DB_CONNECT_TIMEOUT_SECONDS: "15"
    });
    assert.equal(config.DB_MAX_CONNECTIONS, 25);
    assert.equal(config.DB_IDLE_TIMEOUT_SECONDS, 45);
    assert.equal(config.DB_CONNECT_TIMEOUT_SECONDS, 15);
  });

  it("rejects non-positive integer values for connection limits", () => {
    assert.throws(
      () => parsePositiveInt("0", 10, "DB_MAX_CONNECTIONS"),
      /Invalid DB_MAX_CONNECTIONS configuration: "0". Expected a positive integer./
    );
    assert.throws(
      () => parsePositiveInt("-5", 10, "DB_MAX_CONNECTIONS"),
      /Invalid DB_MAX_CONNECTIONS configuration: "-5". Expected a positive integer./
    );
    assert.throws(
      () => parsePositiveInt("abc", 10, "DB_MAX_CONNECTIONS"),
      /Invalid DB_MAX_CONNECTIONS configuration: "abc". Expected a positive integer./
    );
  });

  it("parses valid postgresql database URLs", () => {
    const url1 = "postgresql://postgres:secret@db.supabase.co:5432/postgres";
    assert.equal(parseDatabaseUrl(url1, "DATABASE_URL"), url1);

    const url2 = "postgres://postgres:secret@db.supabase.co:6543/postgres";
    assert.equal(parseDatabaseUrl(url2, "DATABASE_URL"), url2);
  });

  it("rejects invalid database URL protocols without leaking credentials", () => {
    assert.throws(
      () => parseDatabaseUrl("mysql://user:supersecret@localhost:3306/db", "DATABASE_URL"),
      (err: Error) => {
        assert.ok(!err.message.includes("supersecret"));
        assert.match(
          err.message,
          /Invalid DATABASE_URL configuration: Expected a PostgreSQL connection string/
        );
        return true;
      }
    );

    assert.throws(
      () => parseDatabaseUrl("http://invalidscheme.com", "DIRECT_DATABASE_URL"),
      /Invalid DIRECT_DATABASE_URL configuration/
    );
  });

  it("safely redacts sensitive credentials in connection strings", () => {
    const raw = "postgresql://postgres_user:my_secret_pass@db.example.com:6543/postgres";
    const redacted = redactDatabaseUrl(raw);

    assert.ok(!redacted.includes("my_secret_pass"));
    assert.ok(!redacted.includes("postgres_user"));
    assert.ok(redacted.includes("db.example.com:6543"));
    assert.ok(redacted.includes("******:******"));

    assert.equal(redactDatabaseUrl(undefined), "[not configured]");
    assert.equal(redactDatabaseUrl(""), "[not configured]");
    assert.equal(redactDatabaseUrl("not-a-valid-url"), "[redacted-invalid-url]");
  });
});

describe("Drizzle Database Module Lifecycle (db/client.ts)", () => {
  afterEach(async () => {
    await closeDb();
  });

  it("does not establish a connection during module import", () => {
    assert.equal(isDbInitialized(), false);
    assert.equal(getSqlClient(), null);
  });

  it("throws clear descriptive error if getDb() is invoked before initialization", () => {
    assert.throws(
      () => getDb(),
      /Database has not been initialized. Call initDb\(\) before accessing the database./
    );
  });

  it("fails safely and explicitly when initDb() is called without DATABASE_URL configured", () => {
    assert.throws(
      () => initDb({ databaseUrl: "" }),
      /Database initialization failed: DATABASE_URL is not configured/
    );
  });

  it("closeDb() is safe and idempotent when invoked while uninitialized", async () => {
    assert.equal(isDbInitialized(), false);
    await closeDb();
    await closeDb();
    assert.equal(isDbInitialized(), false);
  });

  it("initializes client with controlled parameters and allows clean shutdown", async () => {
    // Test initialization with loopback dummy url without executing queries
    const dummyUrl = "postgresql://mock_user:mock_pass@127.0.0.1:5432/mock_db";
    const { db, client } = initDb({
      databaseUrl: dummyUrl,
      max: 2,
      idleTimeoutSeconds: 5,
      connectTimeoutSeconds: 2
    });

    assert.ok(db);
    assert.ok(client);
    assert.equal(isDbInitialized(), true);
    assert.equal(getDb(), db);
    assert.equal(getSqlClient(), client);

    // Repeated call returns existing instance
    const secondCall = initDb({ databaseUrl: dummyUrl });
    assert.equal(secondCall.db, db);
    assert.equal(secondCall.client, client);

    // Clean shutdown resets initialized state
    await closeDb();
    assert.equal(isDbInitialized(), false);
    assert.equal(getSqlClient(), null);
  });
});

describe("Application Decoupling & Graceful Shutdown Integration", () => {
  afterEach(async () => {
    await closeDb();
  });

  it("buildApp() can be constructed and closed without opening a database connection", async () => {
    assert.equal(isDbInitialized(), false);

    const app = buildApp({ logger: false });
    await app.ready();

    // Verify database remains completely uninitialized
    assert.equal(isDbInitialized(), false);
    assert.equal(getSqlClient(), null);

    await app.close();

    // Database still uninitialized after app close
    assert.equal(isDbInitialized(), false);
  });

  it("gracefully shuts down server and closes database pool if initialized", async () => {
    const testApp = buildApp({ logger: false });
    await testApp.listen({ port: 0, host: "127.0.0.1" });

    // Initialize mock database pool
    initDb({
      databaseUrl: "postgresql://mock_user:mock_pass@127.0.0.1:5432/mock_db",
      max: 1
    });
    assert.equal(isDbInitialized(), true);

    let exitCode: number | null = null;
    const shutdown = createShutdownHandler(testApp, (code) => {
      exitCode = code;
    });

    await shutdown("SIGTERM");

    assert.equal(exitCode, 0);
    assert.equal(isDbInitialized(), false);
    assert.equal(getSqlClient(), null);
  });

  it("gracefully shuts down server when database was never initialized", async () => {
    const testApp = buildApp({ logger: false });
    await testApp.listen({ port: 0, host: "127.0.0.1" });

    assert.equal(isDbInitialized(), false);

    let exitCode: number | null = null;
    const shutdown = createShutdownHandler(testApp, (code) => {
      exitCode = code;
    });

    await shutdown("SIGINT");

    assert.equal(exitCode, 0);
    assert.equal(isDbInitialized(), false);
  });
});

describe("Connectivity Verification Module (db/verify.ts)", () => {
  it("skips connectivity check safely when DATABASE_URL is not configured", async () => {
    const result = await verifyDatabaseConnectivity("");
    assert.equal(result.success, false);
    assert.equal(result.skipped, true);
    assert.equal(result.errorCategory, "CONFIGURATION_MISSING");
    assert.match(result.message, /SKIPPED: DATABASE_URL is not configured/);
  });

  it("handles unreachable connection target safely with redacted error", async () => {
    // Attempt connecting to unreachable port on 127.0.0.1 with short timeout
    const result = await verifyDatabaseConnectivity(
      "postgresql://postgres:secret_password@127.0.0.1:54329/test_db"
    );

    assert.equal(result.success, false);
    assert.equal(result.skipped, false);
    assert.ok(result.errorCategory);
    assert.ok(!result.message.includes("secret_password"));
    assert.equal(isDbInitialized(), false);
  });
});

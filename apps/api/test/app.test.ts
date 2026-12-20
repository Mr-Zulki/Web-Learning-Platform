import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../src/app.js";
import { createShutdownHandler } from "../src/index.js";
import {
  loadEnv,
  parsePort,
  parseNodeEnv,
  parseLogLevel
} from "../src/config/env.js";

describe("Environment Configuration (config/env.ts)", () => {
  it("uses sensible development defaults when variables are absent", () => {
    const config = loadEnv({});
    assert.equal(config.HOST, "127.0.0.1");
    assert.equal(config.PORT, 4000);
    assert.equal(config.NODE_ENV, "development");
    assert.equal(config.LOG_LEVEL, "info");
  });

  it("parses valid custom host, port, nodeEnv, and logLevel", () => {
    const config = loadEnv({
      HOST: "localhost",
      PORT: "5050",
      NODE_ENV: "production",
      LOG_LEVEL: "warn",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/codecraft",
      SUPABASE_URL: "https://demo.supabase.co"
    });
    assert.equal(config.HOST, "localhost");
    assert.equal(config.PORT, 5050);
    assert.equal(config.NODE_ENV, "production");
    assert.equal(config.LOG_LEVEL, "warn");
  });

  it("fails fast in production when required persistence or auth variables are missing", () => {
    assert.throws(
      () => loadEnv({ NODE_ENV: "production" }),
      (error: Error) => {
        assert.match(error.message, /Missing required production configuration/);
        assert.match(error.message, /DATABASE_URL/);
        assert.match(error.message, /SUPABASE_URL/);
        assert.ok(!error.message.includes("postgresql://"));
        return true;
      }
    );

    assert.throws(
      () =>
        loadEnv({
          NODE_ENV: "production",
          DATABASE_URL: "postgresql://user:secret@localhost:5432/codecraft"
        }),
      (error: Error) => {
        assert.match(error.message, /SUPABASE_URL/);
        assert.ok(!error.message.includes("secret"));
        return true;
      }
    );

    assert.throws(
      () =>
        loadEnv({
          NODE_ENV: "production",
          SUPABASE_URL: "https://demo.supabase.co"
        }),
      /Missing required production configuration: DATABASE_URL/
    );
  });

  it("accepts explicit JWKS URL and issuer overrides in production", () => {
    const config = loadEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/codecraft",
      SUPABASE_JWKS_URL: "https://demo.supabase.co/auth/v1/.well-known/jwks.json",
      SUPABASE_JWT_ISSUER: "https://demo.supabase.co/auth/v1"
    });
    assert.equal(config.NODE_ENV, "production");
    assert.equal(config.DATABASE_URL, "postgresql://user:pass@localhost:5432/codecraft");
  });

  it("keeps development permissive when production variables are missing", () => {
    assert.doesNotThrow(() => loadEnv({ NODE_ENV: "development" }));
  });

  it("defaults LOG_LEVEL to silent in test environment when unspecified", () => {
    const level = parseLogLevel(undefined, "test");
    assert.equal(level, "silent");
  });

  it("rejects non-numeric PORT values", () => {
    assert.throws(
      () => parsePort("invalid"),
      /Invalid PORT configuration: "invalid"/
    );
  });

  it("rejects out-of-range PORT values", () => {
    assert.throws(() => parsePort("0"), /Invalid PORT configuration: "0"/);
    assert.throws(() => parsePort("65536"), /Invalid PORT configuration: "65536"/);
    assert.throws(() => parsePort("-1"), /Invalid PORT configuration: "-1"/);
  });

  it("rejects invalid NODE_ENV values", () => {
    assert.throws(
      () => parseNodeEnv("staging"),
      /Invalid NODE_ENV configuration: "staging"/
    );
  });

  it("rejects invalid LOG_LEVEL values", () => {
    assert.throws(
      () => parseLogLevel("verbose", "development"),
      /Invalid LOG_LEVEL configuration: "verbose"/
    );
  });
});

describe("Fastify Application Factory (app.ts)", () => {
  it("builds an application instance that boots cleanly", async () => {
    const app = buildApp({ logger: false });
    await app.ready();
    assert.ok(app);
    await app.close();
  });

  it("handles incoming request and returns 404 since no routes are registered yet", async () => {
    const app = buildApp({ logger: false });
    await app.ready();

    const response = await app.inject({
      method: "GET",
      url: "/"
    });

    assert.equal(response.statusCode, 404);
    const body = JSON.parse(response.payload);
    assert.equal(body.statusCode, 404);
    assert.equal(body.error, "Not Found");

    await app.close();
  });

  it("starts listening on an ephemeral port and closes gracefully", async () => {
    const app = buildApp({ logger: false });
    const address = await app.listen({ port: 0, host: "127.0.0.1" });
    assert.ok(address.startsWith("http://127.0.0.1:"));

    // Verify server accepts connections
    const res = await fetch(`${address}/`);
    assert.equal(res.status, 404);

    // Verify graceful shutdown
    await app.close();

    // Verify server is closed
    await assert.rejects(async () => {
      await fetch(`${address}/`);
    });
  });

  it("starts listening on an explicit custom port and binds accurately", async () => {
    const customPort = 4002;
    const app = buildApp({ logger: false });
    const address = await app.listen({ port: customPort, host: "127.0.0.1" });
    const serverAddress = app.server.address();

    assert.ok(typeof serverAddress === "object" && serverAddress !== null);
    assert.equal(serverAddress.port, customPort);
    assert.equal(address, `http://127.0.0.1:${customPort}`);

    // Verify port responds with 404
    const res = await fetch(`http://127.0.0.1:${customPort}/`);
    assert.equal(res.status, 404);

    // Verify graceful close and port release
    await app.close();
    await assert.rejects(async () => {
      await fetch(`http://127.0.0.1:${customPort}/`);
    });
  });
});

describe("Graceful Shutdown Handler (index.ts)", () => {
  it("gracefully closes server on SIGTERM and invokes exit callback with code 0", async () => {
    const testApp = buildApp({ logger: false });
    await testApp.listen({ port: 0, host: "127.0.0.1" });

    let reportedExitCode: number | null = null;
    const shutdown = createShutdownHandler(testApp, (code) => {
      reportedExitCode = code;
    });

    await shutdown("SIGTERM");
    assert.equal(reportedExitCode, 0);
  });

  it("gracefully closes server on SIGINT and invokes exit callback with code 0", async () => {
    const testApp = buildApp({ logger: false });
    await testApp.listen({ port: 0, host: "127.0.0.1" });

    let reportedExitCode: number | null = null;
    const shutdown = createShutdownHandler(testApp, (code) => {
      reportedExitCode = code;
    });

    await shutdown("SIGINT");
    assert.equal(reportedExitCode, 0);
  });

  it("is idempotent when invoked multiple times", async () => {
    const testApp = buildApp({ logger: false });
    await testApp.listen({ port: 0, host: "127.0.0.1" });

    let callCount = 0;
    const shutdown = createShutdownHandler(testApp, () => {
      callCount += 1;
    });

    await shutdown("SIGTERM");
    await shutdown("SIGTERM");
    assert.equal(callCount, 1);
  });
});

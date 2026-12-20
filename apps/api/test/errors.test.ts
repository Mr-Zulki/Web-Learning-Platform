import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { z } from "zod";
import { buildApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { ApiError } from "../src/errors/index.js";

const ERROR_KEYS = ["code", "error", "message", "statusCode"];

/** Collects log lines so tests can prove payloads never reach the log. */
function captureLogs() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer | string, _encoding, callback) {
      lines.push(chunk.toString());
      callback();
    }
  });
  return { stream, lines };
}

describe("Standardized API error responses", () => {
  it("returns 404 with the standard contract for an unknown route", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    try {
      const response = await app.inject({ method: "GET", url: "/api/v1/does-not-exist" });

      assert.equal(response.statusCode, 404);
      const body = response.json();
      assert.equal(body.statusCode, 404);
      assert.equal(body.error, "Not Found");
      assert.equal(body.code, "NOT_FOUND");
      assert.match(body.message, /not found/i);
      assert.deepEqual(Object.keys(body).sort(), ERROR_KEYS);
    } finally {
      await app.close();
    }
  });

  it("maps a missing resource to 404 NOT_FOUND", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    app.get("/api/v1/missing", async () => {
      throw ApiError.notFound("Draft not found.");
    });

    try {
      const response = await app.inject({ method: "GET", url: "/api/v1/missing" });

      assert.equal(response.statusCode, 404);
      assert.deepEqual(response.json(), {
        statusCode: 404,
        error: "Not Found",
        message: "Draft not found.",
        code: "NOT_FOUND"
      });
    } finally {
      await app.close();
    }
  });

  it("maps authentication and authorization failures to 401 and 403", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    app.get("/api/v1/unauthenticated", async () => {
      throw ApiError.unauthorized();
    });
    app.get("/api/v1/forbidden", async () => {
      throw ApiError.forbidden();
    });

    try {
      const unauthorized = await app.inject({ method: "GET", url: "/api/v1/unauthenticated" });
      assert.equal(unauthorized.statusCode, 401);
      assert.equal(unauthorized.json().error, "Unauthorized");
      assert.equal(unauthorized.json().code, "UNAUTHORIZED");

      const forbidden = await app.inject({ method: "GET", url: "/api/v1/forbidden" });
      assert.equal(forbidden.statusCode, 403);
      assert.equal(forbidden.json().error, "Forbidden");
      assert.equal(forbidden.json().code, "FORBIDDEN");
      assert.equal(forbidden.json().message, "You do not have permission to perform this action.");
    } finally {
      await app.close();
    }
  });

  it("keeps optional details out of the payload when not supplied", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    app.get("/api/v1/conflict", async () => {
      throw ApiError.conflict("Draft already exists.");
    });

    try {
      const response = await app.inject({ method: "GET", url: "/api/v1/conflict" });
      assert.equal(response.statusCode, 409);
      assert.deepEqual(Object.keys(response.json()).sort(), ERROR_KEYS);
    } finally {
      await app.close();
    }
  });

  it("passes through explicit details on deliberate errors", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    app.get("/api/v1/details", async () => {
      throw ApiError.badRequest("Invalid range.", { field: "range", reason: "start_after_end" });
    });

    try {
      const response = await app.inject({ method: "GET", url: "/api/v1/details" });
      assert.equal(response.statusCode, 400);
      assert.deepEqual(response.json().details, { field: "range", reason: "start_after_end" });
    } finally {
      await app.close();
    }
  });

  it("sanitizes unexpected errors into a 500 without leaking internals", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    app.get("/api/v1/boom", async () => {
      throw new Error(
        "connect ECONNREFUSED postgres://app:supersecret@db.internal:5432/codecraft at Pool.connect"
      );
    });

    try {
      const response = await app.inject({ method: "GET", url: "/api/v1/boom" });

      assert.equal(response.statusCode, 500);
      const body = response.json();
      assert.deepEqual(Object.keys(body).sort(), ERROR_KEYS);
      assert.equal(body.statusCode, 500);
      assert.equal(body.error, "Internal Server Error");
      assert.equal(body.code, "INTERNAL_SERVER_ERROR");
      assert.equal(body.message, "An unexpected error occurred while processing the request.");
      assert.ok(!response.payload.includes("supersecret"));
      assert.ok(!response.payload.includes("postgres"));
      assert.ok(!response.payload.includes("ECONNREFUSED"));
      assert.ok(!response.payload.includes("Pool.connect"));
      assert.ok(!("stack" in body) && !("details" in body));
    } finally {
      await app.close();
    }
  });

  it("returns the same sanitized 500 in production", async () => {
    const app = buildApp({
      logger: false,
      config: loadEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://user:pass@localhost:5432/codecraft",
        SUPABASE_URL: "https://demo.supabase.co"
      })
    });
    app.get("/api/v1/boom-prod", async () => {
      throw new Error("password=hunter2 host=db.internal");
    });

    try {
      const response = await app.inject({ method: "GET", url: "/api/v1/boom-prod" });
      assert.equal(response.statusCode, 500);
      assert.ok(!response.payload.includes("hunter2"));
      assert.ok(!response.payload.includes("db.internal"));
      assert.equal(
        response.json().message,
        "An unexpected error occurred while processing the request."
      );
    } finally {
      await app.close();
    }
  });

  it("maps a Zod error thrown from a handler to 400 with issue details", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    const schema = z.object({ id: z.uuid() });
    app.get("/api/v1/manual", async () => {
      schema.parse({ id: "nope" });
    });

    try {
      const response = await app.inject({ method: "GET", url: "/api/v1/manual" });
      assert.equal(response.statusCode, 400);
      assert.equal(response.json().code, "BAD_REQUEST");
      assert.equal(response.json().details.part, "body");
      assert.equal(response.json().details.issues[0].path, "id");
    } finally {
      await app.close();
    }
  });

  it("never logs request payload values for rejected requests", async () => {
    const { stream, lines } = captureLogs();
    const app = buildApp({
      logger: { level: "warn", stream },
      config: loadEnv({ NODE_ENV: "test" })
    });
    const bodySchema = z.object({ email: z.email(), password: z.string().min(24) });
    app.post("/api/v1/login", { schema: { body: bodySchema } }, async () => ({ ok: true }));

    try {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/login",
        headers: { authorization: "Bearer header-secret-token" },
        payload: { email: "user@example.com", password: "correct-horse" }
      });

      assert.equal(response.statusCode, 400);

      const output = lines.join("\n");
      assert.ok(output.includes("Request rejected"), "expected a rejection log line");
      assert.ok(!output.includes("correct-horse"));
      assert.ok(!output.includes("user@example.com"));
      assert.ok(!output.includes("header-secret-token"));
      assert.ok(!output.includes("Bearer"));
    } finally {
      await app.close();
    }
  });
});

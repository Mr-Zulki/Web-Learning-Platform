import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { buildApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import {
  RequestValidationError,
  challengeIdSchema,
  idParamSchema,
  paginationQuerySchema,
  parseRequest
} from "../src/validation/index.js";
import type { FastifyInstance } from "fastify";

const draftBodySchema = z.object({
  challengeId: challengeIdSchema,
  html: z.string().max(200_000),
  css: z.string().max(200_000).optional(),
  js: z.string().max(200_000).nullable().optional()
});

const draftQuerySchema = z.object({
  includeArchived: z.coerce.boolean().default(false)
});

/**
 * Test fixture routes. They live in the tests (not in `src/routes`) so the
 * production API surface stays unchanged while the reusable validation plumbing
 * is exercised end to end.
 */
function createApp(): FastifyInstance {
  const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });

  app.post(
    "/api/v1/drafts",
    { schema: { body: draftBodySchema, querystring: draftQuerySchema } },
    async (request) => ({ body: request.body })
  );

  app.get(
    "/api/v1/progress",
    { schema: { querystring: paginationQuerySchema } },
    async (request) => ({ query: request.query })
  );

  app.get(
    "/api/v1/drafts/:id",
    { schema: { params: idParamSchema } },
    async (request) => ({ params: request.params })
  );

  return app;
}

describe("Zod request validation", () => {
  it("accepts a valid body and hands the parsed value to the handler", async () => {
    const app = createApp();
    try {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/drafts",
        payload: {
          challengeId: "  ch-01  ",
          html: "<h1>hi</h1>",
          js: null
        }
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), {
        body: { challengeId: "ch-01", html: "<h1>hi</h1>", js: null }
      });
    } finally {
      await app.close();
    }
  });

  it("omits optional body fields that were not sent", async () => {
    const app = createApp();
    try {
      const response = await app.inject({ method: "POST", url: "/api/v1/drafts", payload: { challengeId: "ch-02", html: "" } });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), { body: { challengeId: "ch-02", html: "" } });
    } finally {
      await app.close();
    }
  });

  it("rejects an invalid body with 400 and field-level details", async () => {
    const app = createApp();
    try {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/drafts",
        payload: { challengeId: "", html: 42 }
      });

      assert.equal(response.statusCode, 400);
      const body = response.json();
      assert.equal(body.statusCode, 400);
      assert.equal(body.error, "Bad Request");
      assert.equal(body.code, "BAD_REQUEST");
      assert.equal(body.message, "Request validation failed.");
      assert.equal(body.details.part, "body");
      assert.ok(Array.isArray(body.details.issues));
      assert.ok(body.details.issues.length >= 2);

      const paths = body.details.issues.map((issue: { path: string }) => issue.path);
      assert.ok(paths.includes("challengeId"), `expected challengeId in ${JSON.stringify(paths)}`);
      assert.ok(paths.includes("html"));
      for (const issue of body.details.issues) {
        assert.equal(typeof issue.code, "string");
        assert.equal(typeof issue.message, "string");
      }
    } finally {
      await app.close();
    }
  });

  it("rejects a missing body field as a 400 rather than a 500", async () => {
    const app = createApp();
    try {
      const response = await app.inject({ method: "POST", url: "/api/v1/drafts", payload: {} });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().code, "BAD_REQUEST");
    } finally {
      await app.close();
    }
  });

  it("rejects a malformed JSON body with a standardized 400", async () => {
    const app = createApp();
    try {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/drafts",
        headers: { "content-type": "application/json" },
        payload: "{ not json"
      });

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().statusCode, 400);
      assert.equal(response.json().error, "Bad Request");
      assert.ok(response.json().message.length > 0);
    } finally {
      await app.close();
    }
  });

  it("coerces and bounds query parameters", async () => {
    const app = createApp();
    try {
      const ok = await app.inject({ method: "GET", url: "/api/v1/progress?limit=10&offset=20" });
      assert.equal(ok.statusCode, 200);
      assert.deepEqual(ok.json(), { query: { limit: 10, offset: 20 } });

      const defaults = await app.inject({ method: "GET", url: "/api/v1/progress" });
      assert.deepEqual(defaults.json(), { query: { limit: 25, offset: 0 } });
    } finally {
      await app.close();
    }
  });

  it("rejects invalid query parameters with 400 details for the querystring part", async () => {
    const app = createApp();
    try {
      for (const url of ["/api/v1/progress?limit=0", "/api/v1/progress?offset=-5", "/api/v1/progress?limit=abc", "/api/v1/progress?limit=1000"]) {
        const response = await app.inject({ method: "GET", url });
        assert.equal(response.statusCode, 400, `expected 400 for ${url}`);
        const body = response.json();
        assert.equal(body.code, "BAD_REQUEST");
        assert.equal(body.details.part, "querystring");
        assert.ok(["limit", "offset"].includes(body.details.issues[0].path));
      }
    } finally {
      await app.close();
    }
  });

  it("rejects a malformed route id with 400 and accepts a well-formed UUID", async () => {
    const app = createApp();
    try {
      const invalid = await app.inject({ method: "GET", url: "/api/v1/drafts/not-a-uuid" });
      assert.equal(invalid.statusCode, 400);
      assert.equal(invalid.json().code, "BAD_REQUEST");
      assert.equal(invalid.json().details.part, "params");
      assert.equal(invalid.json().details.issues[0].path, "id");

      const id = randomUUID();
      const valid = await app.inject({ method: "GET", url: `/api/v1/drafts/${id}` });
      assert.equal(valid.statusCode, 200);
      assert.deepEqual(valid.json(), { params: { id } });
    } finally {
      await app.close();
    }
  });

  it("keeps body, query, and params validation on the same 400 contract", async () => {
    const app = createApp();
    try {
      const responses = [
        await app.inject({ method: "POST", url: "/api/v1/drafts", payload: { challengeId: "" } }),
        await app.inject({ method: "GET", url: "/api/v1/progress?limit=0" }),
        await app.inject({ method: "GET", url: "/api/v1/drafts/xyz" })
      ];

      for (const response of responses) {
        assert.equal(response.statusCode, 400);
        assert.deepEqual(Object.keys(response.json()).sort(), [
          "code",
          "details",
          "error",
          "message",
          "statusCode"
        ]);
      }
    } finally {
      await app.close();
    }
  });

  it("refuses non-Zod request schemas instead of silently skipping validation", async () => {
    const app = buildApp({ logger: false, config: loadEnv({ NODE_ENV: "test" }) });
    app.get(
      "/api/v1/json-schema",
      { schema: { querystring: { type: "object", properties: { a: { type: "string" } } } } },
      async () => ({ ok: true })
    );

    try {
      await assert.rejects(async () => {
        await app.ready();
      }, /must declare Zod schemas/);
    } finally {
      await app.close();
    }
  });

  it("exposes parseRequest for imperative validation with typed output", () => {
    assert.deepEqual(parseRequest(paginationQuerySchema, { limit: "3" }, "querystring"), {
      limit: 3,
      offset: 0
    });

    assert.throws(
      () => parseRequest(draftBodySchema, { challengeId: "" }),
      (error: unknown) => {
        assert.ok(error instanceof RequestValidationError);
        assert.equal(error.statusCode, 400);
        assert.equal(error.code, "BAD_REQUEST");
        assert.equal(error.details.part, "body");
        return true;
      }
    );
  });

  it("does not echo rejected input values in validation details", async () => {
    const app = createApp();
    try {
      const secret = "sunflower-super-secret";
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/drafts",
        payload: { challengeId: "ch-01", html: 12_345, css: secret }
      });

      assert.equal(response.statusCode, 400);
      assert.ok(!response.payload.includes(secret));
      assert.ok(!response.payload.includes("12345"));
    } finally {
      await app.close();
    }
  });
});

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { buildApp } from "../src/app.js";
import { AuthError, type AuthService, type AuthenticatedUser } from "../src/auth/index.js";
import { loadEnv } from "../src/config/env.js";
import { closeDb, getSqlClient, initDb, isDbInitialized } from "../src/db/index.js";
import { createLearningRepository } from "../src/learning/index.js";

/**
 * Real-Postgres integration test.
 *
 * It is skipped unless CODECRAFT_INTEGRATION_DATABASE_URL points at a
 * disposable database with the CodeCraft schema applied. It never touches the
 * Supabase project used by the application.
 */
const DATABASE_URL = process.env.CODECRAFT_INTEGRATION_DATABASE_URL;

const ALICE_ID = randomUUID();
const BOB_ID = randomUUID();

function authUser(id: string, email: string): AuthenticatedUser {
  return {
    id,
    role: "authenticated",
    email,
    isAnonymous: false,
    sessionId: `session-${id}`,
    claims: { sub: id, role: "authenticated", user_metadata: { name: "Integration User" } }
  };
}

const ALICE = authUser(ALICE_ID, `alice.${randomUUID()}@example.com`);
const BOB = authUser(BOB_ID, `bob.${randomUUID()}@example.com`);

const TEST_AUTH: AuthService = {
  isConfigured: true,
  jwksUrl: null,
  issuer: null,
  audience: "authenticated",
  async authenticate(header) {
    const match = /^Bearer (alice|bob)$/.exec(String(header));
    if (!match) {
      throw new AuthError("invalid_token", "Authentication failed: invalid token.");
    }
    return match[1] === "alice" ? ALICE : BOB;
  }
};

function ensureDb() {
  if (!isDbInitialized()) {
    initDb({ databaseUrl: DATABASE_URL, max: 2, connectTimeoutSeconds: 5 });
  }
}

function makeApp() {
  return buildApp({
    logger: false,
    config: loadEnv({ NODE_ENV: "test" }),
    auth: TEST_AUTH,
    learning: createLearningRepository()
  });
}

function headers(token: "alice" | "bob") {
  return { authorization: `Bearer ${token}` };
}

describe(
  "Learning-data persistence against real PostgreSQL",
  { skip: !DATABASE_URL },
  () => {
    before(async () => {
      initDb({ databaseUrl: DATABASE_URL, max: 2, connectTimeoutSeconds: 5 });
      const sql = getSqlClient();
      if (!sql) throw new Error("database client missing");
      await sql`
        insert into auth.users (id)
        values (${ALICE_ID}::uuid), (${BOB_ID}::uuid)
        on conflict (id) do nothing
      `;
    });

    after(async () => {
      if (isDbInitialized()) await closeDb();
    });

    it("serializes concurrent runs without losing any increment", async () => {
      ensureDb();
      const app = makeApp();
      try {
        const before = await app.inject({
          method: "GET",
          url: "/me",
          headers: headers("bob")
        });
        assert.equal(before.statusCode, 200);
        const initialRuns = before.json().user.progress.runs as number;
        const date = "2026-12-03";
        const initialActivity = (before.json().user.progress.activity[date] ?? 0) as number;

        const responses = await Promise.all(
          Array.from({ length: 5 }, (_, index) =>
            app.inject({
              method: "POST",
              url: "/me/runs",
              headers: headers("bob"),
              payload: {
                runId: randomUUID(),
                challengeId: "m1c1",
                passed: index,
                total: 5,
                activityDate: date
              }
            })
          )
        );

        for (const response of responses) assert.equal(response.statusCode, 200);

        const after = await app.inject({
          method: "GET",
          url: "/me",
          headers: headers("bob")
        });
        assert.equal(after.statusCode, 200);
        assert.equal(after.json().user.progress.runs, initialRuns + 5);
        assert.equal(after.json().user.progress.activity[date], initialActivity + 5);
      } finally {
        await app.close();
      }
    });

    it("persists progress, completion, activity, drafts, and plan across an app restart", async () => {
      ensureDb();
      let app = makeApp();
      const runId = randomUUID();

      try {
        const initial = await app.inject({ method: "GET", url: "/me", headers: headers("alice") });
        assert.equal(initial.statusCode, 200);
        assert.equal(initial.json().user.id, ALICE_ID);
        assert.equal(initial.json().user.progress.runs, 0);

        const bobInitial = await app.inject({ method: "GET", url: "/me", headers: headers("bob") });
        assert.equal(bobInitial.statusCode, 200);
        const bobInitialRuns = bobInitial.json().user.progress.runs as number;

        const plan = await app.inject({
          method: "PATCH",
          url: "/me",
          headers: headers("alice"),
          payload: { plan: "pro" }
        });
        assert.deepEqual(plan.json(), { plan: "pro" });

        const run = {
          runId,
          challengeId: "m1c1",
          passed: 4,
          total: 4,
          activityDate: "2026-12-02"
        };

        const firstRun = await app.inject({
          method: "POST",
          url: "/me/runs",
          headers: headers("alice"),
          payload: run
        });
        assert.equal(firstRun.statusCode, 200);
        assert.equal(firstRun.json().progress.runs, 1);
        assert.equal(firstRun.json().progress.activity["2026-12-02"], 1);
        assert.equal(firstRun.json().progress.solved.m1c1, 4);

        // Replaying the same client run id must not double-count.
        const replay = await app.inject({
          method: "POST",
          url: "/me/runs",
          headers: headers("alice"),
          payload: run
        });
        assert.equal(replay.statusCode, 200);
        assert.equal(replay.json().progress.runs, 1);

        const timeHigh = await app.inject({
          method: "PUT",
          url: "/me/time",
          headers: headers("alice"),
          payload: { seconds: 90 }
        });
        assert.deepEqual(timeHigh.json(), { seconds: 90 });

        const timeLower = await app.inject({
          method: "PUT",
          url: "/me/time",
          headers: headers("alice"),
          payload: { seconds: 30 }
        });
        assert.deepEqual(timeLower.json(), { seconds: 90 });

        const draft = await app.inject({
          method: "PUT",
          url: "/me/drafts/m1c1",
          headers: headers("alice"),
          payload: { files: { html: "<h1>Alice</h1>", css: "h1 { color: blue; }" } }
        });
        assert.equal(draft.statusCode, 200);

        // Bob must never see Alice's row, even though both are in the same DB.
        const bob = await app.inject({ method: "GET", url: "/me", headers: headers("bob") });
        assert.equal(bob.statusCode, 200);
        assert.equal(bob.json().user.id, BOB_ID);
        assert.equal(bob.json().user.plan, "free");
        assert.equal(bob.json().user.progress.runs, bobInitialRuns);
        assert.deepEqual(bob.json().drafts, {});
      } finally {
        await app.close();
      }

      // Simulate a full refresh: new pool, new Fastify instance, same rows.
      initDb({ databaseUrl: DATABASE_URL, max: 2, connectTimeoutSeconds: 5 });
      app = makeApp();
      try {
        const restored = await app.inject({
          method: "GET",
          url: "/me",
          headers: headers("alice")
        });
        assert.equal(restored.statusCode, 200);
        const body = restored.json();
        assert.equal(body.user.plan, "pro");
        assert.equal(body.user.progress.runs, 1);
        assert.equal(body.user.progress.seconds, 90);
        assert.equal(body.user.progress.solved.m1c1, 4);
        assert.equal(typeof body.user.progress.completed.m1c1, "string");
        assert.ok(!Number.isNaN(Date.parse(body.user.progress.completed.m1c1)));
        assert.equal(body.user.progress.activity["2026-12-02"], 1);
        assert.deepEqual(body.drafts.m1c1, {
          html: "<h1>Alice</h1>",
          css: "h1 { color: blue; }"
        });

        const deleted = await app.inject({
          method: "DELETE",
          url: "/me/drafts/m1c1",
          headers: headers("alice")
        });
        assert.equal(deleted.statusCode, 204);

        const afterDelete = await app.inject({
          method: "GET",
          url: "/me",
          headers: headers("alice")
        });
        assert.deepEqual(afterDelete.json().drafts, {});
      } finally {
        await app.close();
      }
    });
  }
);

import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  bestStreak,
  computeStreak,
  createEmptyUserProgress,
  formatDateKey,
  type EditorFiles,
  type Plan,
  type RecordRunRequest,
  type User
} from "@codecraft/shared";
import { buildApp } from "../src/app.js";
import { AuthError, type AuthService, type AuthenticatedUser } from "../src/auth/index.js";
import { loadEnv } from "../src/config/env.js";
import { closeDb, initDb } from "../src/db/index.js";
import { createLearningRepository, type LearningRepository, type LearningSnapshot } from "../src/learning/index.js";

const ALICE_ID = "11111111-1111-4111-8111-111111111111";
const BOB_ID = "22222222-2222-4222-8222-222222222222";

function authUser(id: string, email: string | null): AuthenticatedUser {
  return {
    id,
    role: "authenticated",
    email,
    isAnonymous: email === null,
    sessionId: `session-${id}`,
    claims: {
      sub: id,
      role: "authenticated",
      is_anonymous: email === null,
      user_metadata: { name: email === null ? "Guest" : "Alice Learner" }
    }
  };
}

const ALICE = authUser(ALICE_ID, "alice@example.com");
const BOB = authUser(BOB_ID, "bob@example.com");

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

function freshUser(id: string, email: string): User {
  return {
    id,
    name: id === ALICE_ID ? "Alice Learner" : "Bob Learner",
    email,
    plan: "free",
    createdAt: "2026-12-01T00:00:00.000Z",
    isGuest: false,
    progress: createEmptyUserProgress()
  };
}

function makeRepository() {
  const users = new Map<string, User>([
    [ALICE_ID, freshUser(ALICE_ID, "alice@example.com")],
    [BOB_ID, freshUser(BOB_ID, "bob@example.com")]
  ]);
  const drafts = new Map<string, Record<string, EditorFiles>>([
    [ALICE_ID, {}],
    [BOB_ID, {}]
  ]);
  const appliedRuns = new Map<string, Set<string>>([
    [ALICE_ID, new Set()],
    [BOB_ID, new Set()]
  ]);

  const userFor = (id: string): User => {
    const user = users.get(id);
    if (!user) throw new Error("missing test user");
    return user;
  };

  const repository: LearningRepository = {
    async getSnapshot(caller): Promise<LearningSnapshot> {
      return {
        user: structuredClone(userFor(caller.id)),
        drafts: structuredClone(drafts.get(caller.id) ?? {})
      };
    },

    async updatePlan(caller, plan: Plan) {
      const user = userFor(caller.id);
      user.plan = plan;
      return plan;
    },

    async recordRun(caller, input: RecordRunRequest) {
      const user = userFor(caller.id);
      const seen = appliedRuns.get(caller.id);
      if (!seen) throw new Error("missing run set");

      if (!seen.has(input.runId)) {
        seen.add(input.runId);
        const progress = user.progress;
        progress.solved[input.challengeId] = Math.max(
          progress.solved[input.challengeId] ?? 0,
          input.passed
        );
        if (input.passed >= input.total && !progress.completed[input.challengeId]) {
          progress.completed[input.challengeId] = "2026-12-02T00:00:00.000Z";
        }
        const date = input.activityDate ?? formatDateKey(new Date());
        progress.activity[date] = (progress.activity[date] ?? 0) + 1;
        progress.runs += 1;
        progress.streakBest = Math.max(
          progress.streakBest,
          bestStreak(progress.activity),
          computeStreak(progress.activity)
        );
      }

      return structuredClone(userFor(caller.id).progress);
    },

    async setTimeSpent(caller, seconds) {
      const user = userFor(caller.id);
      user.progress.seconds = Math.max(user.progress.seconds, seconds);
      return user.progress.seconds;
    },

    async saveDraft(caller, challengeId, files) {
      const own = drafts.get(caller.id);
      if (!own) throw new Error("missing draft map");
      own[challengeId] = structuredClone(files);
      return {
        challengeId,
        files: structuredClone(files),
        updatedAt: "2026-12-02T00:00:00.000Z"
      };
    },

    async deleteDraft(caller, challengeId) {
      const own = drafts.get(caller.id);
      if (!own) return;
      delete own[challengeId];
    }
  };

  return { repository, users, drafts };
}

function makeApp(repository: LearningRepository) {
  return buildApp({
    logger: false,
    config: loadEnv({ NODE_ENV: "test" }),
    auth: TEST_AUTH,
    learning: repository
  });
}

function headers(token: "alice" | "bob") {
  return { authorization: `Bearer ${token}` };
}

describe("Authenticated learning-data API", () => {
  let repository: LearningRepository;

  beforeEach(() => {
    ({ repository } = makeRepository());
  });

  it("rejects every learning-data route without a token", async () => {
    const app = makeApp(repository);
    try {
      const calls = [
        { method: "GET" as const, url: "/me" },
        { method: "PATCH" as const, url: "/me", payload: { plan: "pro" } },
        { method: "PUT" as const, url: "/me/time", payload: { seconds: 10 } },
        {
          method: "POST" as const,
          url: "/me/runs",
          payload: { runId: ALICE_ID, challengeId: "m1c1", passed: 1, total: 1 }
        },
        { method: "PUT" as const, url: "/me/drafts/m1c1", payload: { files: { html: "", css: "" } } },
        { method: "DELETE" as const, url: "/me/drafts/m1c1" }
      ];

      for (const call of calls) {
        const response = await app.inject(call);
        assert.equal(response.statusCode, 401, `${call.method} ${call.url}`);
        assert.equal(response.json().code, "invalid_token");
      }
    } finally {
      await app.close();
    }
  });

  it("returns only the caller's profile, progress, and drafts", async () => {
    const { repository: repo, drafts } = makeRepository();
    drafts.get(BOB_ID)!.m1c1 = { html: "<p>bob</p>", css: "p { color: red; }" };
    const app = makeApp(repo);

    try {
      const alice = await app.inject({ method: "GET", url: "/me", headers: headers("alice") });
      assert.equal(alice.statusCode, 200);
      assert.equal(alice.headers["cache-control"], "private, no-store");
      const aliceBody = alice.json();
      assert.equal(aliceBody.user.id, ALICE_ID);
      assert.equal(aliceBody.user.email, "alice@example.com");
      assert.deepEqual(aliceBody.drafts, {});

      const bob = await app.inject({ method: "GET", url: "/me", headers: headers("bob") });
      assert.equal(bob.statusCode, 200);
      const bobBody = bob.json();
      assert.equal(bobBody.user.id, BOB_ID);
      assert.deepEqual(bobBody.drafts, { m1c1: { html: "<p>bob</p>", css: "p { color: red; }" } });
    } finally {
      await app.close();
    }
  });

  it("blocks self-service plan upgrades when billing is disabled and scopes them when enabled", async () => {
    const lockedApp = makeApp(repository);
    try {
      const blocked = await lockedApp.inject({
        method: "PATCH",
        url: "/me",
        headers: headers("alice"),
        payload: { plan: "pro", userId: BOB_ID }
      });

      assert.equal(blocked.statusCode, 403);
      assert.equal(blocked.json().code, "SELF_UPGRADE_DISABLED");

      const alice = await lockedApp.inject({ method: "GET", url: "/me", headers: headers("alice") });
      assert.equal(alice.json().user.plan, "free");
    } finally {
      await lockedApp.close();
    }

    const billingApp = buildApp({
      config: loadEnv({
        NODE_ENV: "test",
        LOG_LEVEL: "silent",
        BILLING_ENABLED: "true"
      }),
      auth: TEST_AUTH,
      learning: repository
    });
    try {
      const response = await billingApp.inject({
        method: "PATCH",
        url: "/me",
        headers: headers("alice"),
        payload: { plan: "pro", userId: BOB_ID }
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), { plan: "pro" });

      const alice = await billingApp.inject({ method: "GET", url: "/me", headers: headers("alice") });
      const bob = await billingApp.inject({ method: "GET", url: "/me", headers: headers("bob") });
      assert.equal(alice.json().user.plan, "pro");
      assert.equal(bob.json().user.plan, "free");
    } finally {
      await billingApp.close();
    }
  });

  it("rejects invalid plans and invalid run payloads with the standard 400 body", async () => {
    const app = makeApp(repository);
    try {
      const plan = await app.inject({
        method: "PATCH",
        url: "/me",
        headers: headers("alice"),
        payload: { plan: "enterprise" }
      });
      assert.equal(plan.statusCode, 400);
      assert.equal(plan.json().code, "BAD_REQUEST");

      const run = await app.inject({
        method: "POST",
        url: "/me/runs",
        headers: headers("alice"),
        payload: {
          runId: "33333333-3333-4333-8333-333333333333",
          challengeId: "m1c1",
          passed: 5,
          total: 4
        }
      });
      assert.equal(run.statusCode, 400);
      assert.equal(run.json().code, "BAD_REQUEST");
    } finally {
      await app.close();
    }
  });

  it("stores absolute practice time idempotently and never decreases it", async () => {
    const app = makeApp(repository);
    try {
      const first = await app.inject({
        method: "PUT",
        url: "/me/time",
        headers: headers("alice"),
        payload: { seconds: 120 }
      });
      assert.deepEqual(first.json(), { seconds: 120 });

      const replay = await app.inject({
        method: "PUT",
        url: "/me/time",
        headers: headers("alice"),
        payload: { seconds: 120 }
      });
      assert.deepEqual(replay.json(), { seconds: 120 });

      const lower = await app.inject({
        method: "PUT",
        url: "/me/time",
        headers: headers("alice"),
        payload: { seconds: 30 }
      });
      assert.deepEqual(lower.json(), { seconds: 120 });
    } finally {
      await app.close();
    }
  });

  it("records a run once and replays the same run id idempotently", async () => {
    const app = makeApp(repository);
    const runId = "44444444-4444-4444-8444-444444444444";
    try {
      const payload = {
        runId,
        challengeId: "m1c1",
        passed: 4,
        total: 4,
        activityDate: "2026-12-02"
      };

      const first = await app.inject({
        method: "POST",
        url: "/me/runs",
        headers: headers("alice"),
        payload
      });
      assert.equal(first.statusCode, 200);
      const firstProgress = first.json().progress;
      assert.equal(firstProgress.runs, 1);
      assert.equal(firstProgress.activity["2026-12-02"], 1);
      assert.equal(firstProgress.completed.m1c1, "2026-12-02T00:00:00.000Z");

      const replay = await app.inject({
        method: "POST",
        url: "/me/runs",
        headers: headers("alice"),
        payload
      });
      assert.equal(replay.statusCode, 200);
      const replayProgress = replay.json().progress;
      assert.equal(replayProgress.runs, 1);
      assert.equal(replayProgress.activity["2026-12-02"], 1);
    } finally {
      await app.close();
    }
  });

  it("keeps one user's draft writes and deletes invisible to another user", async () => {
    const app = makeApp(repository);
    const files = { html: "<h1>Alice</h1>", css: "h1 { color: blue; }" };
    try {
      const put = await app.inject({
        method: "PUT",
        url: "/me/drafts/m1c1",
        headers: headers("alice"),
        payload: { files }
      });
      assert.equal(put.statusCode, 200);
      assert.equal(put.json().draft.challengeId, "m1c1");

      const bob = await app.inject({ method: "GET", url: "/me", headers: headers("bob") });
      assert.deepEqual(bob.json().drafts, {});

      const del = await app.inject({
        method: "DELETE",
        url: "/me/drafts/m1c1",
        headers: headers("alice")
      });
      assert.equal(del.statusCode, 204);

      const alice = await app.inject({ method: "GET", url: "/me", headers: headers("alice") });
      assert.deepEqual(alice.json().drafts, {});
    } finally {
      await app.close();
    }
  });

  it("rejects malformed draft bodies and challenge ids", async () => {
    const app = makeApp(repository);
    try {
      const body = await app.inject({
        method: "PUT",
        url: "/me/drafts/m1c1",
        headers: headers("alice"),
        payload: { files: { html: 5, css: "" } }
      });
      assert.equal(body.statusCode, 400);

      const params = await app.inject({
        method: "PUT",
        url: "/me/drafts/not%20a%20challenge",
        headers: headers("alice"),
        payload: { files: { html: "", css: "" } }
      });
      assert.equal(params.statusCode, 400);
    } finally {
      await app.close();
    }
  });
});

describe("Learning API resilience on uninitialized or unreachable database", () => {
  afterEach(async () => {
    await closeDb();
  });

  it("returns a controlled 503 database_unavailable error when DATABASE_URL is missing", async () => {
    await closeDb();

    const app = buildApp({
      logger: false,
      config: loadEnv({ NODE_ENV: "test" }),
      auth: TEST_AUTH,
      learning: createLearningRepository({
        getDb: () => initDb({ databaseUrl: "" }).db
      })
    });

    try {
      const response = await app.inject({
        method: "GET",
        url: "/me",
        headers: headers("alice")
      });
      assert.equal(response.statusCode, 503);
      const body = response.json();
      assert.equal(body.code, "database_unavailable");
      assert.equal(body.error, "Service Unavailable");
      assert.equal(body.message, "Database is unavailable.");
    } finally {
      await app.close();
    }
  });

  it("returns a controlled 503 database_unavailable when PostgreSQL is unreachable without leaking internals", async () => {
    await closeDb();
    initDb({
      databaseUrl: "postgresql://secret_user:secret_pass@127.0.0.1:59993/postgres",
      max: 1,
      connectTimeoutSeconds: 1
    });

    const app = buildApp({
      logger: false,
      config: loadEnv({ NODE_ENV: "test" }),
      auth: TEST_AUTH,
      learning: createLearningRepository()
    });

    try {
      const response = await app.inject({
        method: "GET",
        url: "/me",
        headers: headers("alice")
      });

      assert.equal(response.statusCode, 503);
      const body = response.json();
      assert.equal(body.statusCode, 503);
      assert.equal(body.error, "Service Unavailable");
      assert.equal(body.code, "database_unavailable");
      assert.equal(body.message, "Database is unavailable.");
      assert.ok(!response.payload.includes("secret_user"));
      assert.ok(!response.payload.includes("secret_pass"));
      assert.ok(!response.payload.includes("59993"));
    } finally {
      await app.close();
    }
  });
});

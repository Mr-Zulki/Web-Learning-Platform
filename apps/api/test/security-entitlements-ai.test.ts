import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createEmptyUserProgress,
  type AiTutorRequest,
  type EditorFiles,
  type Plan,
  type RecordRunRequest,
  type User
} from "@codecraft/shared";
import { buildApp } from "../src/app.js";
import { createAiQuotaStore, type AiProvider } from "../src/ai/index.js";
import { AuthError, type AuthService, type AuthenticatedUser } from "../src/auth/index.js";
import { loadEnv } from "../src/config/env.js";
import type { LearningRepository, LearningSnapshot } from "../src/learning/index.js";
import { createRateLimiter } from "../src/security/index.js";

const FREE_USER_ID = "11111111-1111-4111-8111-111111111111";
const PRO_USER_ID = "22222222-2222-4222-8222-222222222222";

function makeAuthUser(id: string, email: string): AuthenticatedUser {
  return {
    id,
    role: "authenticated",
    email,
    isAnonymous: false,
    sessionId: `session-${id}`,
    claims: { sub: id, role: "authenticated", user_metadata: { name: email.split("@")[0] } }
  };
}

const FREE_USER = makeAuthUser(FREE_USER_ID, "free@example.com");
const PRO_USER = makeAuthUser(PRO_USER_ID, "pro@example.com");

const TEST_AUTH: AuthService = {
  isConfigured: true,
  jwksUrl: null,
  issuer: null,
  audience: "authenticated",
  async authenticate(header) {
    if (header === "Bearer free") return FREE_USER;
    if (header === "Bearer pro") return PRO_USER;
    throw new AuthError("invalid_token", "Invalid token.");
  }
};

function makeUser(id: string, email: string, plan: Plan): User {
  return {
    id,
    name: email.split("@")[0],
    email,
    plan,
    createdAt: "2026-12-01T00:00:00.000Z",
    isGuest: false,
    progress: {
      ...createEmptyUserProgress(),
      runs: 6,
      seconds: 3600,
      solved: { m1c1: 3, m1c2: 1 },
      completed: { m1c1: "2026-12-02T00:00:00.000Z" },
      activity: { "2026-12-20": 3, "2026-12-19": 2, "2026-12-18": 1 },
      streakBest: 3
    }
  };
}

function makeRepository(): LearningRepository {
  const users = new Map<string, User>([
    [FREE_USER_ID, makeUser(FREE_USER_ID, "free@example.com", "free")],
    [PRO_USER_ID, makeUser(PRO_USER_ID, "pro@example.com", "pro")]
  ]);
  const drafts = new Map<string, Record<string, EditorFiles>>();

  return {
    async getSnapshot(caller): Promise<LearningSnapshot> {
      const user = users.get(caller.id);
      if (!user) throw new Error("missing test user");
      return {
        user: structuredClone(user),
        drafts: structuredClone(drafts.get(caller.id) ?? {})
      };
    },
    async updatePlan(caller, plan: Plan) {
      const user = users.get(caller.id);
      if (!user) throw new Error("missing test user");
      user.plan = plan;
      return plan;
    },
    async recordRun(caller, _input: RecordRunRequest) {
      const user = users.get(caller.id);
      if (!user) throw new Error("missing test user");
      return structuredClone(user.progress);
    },
    async setTimeSpent(_caller, seconds: number) {
      return seconds;
    },
    async saveDraft(caller, challengeId, files) {
      const map = drafts.get(caller.id) ?? {};
      map[challengeId] = files;
      drafts.set(caller.id, map);
      return { challengeId, files, updatedAt: new Date().toISOString() };
    },
    async deleteDraft(caller, challengeId) {
      delete drafts.get(caller.id)?.[challengeId];
    }
  };
}

function makeStubProvider(shouldFail = false): AiProvider {
  return {
    status() {
      return { configured: true, provider: "stub", model: "stub-1" };
    },
    async complete(input: AiTutorRequest) {
      if (shouldFail) {
        throw new Error("upstream provider outage");
      }
      return {
        reply: `[${input.mode}] Stub response for: ${input.message}`,
        provider: "stub",
        model: "stub-1"
      };
    }
  };
}

const HEALTH_STUB = {
  database: {
    async check() {
      return { ok: true as const, durationMs: 1 };
    }
  }
};

describe("Security headers and rate limiting", () => {
  it("attaches conservative security headers to API responses", async () => {
    const app = buildApp({
      config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" }),
      auth: TEST_AUTH,
      health: HEALTH_STUB,
      learning: makeRepository()
    });
    try {
      const res = await app.inject({ method: "GET", url: "/health" });
      assert.equal(res.statusCode, 200);
      assert.equal(res.headers["x-content-type-options"], "nosniff");
      assert.equal(res.headers["x-frame-options"], "DENY");
      assert.equal(res.headers["referrer-policy"], "strict-origin-when-cross-origin");
      assert.equal(res.headers["cross-origin-resource-policy"], "same-origin");
      assert.match(String(res.headers["content-security-policy"]), /default-src 'none'/);
    } finally {
      await app.close();
    }
  });

  it("enforces per-IP rate limits with 429 and Retry-After while exempting /health", async () => {
    const app = buildApp({
      config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" }),
      auth: TEST_AUTH,
      health: HEALTH_STUB,
      learning: makeRepository(),
      rateLimiter: createRateLimiter({ max: 2, windowMs: 60_000 })
    });
    try {
      const r1 = await app.inject({ method: "GET", url: "/ai/status" });
      const r2 = await app.inject({ method: "GET", url: "/ai/status" });
      const r3 = await app.inject({ method: "GET", url: "/ai/status" });

      assert.equal(r1.statusCode, 200);
      assert.equal(r1.headers["x-ratelimit-limit"], "2");
      assert.equal(r1.headers["x-ratelimit-remaining"], "1");
      assert.equal(r2.statusCode, 200);
      assert.equal(r3.statusCode, 429);
      assert.equal(r3.json().code, "TOO_MANY_REQUESTS");
      assert.ok(Number(r3.headers["retry-after"]) >= 1);

      // Health probe stays reachable even when IP quota is exhausted.
      const health = await app.inject({ method: "GET", url: "/health" });
      assert.equal(health.statusCode, 200);
    } finally {
      await app.close();
    }
  });

  it("rejects unauthenticated requests to entitlement and AI completion endpoints", async () => {
    const app = buildApp({
      config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" }),
      auth: TEST_AUTH,
      learning: makeRepository(),
      aiProvider: makeStubProvider()
    });
    try {
      const endpoints = [
        { method: "GET" as const, url: "/me/entitlements" },
        { method: "GET" as const, url: "/me/analytics/detailed" },
        { method: "GET" as const, url: "/me/roadmap/personalized" },
        { method: "GET" as const, url: "/me/challenges/advanced" },
        { method: "GET" as const, url: "/me/projects" },
        { method: "POST" as const, url: "/ai/chat", payload: { mode: "explain", message: "hi" } },
        { method: "POST" as const, url: "/ai/review", payload: { mode: "review", message: "review" } }
      ];
      for (const req of endpoints) {
        const res = await app.inject(req);
        assert.equal(res.statusCode, 401, `${req.method} ${req.url}`);
      }
    } finally {
      await app.close();
    }
  });
});

describe("Backend Free vs Pro entitlements", () => {
  it("blocks Free users from Pro endpoints with 403 and allows Pro users", async () => {
    const app = buildApp({
      config: loadEnv({
        NODE_ENV: "test",
        LOG_LEVEL: "silent",
        AI_FREE_DAILY_LIMIT: "2",
        AI_PRO_DAILY_LIMIT: "10"
      }),
      auth: TEST_AUTH,
      learning: makeRepository(),
      aiProvider: makeStubProvider()
    });
    try {
      const freeEnt = await app.inject({
        method: "GET",
        url: "/me/entitlements",
        headers: { authorization: "Bearer free" }
      });
      assert.equal(freeEnt.statusCode, 200);
      assert.equal(freeEnt.json().plan, "free");
      assert.equal(freeEnt.json().features.ai_code_review, false);
      assert.equal(freeEnt.json().aiQuota.dailyLimit, 2);
      assert.equal(freeEnt.json().billingAvailable, false);

      const freeAnalytics = await app.inject({
        method: "GET",
        url: "/me/analytics/detailed",
        headers: { authorization: "Bearer free" }
      });
      assert.equal(freeAnalytics.statusCode, 403);
      assert.equal(freeAnalytics.json().code, "PLAN_UPGRADE_REQUIRED");

      const freeRoadmap = await app.inject({
        method: "GET",
        url: "/me/roadmap/personalized",
        headers: { authorization: "Bearer free" }
      });
      assert.equal(freeRoadmap.statusCode, 403);

      const freeReview = await app.inject({
        method: "POST",
        url: "/ai/review",
        headers: { authorization: "Bearer free" },
        payload: { mode: "review", message: "Review my card" }
      });
      assert.equal(freeReview.statusCode, 403);

      const freeReviewViaChat = await app.inject({
        method: "POST",
        url: "/ai/chat",
        headers: { authorization: "Bearer free" },
        payload: { mode: "review", message: "Bypass review gate" }
      });
      assert.equal(freeReviewViaChat.statusCode, 403);

      const proAnalytics = await app.inject({
        method: "GET",
        url: "/me/analytics/detailed",
        headers: { authorization: "Bearer pro" }
      });
      assert.equal(proAnalytics.statusCode, 200);
      assert.equal(proAnalytics.json().totals.runs, 6);

      const proRoadmap = await app.inject({
        method: "GET",
        url: "/me/roadmap/personalized",
        headers: { authorization: "Bearer pro" }
      });
      assert.equal(proRoadmap.statusCode, 200);
      assert.ok(Array.isArray(proRoadmap.json().focusAreas));

      const proReview = await app.inject({
        method: "POST",
        url: "/ai/review",
        headers: { authorization: "Bearer pro" },
        payload: { mode: "review", message: "Review my card" }
      });
      assert.equal(proReview.statusCode, 200);
      assert.match(proReview.json().reply, /\[review\]/);

      // Advanced challenges: Free sees selected free previews only; Pro unlocks all.
      const freeAdv = await app.inject({
        method: "GET",
        url: "/me/challenges/advanced",
        headers: { authorization: "Bearer free" }
      });
      assert.equal(freeAdv.statusCode, 200);
      assert.equal(freeAdv.json().unlockedAll, false);
      assert.equal(freeAdv.json().challenges.length, 2);
      assert.ok(freeAdv.json().challenges.every((c: { previewFree: boolean }) => c.previewFree));

      const proAdv = await app.inject({
        method: "GET",
        url: "/me/challenges/advanced",
        headers: { authorization: "Bearer pro" }
      });
      assert.equal(proAdv.statusCode, 200);
      assert.equal(proAdv.json().unlockedAll, true);
      assert.equal(proAdv.json().challenges.length, 6);

      // Premium project-based learning: Free blocked with 403; Pro receives guided projects.
      const freeProjects = await app.inject({
        method: "GET",
        url: "/me/projects",
        headers: { authorization: "Bearer free" }
      });
      assert.equal(freeProjects.statusCode, 403);
      assert.equal(freeProjects.json().code, "PLAN_UPGRADE_REQUIRED");

      const proProjects = await app.inject({
        method: "GET",
        url: "/me/projects",
        headers: { authorization: "Bearer pro" }
      });
      assert.equal(proProjects.statusCode, 200);
      assert.equal(proProjects.json().projects.length, 3);

      // Self-service plan escalation remains disabled when BILLING_ENABLED is false.
      const selfUpgrade = await app.inject({
        method: "PATCH",
        url: "/me",
        headers: { authorization: "Bearer free" },
        payload: { plan: "pro" }
      });
      assert.equal(selfUpgrade.statusCode, 403);
      assert.equal(selfUpgrade.json().code, "SELF_UPGRADE_DISABLED");
    } finally {
      await app.close();
    }
  });
});

describe("AI Tutor backend integration and quotas", () => {
  it("reports unavailable honestly when no provider is configured", async () => {
    const app = buildApp({
      config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" }),
      auth: TEST_AUTH,
      learning: makeRepository()
    });
    try {
      const status = await app.inject({ method: "GET", url: "/ai/status" });
      assert.equal(status.statusCode, 200);
      assert.equal(status.json().configured, false);

      const chat = await app.inject({
        method: "POST",
        url: "/ai/chat",
        headers: { authorization: "Bearer free" },
        payload: { mode: "explain", message: "Explain flexbox" }
      });
      assert.equal(chat.statusCode, 503);
      assert.equal(chat.json().code, "ai_not_configured");
    } finally {
      await app.close();
    }
  });

  it("enforces daily AI quotas per plan and refunds quota when provider fails", async () => {
    const quotaStore = createAiQuotaStore({ now: () => new Date("2026-12-20T12:00:00.000Z") });
    const app = buildApp({
      config: loadEnv({
        NODE_ENV: "test",
        LOG_LEVEL: "silent",
        AI_FREE_DAILY_LIMIT: "1",
        AI_PRO_DAILY_LIMIT: "3"
      }),
      auth: TEST_AUTH,
      learning: makeRepository(),
      aiProvider: makeStubProvider(false),
      aiQuotaStore: quotaStore
    });
    try {
      const first = await app.inject({
        method: "POST",
        url: "/ai/chat",
        headers: { authorization: "Bearer free" },
        payload: { mode: "hint", message: "Help with header" }
      });
      assert.equal(first.statusCode, 200);
      assert.equal(first.json().quota.remainingToday, 0);

      const second = await app.inject({
        method: "POST",
        url: "/ai/chat",
        headers: { authorization: "Bearer free" },
        payload: { mode: "hint", message: "Another hint" }
      });
      assert.equal(second.statusCode, 429);
      assert.equal(second.json().code, "AI_QUOTA_EXCEEDED");
      assert.ok(Number(second.headers["retry-after"]) >= 1);
    } finally {
      await app.close();
    }

    const failingQuota = createAiQuotaStore({ now: () => new Date("2026-12-20T12:00:00.000Z") });
    const failApp = buildApp({
      config: loadEnv({
        NODE_ENV: "test",
        LOG_LEVEL: "silent",
        AI_FREE_DAILY_LIMIT: "1"
      }),
      auth: TEST_AUTH,
      learning: makeRepository(),
      aiProvider: makeStubProvider(true),
      aiQuotaStore: failingQuota
    });
    try {
      const failed = await failApp.inject({
        method: "POST",
        url: "/ai/chat",
        headers: { authorization: "Bearer free" },
        payload: { mode: "debug", message: "Why does this fail?" }
      });
      assert.equal(failed.statusCode, 500);
      assert.equal((await failingQuota.snapshot(FREE_USER_ID, 1)).remainingToday, 1);
    } finally {
      await failApp.close();
    }
  });
});

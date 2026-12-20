import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getTableConfig } from "drizzle-orm/pg-core";
import {
  createEmptyUserProgress,
  type EditorFiles,
  type Plan,
  type RecordRunRequest,
  type User
} from "@codecraft/shared";
import { aiUsage, profiles, projectProgress, type AppDatabase } from "../src/db/index.js";
import { createAiQuotaStore, createPostgresAiQuotaStore } from "../src/ai/index.js";
import { adminSetUserPlan, parseAdminSetPlanArgs } from "../src/admin/set-plan.js";
import { buildApp } from "../src/app.js";
import { AuthError, type AuthService, type AuthenticatedUser } from "../src/auth/index.js";
import { loadEnv } from "../src/config/env.js";
import type { LearningRepository, LearningSnapshot } from "../src/learning/index.js";

const FREE_USER_ID = "11111111-1111-4111-8111-111111111111";
const PRO_USER_ID = "22222222-2222-4222-8222-222222222222";
const PRO_USER_2_ID = "33333333-3333-4333-8333-333333333333";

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

const TEST_AUTH: AuthService = {
  isConfigured: true,
  jwksUrl: null,
  issuer: null,
  audience: "authenticated",
  async authenticate(header) {
    if (header === "Bearer free") return makeAuthUser(FREE_USER_ID, "free@example.com");
    if (header === "Bearer pro") return makeAuthUser(PRO_USER_ID, "pro@example.com");
    if (header === "Bearer pro2") return makeAuthUser(PRO_USER_2_ID, "pro2@example.com");
    throw new AuthError("invalid_token", "Invalid token.");
  }
};

function makeRepositoryWithProjects(): LearningRepository {
  const users = new Map<string, User>([
    [
      FREE_USER_ID,
      {
        id: FREE_USER_ID,
        name: "free",
        email: "free@example.com",
        plan: "free",
        createdAt: "2026-12-01T00:00:00.000Z",
        isGuest: false,
        progress: createEmptyUserProgress()
      }
    ],
    [
      PRO_USER_ID,
      {
        id: PRO_USER_ID,
        name: "pro",
        email: "pro@example.com",
        plan: "pro",
        createdAt: "2026-12-01T00:00:00.000Z",
        isGuest: false,
        progress: createEmptyUserProgress()
      }
    ],
    [
      PRO_USER_2_ID,
      {
        id: PRO_USER_2_ID,
        name: "pro2",
        email: "pro2@example.com",
        plan: "pro",
        createdAt: "2026-12-01T00:00:00.000Z",
        isGuest: false,
        progress: createEmptyUserProgress()
      }
    ]
  ]);
  const drafts = new Map<string, Record<string, EditorFiles>>();
  const projectSteps = new Map<string, Record<string, boolean>>();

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
    },
    async getProjectProgress(caller) {
      return structuredClone(projectSteps.get(caller.id) ?? {});
    },
    async setProjectStep(caller, projectId, stepId, completed) {
      const map = projectSteps.get(caller.id) ?? {};
      if (completed) {
        map[stepId] = true;
      } else {
        delete map[stepId];
      }
      projectSteps.set(caller.id, map);
      return { projectId, stepId, completed, updatedAt: "2026-12-20T12:00:00.000Z" };
    }
  };
}

describe("Schema for ai_usage and project_progress", () => {
  it("defines unique indexes, checks, and RLS on ai_usage", () => {
    const cfg = getTableConfig(aiUsage);
    assert.equal(cfg.name, "ai_usage");
    assert.ok(cfg.indexes.some((idx) => idx.config.name === "ai_usage_user_date_idx"));
    assert.ok(cfg.checks.some((chk) => chk.name === "ai_usage_count_non_negative_check"));
    assert.ok(cfg.enableRLS);
  });

  it("defines unique indexes, checks, and RLS on project_progress", () => {
    const cfg = getTableConfig(projectProgress);
    assert.equal(cfg.name, "project_progress");
    assert.ok(
      cfg.indexes.some((idx) => idx.config.name === "project_progress_user_project_step_idx")
    );
    assert.ok(cfg.checks.some((chk) => chk.name === "project_progress_project_id_check"));
    assert.ok(cfg.checks.some((chk) => chk.name === "project_progress_step_id_check"));
    assert.ok(cfg.enableRLS);
  });

  it("keeps profiles read-only for authenticated PostgREST clients so plan cannot self-escalate", () => {
    const cfg = getTableConfig(profiles);
    assert.ok(cfg.enableRLS);
    assert.ok(cfg.policies.some((policy) => policy.name === "profiles_select_own"));
    assert.ok(
      !cfg.policies.some((policy) => policy.for === "update" || policy.name === "profiles_update_own")
    );
  });
});

describe("Atomic AI quota persistence", () => {
  it("prevents concurrent consume calls from exceeding the daily limit", async () => {
    const store = createAiQuotaStore({ now: () => new Date("2026-12-20T12:00:00.000Z") });
    const results = await Promise.all(
      Array.from({ length: 12 }, () => store.consume(FREE_USER_ID, 5))
    );
    const allowedCount = results.filter((r) => r.allowed).length;
    const deniedCount = results.filter((r) => !r.allowed).length;
    assert.equal(allowedCount, 5);
    assert.equal(deniedCount, 7);
    assert.equal((await store.snapshot(FREE_USER_ID, 5)).remainingToday, 0);
  });

  it("refunds the exact UTC date bucket safely even after midnight rollover", async () => {
    let clock = new Date("2026-12-20T23:59:59.000Z");
    const store = createAiQuotaStore({ now: () => clock });
    const consumed = await store.consume(FREE_USER_ID, 1);
    assert.equal(consumed.allowed, true);
    assert.equal(consumed.quota.dateUtc, "2026-12-20");

    // Simulate request finishing just after midnight UTC.
    clock = new Date("2026-12-21T00:00:02.000Z");
    await store.refund(FREE_USER_ID, consumed.quota.dateUtc);

    clock = new Date("2026-12-20T23:59:59.000Z");
    assert.equal((await store.snapshot(FREE_USER_ID, 1)).remainingToday, 1);
  });

  it("executes conditional atomic upsert and refund against the Drizzle DB contract", async () => {
    let storedCount = 0;
    let refundCalled = false;

    const fakeDb = {
      insert() {
        return {
          values() {
            return {
              onConflictDoUpdate() {
                return {
                  async returning() {
                    if (storedCount < 2) {
                      storedCount += 1;
                      return [{ usedCount: storedCount }];
                    }
                    return [];
                  }
                };
              }
            };
          }
        };
      },
      select() {
        return {
          from() {
            return {
              where() {
                return {
                  async limit() {
                    return storedCount === 0 ? [] : [{ usedCount: storedCount }];
                  }
                };
              }
            };
          }
        };
      },
      update() {
        return {
          set() {
            return {
              async where() {
                refundCalled = true;
                storedCount = Math.max(0, storedCount - 1);
              }
            };
          }
        };
      }
    } as unknown as AppDatabase;

    const pgStore = createPostgresAiQuotaStore({
      getDb: () => fakeDb,
      now: () => new Date("2026-12-20T12:00:00.000Z")
    });

    const r1 = await pgStore.consume(FREE_USER_ID, 2);
    const r2 = await pgStore.consume(FREE_USER_ID, 2);
    const r3 = await pgStore.consume(FREE_USER_ID, 2);
    assert.equal(r1.allowed, true);
    assert.equal(r1.quota.usedToday, 1);
    assert.equal(r2.allowed, true);
    assert.equal(r2.quota.remainingToday, 0);
    assert.equal(r3.allowed, false);
    assert.equal(r3.quota.usedToday, 2);

    await pgStore.refund(FREE_USER_ID, r2.quota.dateUtc);
    assert.equal(refundCalled, true);
    assert.equal((await pgStore.snapshot(FREE_USER_ID, 2)).remainingToday, 1);

    const zeroLimit = await pgStore.consume(FREE_USER_ID, 0);
    assert.equal(zeroLimit.allowed, false);
    assert.equal(zeroLimit.quota.dailyLimit, 0);
  });
});

describe("Server-side project checklist persistence", () => {
  it("enforces auth, Pro entitlement, catalog validation, and cross-user isolation", async () => {
    const app = buildApp({
      config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" }),
      auth: TEST_AUTH,
      learning: makeRepositoryWithProjects()
    });
    try {
      // Unauthenticated blocked
      const unauth = await app.inject({
        method: "PUT",
        url: "/me/projects/proj-design-system/steps/ds-1",
        payload: { completed: true }
      });
      assert.equal(unauth.statusCode, 401);

      // Free user blocked with 403
      const freePut = await app.inject({
        method: "PUT",
        url: "/me/projects/proj-design-system/steps/ds-1",
        headers: { authorization: "Bearer free" },
        payload: { completed: true }
      });
      assert.equal(freePut.statusCode, 403);
      assert.equal(freePut.json().code, "PLAN_UPGRADE_REQUIRED");

      // Invalid project/step rejected with 404
      const unknownStep = await app.inject({
        method: "PUT",
        url: "/me/projects/proj-design-system/steps/not-real",
        headers: { authorization: "Bearer pro" },
        payload: { completed: true }
      });
      assert.equal(unknownStep.statusCode, 404);

      // Pro user persists milestone and reads it back
      const save = await app.inject({
        method: "PUT",
        url: "/me/projects/proj-design-system/steps/ds-1",
        headers: { authorization: "Bearer pro" },
        payload: { completed: true }
      });
      assert.equal(save.statusCode, 200);
      assert.equal(save.json().completed, true);

      const proRead = await app.inject({
        method: "GET",
        url: "/me/projects",
        headers: { authorization: "Bearer pro" }
      });
      assert.equal(proRead.statusCode, 200);
      assert.deepEqual(proRead.json().progress, { "ds-1": true });

      // Second Pro user cannot see the first user's milestones
      const pro2Read = await app.inject({
        method: "GET",
        url: "/me/projects",
        headers: { authorization: "Bearer pro2" }
      });
      assert.equal(pro2Read.statusCode, 200);
      assert.deepEqual(pro2Read.json().progress, {});
    } finally {
      await app.close();
    }
  });
});

describe("Admin-only plan management CLI helpers", () => {
  it("parses valid email and UUID targets and rejects invalid inputs", () => {
    assert.deepEqual(parseAdminSetPlanArgs(["Learner@Example.com", "pro"]), {
      target: "learner@example.com",
      targetType: "email",
      plan: "pro"
    });
    assert.deepEqual(
      parseAdminSetPlanArgs([FREE_USER_ID.toUpperCase(), "free"]),
      {
        target: FREE_USER_ID,
        targetType: "id",
        plan: "free"
      }
    );
    assert.throws(() => parseAdminSetPlanArgs(["not-an-email", "pro"]), /Invalid user target/);
    assert.throws(() => parseAdminSetPlanArgs(["a@b.com", "enterprise"]), /Usage:/);
  });

  it("updates the matched profile's plan and fails clearly when missing", async () => {
    let storedPlan: Plan = "free";
    let shouldFind = true;

    const fakeDb = {
      select() {
        return {
          from() {
            return {
              where() {
                return {
                  async limit() {
                    return shouldFind
                      ? [{ id: FREE_USER_ID, email: "free@example.com", plan: storedPlan }]
                      : [];
                  }
                };
              }
            };
          }
        };
      },
      update() {
        return {
          set(values: { plan: Plan }) {
            storedPlan = values.plan;
            return {
              async where() {
                return undefined;
              }
            };
          }
        };
      }
    } as unknown as AppDatabase;

    const promoted = await adminSetUserPlan(fakeDb, {
      target: "free@example.com",
      targetType: "email",
      plan: "pro"
    });
    assert.equal(promoted.previousPlan, "free");
    assert.equal(promoted.plan, "pro");
    assert.equal(storedPlan, "pro");

    shouldFind = false;
    await assert.rejects(
      () =>
        adminSetUserPlan(fakeDb, {
          target: "missing@example.com",
          targetType: "email",
          plan: "pro"
        }),
      /No profile found/
    );
  });
});

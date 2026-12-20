import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  ADVANCED_CHALLENGE_CATALOG,
  PREMIUM_PROJECT_CATALOG,
  buildPlanEntitlements,
  hasFeatureEntitlement,
  type AdvancedChallengesResponse,
  type DetailedAnalyticsResponse,
  type EntitlementsResponse,
  type PersonalizedRoadmapResponse,
  type PremiumProjectsResponse
} from "@codecraft/shared";
import type { AuthenticatedUser } from "../auth/index.js";
import type { AiQuotaStore } from "../ai/quota.js";
import type { EnvConfig } from "../config/env.js";
import { ApiError } from "../errors/index.js";
import { createLearningRepository } from "../learning/repository.js";
import type { LearningRepository } from "../learning/types.js";
import {
  createRateLimiter,
  createRateLimitPreHandler,
  type RateLimiter
} from "../security/index.js";
import {
  challengeIdSchema,
  projectStepParamsSchema,
  recordRunBodySchema,
  saveDraftBodySchema,
  setTimeSpentBodySchema,
  updatePlanBodySchema,
  updateProjectStepBodySchema
} from "../validation/index.js";

export interface MeRouteOptions {
  /** Override the persistence layer (tests inject an in-memory repository). */
  repository?: LearningRepository;
  /** Shared AI quota store so `/me/entitlements` reports live usage. */
  quotaStore?: AiQuotaStore;
  /** Runtime configuration for entitlement limits and billing lock. */
  config?: EnvConfig;
  /** Optional per-user write rate limiter override (for tests). */
  writeLimiter?: RateLimiter;
}

const challengeParamsSchema = z.object({ challengeId: challengeIdSchema });

function requireUser(request: FastifyRequest): AuthenticatedUser {
  if (!request.auth) {
    throw ApiError.unauthorized();
  }
  return request.auth;
}

function buildDetailedAnalytics(
  plan: "free" | "pro",
  progress: {
    runs: number;
    seconds: number;
    streakBest: number;
    solved: Record<string, number>;
    completed: Record<string, string>;
    activity: Record<string, number>;
  }
): DetailedAnalyticsResponse {
  const activeDates = Object.keys(progress.activity).filter(
    (date) => (progress.activity[date] ?? 0) > 0
  );
  const activeDays = activeDates.length;
  const totalActivityRuns = activeDates.reduce(
    (sum, date) => sum + (progress.activity[date] ?? 0),
    0
  );

  const today = new Date();
  const activityLast30Days: Array<{ date: string; count: number }> = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    activityLast30Days.push({ date: key, count: progress.activity[key] ?? 0 });
  }

  const challengeAccuracy = Object.entries(progress.solved)
    .map(([challengeId, passed]) => ({
      challengeId,
      passed,
      completedAt: progress.completed[challengeId] ?? null
    }))
    .sort((a, b) => a.challengeId.localeCompare(b.challengeId));

  return {
    plan,
    totals: {
      runs: progress.runs,
      seconds: progress.seconds,
      solvedChallenges: Object.keys(progress.solved).length,
      completedChallenges: Object.keys(progress.completed).length,
      streakBest: progress.streakBest,
      activeDays,
      averageRunsPerActiveDay:
        activeDays === 0 ? 0 : Math.round((totalActivityRuns / activeDays) * 10) / 10
    },
    activityLast30Days,
    challengeAccuracy
  };
}

function buildPersonalizedRoadmap(
  plan: "free" | "pro",
  progress: {
    runs: number;
    seconds: number;
    solved: Record<string, number>;
    completed: Record<string, string>;
    activity: Record<string, number>;
  }
): PersonalizedRoadmapResponse {
  const completedIds = new Set(Object.keys(progress.completed));
  const inProgressIds = Object.keys(progress.solved).filter((id) => !completedIds.has(id));
  const focusAreas: PersonalizedRoadmapResponse["focusAreas"] = [];

  if (inProgressIds.length > 0) {
    focusAreas.push({
      id: "finish-in-progress",
      title: `Finish ${inProgressIds.length} started challenge${inProgressIds.length === 1 ? "" : "s"}`,
      reason: `You already have partial assertion progress on ${inProgressIds.slice(0, 3).join(", ")}.`,
      priority: "high"
    });
  } else {
    focusAreas.push({
      id: "start-next-module",
      title: "Advance to the next curriculum challenge",
      reason: "No partially solved challenges remain—keep your momentum moving forward.",
      priority: "high"
    });
  }

  if (progress.runs < 5) {
    focusAreas.push({
      id: "build-run-habit",
      title: "Run tests earlier while coding",
      reason: "Short edit-run cycles catch layout and syntax mismatches faster.",
      priority: "medium"
    });
  }

  if (Object.keys(progress.activity).length < 3) {
    focusAreas.push({
      id: "establish-streak",
      title: "Aim for three active sessions this week",
      reason: "Consistent 15-minute practice blocks outperform long infrequent sessions.",
      priority: "medium"
    });
  } else {
    focusAreas.push({
      id: "deepen-review",
      title: "Use AI Code Review on completed labs",
      reason: "Refactor passing HTML, CSS, and JS solutions for semantics and maintainability.",
      priority: "low"
    });
  }

  return {
    plan,
    generatedAt: new Date().toISOString(),
    focusAreas,
    statsSummary: {
      completedChallenges: completedIds.size,
      totalRuns: progress.runs,
      practiceHours: Math.round((progress.seconds / 3600) * 10) / 10
    }
  };
}

/**
 * Authenticated learning-data and entitlement routes.
 *
 * Every handler obtains the user id exclusively from `request.auth`, which is
 * populated by the JWT middleware from a cryptographically verified token.
 * No route accepts a user id in its path, query, or body.
 */
export function registerMeRoutes(
  app: FastifyInstance,
  options: MeRouteOptions = {}
): void {
  const repository = options.repository ?? createLearningRepository();
  const billingEnabled = options.config?.BILLING_ENABLED ?? false;
  const limits = {
    freeDailyLimit: options.config?.AI_FREE_DAILY_LIMIT,
    proDailyLimit: options.config?.AI_PRO_DAILY_LIMIT
  };
  const writeLimiter =
    options.writeLimiter ?? createRateLimiter({ max: 60, windowMs: 60_000 });
  const userWriteGuard = createRateLimitPreHandler(
    writeLimiter,
    (request) => `write:${request.auth?.id ?? request.ip}`,
    "Too many account updates. Please wait a moment and retry."
  );

  app.get(
    "/me",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      return reply.header("Cache-Control", "private, no-store").send(snapshot);
    }
  );

  app.get(
    "/me/entitlements",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      const entitlements = buildPlanEntitlements(snapshot.user.plan, limits);
      const now = new Date();
      const quota = options.quotaStore
        ? await options.quotaStore.snapshot(user.id, entitlements.aiDailyLimit)
        : {
            dateUtc: now.toISOString().slice(0, 10),
            usedToday: 0,
            dailyLimit: entitlements.aiDailyLimit,
            remainingToday: entitlements.aiDailyLimit,
            resetsAt: new Date(
              Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
            ).toISOString()
          };

      const payload: EntitlementsResponse = {
        ...entitlements,
        aiQuota: quota,
        billingAvailable: billingEnabled
      };
      return reply.header("Cache-Control", "private, no-store").send(payload);
    }
  );

  app.get(
    "/me/analytics/detailed",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      const entitlements = buildPlanEntitlements(snapshot.user.plan, limits);
      if (!hasFeatureEntitlement(entitlements, "detailed_analytics")) {
        throw new ApiError(
          403,
          "PLAN_UPGRADE_REQUIRED",
          "Detailed analytics require a Pro plan.",
          { feature: "detailed_analytics", plan: entitlements.plan }
        );
      }
      return reply
        .header("Cache-Control", "private, no-store")
        .send(buildDetailedAnalytics(snapshot.user.plan, snapshot.user.progress));
    }
  );

  app.get(
    "/me/roadmap/personalized",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      const entitlements = buildPlanEntitlements(snapshot.user.plan, limits);
      if (!hasFeatureEntitlement(entitlements, "personalized_roadmap")) {
        throw new ApiError(
          403,
          "PLAN_UPGRADE_REQUIRED",
          "Personalized roadmap recommendations require a Pro plan.",
          { feature: "personalized_roadmap", plan: entitlements.plan }
        );
      }
      return reply
        .header("Cache-Control", "private, no-store")
        .send(buildPersonalizedRoadmap(snapshot.user.plan, snapshot.user.progress));
    }
  );

  app.get(
    "/me/challenges/advanced",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      const entitlements = buildPlanEntitlements(snapshot.user.plan, limits);
      const unlockedAll = hasFeatureEntitlement(entitlements, "advanced_challenges");
      const payload: AdvancedChallengesResponse = {
        plan: entitlements.plan,
        unlockedAll,
        challenges: unlockedAll
          ? [...ADVANCED_CHALLENGE_CATALOG]
          : ADVANCED_CHALLENGE_CATALOG.filter((item) => item.previewFree)
      };
      return reply.header("Cache-Control", "private, no-store").send(payload);
    }
  );

  app.get(
    "/me/projects",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      const entitlements = buildPlanEntitlements(snapshot.user.plan, limits);
      if (!hasFeatureEntitlement(entitlements, "premium_projects")) {
        throw new ApiError(
          403,
          "PLAN_UPGRADE_REQUIRED",
          "Premium project-based learning requires a Pro plan.",
          { feature: "premium_projects", plan: entitlements.plan }
        );
      }
      const progress = repository.getProjectProgress
        ? await repository.getProjectProgress(user)
        : {};
      const payload: PremiumProjectsResponse = {
        plan: entitlements.plan,
        projects: [...PREMIUM_PROJECT_CATALOG],
        progress
      };
      return reply.header("Cache-Control", "private, no-store").send(payload);
    }
  );

  app.put<{
    Params: z.infer<typeof projectStepParamsSchema>;
    Body: z.infer<typeof updateProjectStepBodySchema>;
  }>(
    "/me/projects/:projectId/steps/:stepId",
    {
      preHandler: [app.authenticate, userWriteGuard],
      schema: {
        params: projectStepParamsSchema,
        body: updateProjectStepBodySchema
      }
    },
    async (request, reply) => {
      const user = requireUser(request);
      const snapshot = await repository.getSnapshot(user);
      const entitlements = buildPlanEntitlements(snapshot.user.plan, limits);
      if (!hasFeatureEntitlement(entitlements, "premium_projects")) {
        throw new ApiError(
          403,
          "PLAN_UPGRADE_REQUIRED",
          "Premium project-based learning requires a Pro plan.",
          { feature: "premium_projects", plan: entitlements.plan }
        );
      }

      const { projectId, stepId } = request.params;
      const project = PREMIUM_PROJECT_CATALOG.find((item) => item.id === projectId);
      const step = project?.steps.find((item) => item.id === stepId);
      if (!project || !step) {
        throw new ApiError(404, "NOT_FOUND", "Project milestone not found.");
      }

      if (!repository.setProjectStep) {
        throw ApiError.serviceUnavailable(
          "Project progress persistence is not available.",
          "database_unavailable"
        );
      }

      const saved = await repository.setProjectStep(
        user,
        projectId,
        stepId,
        request.body.completed
      );
      return reply.header("Cache-Control", "private, no-store").send(saved);
    }
  );

  app.patch<{ Body: z.infer<typeof updatePlanBodySchema> }>(
    "/me",
    {
      preHandler: [app.authenticate, userWriteGuard],
      schema: { body: updatePlanBodySchema }
    },
    async (request, reply) => {
      const user = requireUser(request);
      // Never permit self-service plan escalation while payment billing is not active.
      if (!billingEnabled) {
        throw new ApiError(
          403,
          "SELF_UPGRADE_DISABLED",
          "Self-service plan changes are disabled because payment processing is not configured."
        );
      }
      const plan = await repository.updatePlan(user, request.body.plan);
      return reply.header("Cache-Control", "private, no-store").send({ plan });
    }
  );

  app.put<{ Body: z.infer<typeof setTimeSpentBodySchema> }>(
    "/me/time",
    {
      preHandler: [app.authenticate, userWriteGuard],
      schema: { body: setTimeSpentBodySchema }
    },
    async (request, reply) => {
      const user = requireUser(request);
      const seconds = await repository.setTimeSpent(user, request.body.seconds);
      return reply.header("Cache-Control", "private, no-store").send({ seconds });
    }
  );

  app.post<{ Body: z.infer<typeof recordRunBodySchema> }>(
    "/me/runs",
    {
      preHandler: [app.authenticate, userWriteGuard],
      schema: { body: recordRunBodySchema }
    },
    async (request, reply) => {
      const user = requireUser(request);
      const body = request.body;
      const progress = await repository.recordRun(user, {
        runId: body.runId,
        challengeId: body.challengeId,
        passed: body.passed,
        total: body.total,
        durationMs: body.durationMs ?? null,
        activityDate: body.activityDate
      });
      return reply.header("Cache-Control", "private, no-store").send({ progress });
    }
  );

  app.put<{
    Params: { challengeId: string };
    Body: z.infer<typeof saveDraftBodySchema>;
  }>(
    "/me/drafts/:challengeId",
    {
      preHandler: [app.authenticate, userWriteGuard],
      schema: {
        params: challengeParamsSchema,
        body: saveDraftBodySchema
      }
    },
    async (request, reply) => {
      const user = requireUser(request);
      const draft = await repository.saveDraft(
        user,
        request.params.challengeId,
        request.body.files
      );
      return reply.header("Cache-Control", "private, no-store").send({ draft });
    }
  );

  app.delete<{ Params: { challengeId: string } }>(
    "/me/drafts/:challengeId",
    {
      preHandler: [app.authenticate, userWriteGuard],
      schema: { params: challengeParamsSchema }
    },
    async (request, reply) => {
      const user = requireUser(request);
      await repository.deleteDraft(user, request.params.challengeId);
      return reply.header("Cache-Control", "private, no-store").status(204).send();
    }
  );
}

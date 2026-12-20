import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import {
  buildPlanEntitlements,
  hasFeatureEntitlement,
  type AiTutorRequest
} from "@codecraft/shared";
import type { AuthenticatedUser } from "../auth/index.js";
import type { EnvConfig } from "../config/env.js";
import { ApiError } from "../errors/index.js";
import type { LearningRepository } from "../learning/types.js";
import {
  createRateLimiter,
  createRateLimitPreHandler,
  type RateLimiter
} from "../security/index.js";
import {
  createAiProviderFromConfig,
  createAiQuotaStore,
  type AiProvider,
  type AiQuotaStore
} from "../ai/index.js";
import { aiTutorBodySchema } from "../validation/index.js";

export interface AiRouteOptions {
  readonly config: EnvConfig;
  readonly repository: LearningRepository;
  readonly provider?: AiProvider;
  readonly quotaStore?: AiQuotaStore;
  readonly burstLimiter?: RateLimiter;
}

function requireUser(request: FastifyRequest): AuthenticatedUser {
  if (!request.auth) {
    throw ApiError.unauthorized();
  }
  return request.auth;
}

/**
 * Backend-proxied AI Tutor endpoints.
 *
 * Provider API keys live strictly on the server. Every completion endpoint
 * verifies the JWT, applies per-user burst rate limiting, enforces Free vs Pro
 * feature entitlements from the persisted `profiles.plan`, and enforces the
 * caller's daily AI quota before calling the upstream provider.
 */
export function registerAiRoutes(
  app: FastifyInstance,
  options: AiRouteOptions
): void {
  const provider = options.provider ?? createAiProviderFromConfig(options.config);
  const quotaStore = options.quotaStore ?? createAiQuotaStore();
  const burstLimiter =
    options.burstLimiter ??
    createRateLimiter({
      max: options.config.AI_RATE_LIMIT_PER_MINUTE,
      windowMs: 60_000
    });
  const aiBurstGuard = createRateLimitPreHandler(
    burstLimiter,
    (request) => `ai:${request.auth?.id ?? request.ip}`,
    "Too many AI tutor requests. Please wait a moment before trying again."
  );

  const limits = {
    freeDailyLimit: options.config.AI_FREE_DAILY_LIMIT,
    proDailyLimit: options.config.AI_PRO_DAILY_LIMIT
  };

  app.get("/ai/status", async (_request, reply) => {
    return reply.header("Cache-Control", "no-store").send(provider.status());
  });

  async function handleAiRequest(
    request: FastifyRequest<{ Body: z.infer<typeof aiTutorBodySchema> }>,
    reply: import("fastify").FastifyReply,
    forcedMode?: "review"
  ) {
    const user = requireUser(request);
    const body = request.body;
    const mode = forcedMode ?? body.mode;
    const snapshot = await options.repository.getSnapshot(user);
    const entitlements = buildPlanEntitlements(snapshot.user.plan, limits);

    if (mode === "review" && !hasFeatureEntitlement(entitlements, "ai_code_review")) {
      throw new ApiError(
        403,
        "PLAN_UPGRADE_REQUIRED",
        "Advanced AI code review requires a Pro plan.",
        { feature: "ai_code_review", plan: entitlements.plan }
      );
    }

    const aiStatus = provider.status();
    if (!aiStatus.configured) {
      throw ApiError.serviceUnavailable(
        aiStatus.reason ?? "AI tutor is not configured on this server.",
        "ai_not_configured"
      );
    }

    const consumed = await quotaStore.consume(user.id, entitlements.aiDailyLimit);
    if (!consumed.allowed) {
      const retrySeconds = Math.max(
        1,
        Math.ceil((Date.parse(consumed.quota.resetsAt) - Date.now()) / 1000)
      );
      reply.header("Retry-After", String(retrySeconds));
      throw new ApiError(
        429,
        "AI_QUOTA_EXCEEDED",
        `Daily AI tutor limit reached (${consumed.quota.dailyLimit}/${consumed.quota.dailyLimit}). Quota resets at midnight UTC.`,
        { quota: consumed.quota, plan: entitlements.plan }
      );
    }

    const aiPayload: AiTutorRequest = {
      mode,
      message: body.message,
      history: body.history,
      context: body.context
    };

    try {
      const result = await provider.complete(aiPayload);
      return reply.header("Cache-Control", "private, no-store").send({
        reply: result.reply,
        mode,
        provider: result.provider,
        model: result.model,
        quota: consumed.quota
      });
    } catch (error) {
      // Do not burn the caller's daily quota when the upstream provider fails.
      // Pass the consumed UTC date so requests crossing midnight refund the exact bucket.
      try {
        await quotaStore.refund(user.id, consumed.quota.dateUtc);
      } catch (refundError) {
        request.log.warn(
          {
            code: refundError instanceof ApiError ? refundError.code : "refund_failed",
            mode
          },
          "Failed to refund AI Tutor quota after upstream error"
        );
      }

      if (error instanceof ApiError) {
        const details = error.details as { retryAfterSeconds?: unknown } | undefined;
        if (
          error.statusCode === 429 &&
          typeof details?.retryAfterSeconds === "number" &&
          Number.isFinite(details.retryAfterSeconds) &&
          details.retryAfterSeconds > 0
        ) {
          reply.header("Retry-After", String(Math.ceil(details.retryAfterSeconds)));
        }
        request.log.warn(
          {
            code: error.code,
            statusCode: error.statusCode,
            mode,
            model: aiStatus.model
          },
          "AI Tutor upstream request failed"
        );
      }

      throw error;
    }
  }

  app.post<{ Body: z.infer<typeof aiTutorBodySchema> }>(
    "/ai/chat",
    {
      preHandler: [app.authenticate, aiBurstGuard],
      schema: { body: aiTutorBodySchema }
    },
    async (request, reply) => handleAiRequest(request, reply)
  );

  app.post<{ Body: z.infer<typeof aiTutorBodySchema> }>(
    "/ai/review",
    {
      preHandler: [app.authenticate, aiBurstGuard],
      schema: { body: aiTutorBodySchema }
    },
    async (request, reply) => handleAiRequest(request, reply, "review")
  );
}

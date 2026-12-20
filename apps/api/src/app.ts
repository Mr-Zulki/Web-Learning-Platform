import fastify, { FastifyInstance, FastifyServerOptions } from "fastify";
import {
  createAiQuotaStore,
  createPostgresAiQuotaStore,
  type AiProvider,
  type AiQuotaStore
} from "./ai/index.js";
import { createAuthService, registerAuth, type AuthService } from "./auth/index.js";
import { env, type EnvConfig } from "./config/env.js";
import { isDbInitialized, closeDb } from "./db/index.js";
import { registerErrorHandler } from "./errors/index.js";
import { createLearningRepository } from "./learning/repository.js";
import type { LearningRepository } from "./learning/types.js";
import { registerAiRoutes } from "./routes/ai.js";
import { registerHealthRoutes, type HealthRouteOptions } from "./routes/health.js";
import { registerMeRoutes } from "./routes/me.js";
import {
  applyRateLimitHeaders,
  createRateLimiter,
  registerSecurityHeaders,
  type RateLimiter
} from "./security/index.js";
import { ApiError } from "./errors/api-error.js";
import { registerValidation } from "./validation/index.js";

export interface BuildAppOptions extends FastifyServerOptions {
  config?: EnvConfig;
  /** Override the JWT verifier (tests inject a verifier backed by a local JWKS). */
  auth?: AuthService;
  /** Override the database health probe (tests inject a stub checker). */
  health?: HealthRouteOptions;
  /** Override the learning-data persistence layer (tests inject a fake). */
  learning?: LearningRepository;
  /** Override the AI Tutor provider (tests inject a deterministic stub). */
  aiProvider?: AiProvider;
  /** Override the daily AI quota store (tests inject a deterministic clock/store). */
  aiQuotaStore?: AiQuotaStore;
  /** Override the global per-IP rate limiter (tests inject tight limits). */
  rateLimiter?: RateLimiter;
}

/**
 * Build the JWT verifier from environment configuration.
 *
 * Verification is JWKS/signature based; no shared JWT secret is read.
 */
export function createAuthServiceFromConfig(config: EnvConfig): AuthService {
  return createAuthService({
    supabaseUrl: config.SUPABASE_URL,
    jwksUrl: config.SUPABASE_JWKS_URL,
    issuer: config.SUPABASE_JWT_ISSUER,
    audience: config.SUPABASE_JWT_AUDIENCE
  });
}

/**
 * Build and configure the Fastify application instance.
 *
 * Factory pattern decouples application instantiation from network listen,
 * enabling lightweight integration testing via Fastify's `.inject()` and `.ready()`.
 */
export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const {
    config: configOption,
    auth: authOption,
    health: healthOption,
    learning: learningOption,
    aiProvider: aiProviderOption,
    aiQuotaStore: aiQuotaStoreOption,
    rateLimiter: rateLimiterOption,
    ...fastifyOptions
  } = options;
  const appConfig = configOption ?? env;
  const authService = authOption ?? createAuthServiceFromConfig(appConfig);
  const repository = learningOption ?? createLearningRepository();
  const quotaStore =
    aiQuotaStoreOption ??
    (appConfig.DATABASE_URL ? createPostgresAiQuotaStore() : createAiQuotaStore());
  const globalLimiter =
    rateLimiterOption ??
    createRateLimiter({
      max: appConfig.RATE_LIMIT_MAX_REQUESTS,
      windowMs: appConfig.RATE_LIMIT_WINDOW_MS
    });

  const defaultLoggerOptions = {
    level: appConfig.LOG_LEVEL,
    redact: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.headers['set-cookie']",
      "req.headers['x-api-key']",
      "req.headers['x-supabase-auth-token']",
      "*.password",
      "*.secret",
      "*.token",
      "*.apiKey",
      "*.groqApiKey",
      "*.GROQ_API_KEY"
    ],
    serializers: {
      req(request: { method: string; url: string; hostname: string; remoteAddress?: string }) {
        return {
          method: request.method,
          url: request.url,
          hostname: request.hostname,
          remoteAddress: request.remoteAddress
        };
      }
    }
  };

  const app = fastify({
    logger: fastifyOptions.logger !== undefined ? fastifyOptions.logger : defaultLoggerOptions,
    trustProxy: appConfig.TRUST_PROXY,
    bodyLimit: 1_048_576,
    ...fastifyOptions
  });

  // Security headers on every API response.
  registerSecurityHeaders(app, { production: appConfig.NODE_ENV === "production" });

  // Global per-IP rate limiting (skips public health probes).
  app.addHook("onRequest", async (request, reply) => {
    const pathname = request.url.split("?")[0];
    if (pathname === "/health" || pathname === "/health/config") {
      return;
    }
    const result = globalLimiter.consume(`ip:${request.ip}`);
    applyRateLimitHeaders(reply, result);
    if (!result.allowed) {
      throw ApiError.tooManyRequests(
        "Too many requests from this IP address. Please try again shortly."
      );
    }
  });

  // Zod request validation (body, querystring, params) and the standard error
  // contract shared by every route. Registered before any route is added.
  registerValidation(app);
  registerErrorHandler(app);

  // JWT verification middleware (`app.authenticate`) and routes.
  registerAuth(app, authService);
  registerHealthRoutes(app, { ...healthOption, config: healthOption?.config ?? appConfig });
  registerMeRoutes(app, {
    repository,
    quotaStore,
    config: appConfig
  });
  registerAiRoutes(app, {
    config: appConfig,
    repository,
    provider: aiProviderOption,
    quotaStore
  });

  // Ensure database pool cleanup on application close if initialized
  app.addHook("onClose", async () => {
    if (isDbInitialized()) {
      await closeDb();
    }
  });

  return app;
}

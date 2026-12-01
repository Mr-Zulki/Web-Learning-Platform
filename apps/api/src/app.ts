import fastify, { FastifyInstance, FastifyServerOptions } from "fastify";
import { createAuthService, registerAuth, type AuthService } from "./auth/index.js";
import { env, type EnvConfig } from "./config/env.js";
import { isDbInitialized, closeDb } from "./db/index.js";
import { registerErrorHandler } from "./errors/index.js";
import { registerHealthRoutes, type HealthRouteOptions } from "./routes/health.js";
import { registerMeRoutes } from "./routes/me.js";
import type { LearningRepository } from "./learning/types.js";
import { registerValidation } from "./validation/index.js";

export interface BuildAppOptions extends FastifyServerOptions {
  config?: EnvConfig;
  /** Override the JWT verifier (tests inject a verifier backed by a local JWKS). */
  auth?: AuthService;
  /** Override the database health probe (tests inject a stub checker). */
  health?: HealthRouteOptions;
  /** Override the learning-data persistence layer (tests inject a fake). */
  learning?: LearningRepository;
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
    ...fastifyOptions
  } = options;
  const appConfig = configOption ?? env;
  const authService = authOption ?? createAuthServiceFromConfig(appConfig);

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
      "*.apiKey"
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
    trustProxy: false,
    ...fastifyOptions
  });

  // Zod request validation (body, querystring, params) and the standard error
  // contract shared by every route. Registered before any route is added.
  registerValidation(app);
  registerErrorHandler(app);

  // JWT verification middleware (`app.authenticate`) and the public health route.
  registerAuth(app, authService);
  registerHealthRoutes(app, healthOption);
  registerMeRoutes(app, { repository: learningOption });

  // Ensure database pool cleanup on application close if initialized
  app.addHook("onClose", async () => {
    if (isDbInitialized()) {
      await closeDb();
    }
  });

  return app;
}

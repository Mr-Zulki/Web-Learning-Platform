import fastify, { FastifyError, FastifyInstance, FastifyServerOptions } from "fastify";
import type { ApiErrorResponse } from "@codecraft/shared";
import { env, type EnvConfig } from "./config/env.js";
import { isDbInitialized, closeDb } from "./db/index.js";

export interface BuildAppOptions extends FastifyServerOptions {
  config?: EnvConfig;
}

/**
 * Build and configure the Fastify application instance.
 *
 * Factory pattern decouples application instantiation from network listen,
 * enabling lightweight integration testing via Fastify's `.inject()` and `.ready()`.
 */
export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const appConfig = options.config ?? env;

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
    logger: options.logger !== undefined ? options.logger : defaultLoggerOptions,
    trustProxy: false,
    ...options
  });

  // Ensure database pool cleanup on application close if initialized
  app.addHook("onClose", async () => {
    if (isDbInitialized()) {
      await closeDb();
    }
  });

  // Clean error handler to prevent stack trace leaks in non-development environments
  app.setErrorHandler((error: FastifyError, request, reply) => {
    request.log.error(error);
    const statusCode = typeof error.statusCode === "number" ? error.statusCode : 500;

    if (statusCode >= 500 && appConfig.NODE_ENV === "production") {
      const errorPayload: ApiErrorResponse = {
        statusCode,
        error: "Internal Server Error",
        message: "An internal server error occurred"
      };
      void reply.status(statusCode).send(errorPayload);
      return;
    }

    const errorPayload: ApiErrorResponse = {
      statusCode,
      error: error.name || "Error",
      message: error.message
    };
    void reply.status(statusCode).send(errorPayload);
  });

  return app;
}

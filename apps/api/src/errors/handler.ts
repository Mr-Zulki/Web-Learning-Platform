import type { FastifyError, FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { API_ERROR_CODES, type ApiErrorResponse } from "@codecraft/shared";
import { ApiError } from "./api-error.js";
import { buildErrorResponse, codeForStatus } from "./format.js";
import { RequestValidationError, toRequestPart, formatZodIssues } from "../validation/errors.js";

/** Message returned for every unexpected failure. Never varies with the cause. */
const GENERIC_500_MESSAGE = "An unexpected error occurred while processing the request.";

interface ResolvedError {
  statusCode: number;
  payload: ApiErrorResponse;
  /** True when the failure is unexpected and must be logged with full detail. */
  isServerError: boolean;
}

/**
 * Map any thrown value to the standard error payload.
 *
 * Deliberate failures (`ApiError`, validation errors) keep their safe message and
 * optional details. Everything else is normalised to a sanitised body so stack
 * traces, SQL, connection strings, and driver internals never reach the client.
 */
function resolveError(error: FastifyError): ResolvedError {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      payload: buildErrorResponse({
        statusCode: error.statusCode,
        code: error.code,
        message: error.message,
        details: error.details
      }),
      isServerError: error.statusCode >= 500
    };
  }

  if (error instanceof RequestValidationError) {
    return {
      statusCode: 400,
      payload: buildErrorResponse({
        statusCode: 400,
        code: API_ERROR_CODES.BAD_REQUEST,
        message: "Request validation failed.",
        details: error.details
      }),
      isServerError: false
    };
  }

  // A handler may call `schema.parse(...)` directly; treat it like compiler output.
  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      payload: buildErrorResponse({
        statusCode: 400,
        code: API_ERROR_CODES.BAD_REQUEST,
        message: "Request validation failed.",
        details: { part: "body", issues: formatZodIssues(error) }
      }),
      isServerError: false
    };
  }

  // Fastify schema validation errors (keyword/instancePath issues).
  if (Array.isArray(error.validation)) {
    const part = toRequestPart(error.validationContext);
    return {
      statusCode: 400,
      payload: buildErrorResponse({
        statusCode: 400,
        code: API_ERROR_CODES.BAD_REQUEST,
        message: "Request validation failed.",
        details: {
          part,
          issues: error.validation.map((issue) => ({
            path: issue.instancePath || "(root)",
            code: issue.keyword,
            message: issue.message ?? "Invalid value."
          }))
        }
      }),
      isServerError: false
    };
  }

  const statusCode =
    typeof error.statusCode === "number" && error.statusCode >= 400 ? error.statusCode : 500;

  if (statusCode >= 500) {
    return {
      statusCode: 500,
      payload: buildErrorResponse({
        statusCode: 500,
        code: API_ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: GENERIC_500_MESSAGE
      }),
      isServerError: true
    };
  }

  // Client errors raised by Fastify itself (malformed JSON, unsupported media
  // type, payload too large). Fastify's own messages are safe to surface.
  return {
    statusCode,
    payload: buildErrorResponse({
      statusCode,
      code: codeForStatus(statusCode),
      message: error.message || "The request could not be processed."
    }),
    isServerError: false
  };
}

/**
 * Install the central error handler and the 404 handler.
 *
 * Every route in the application shares these handlers, so responses always use
 * the `ApiErrorResponse` contract: `statusCode`, `error`, `message`, `code`, and
 * optional `details`.
 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const resolved = resolveError(error);

    if (resolved.isServerError) {
      // Server-side diagnosis only; the response above stays generic. Request
      // bodies, headers, and tokens are never logged (see logger redaction).
      request.log.error(
        {
          error: {
            name: error.name,
            code: (error as { code?: unknown }).code,
            message: error.message,
            stack: error.stack
          }
        },
        "Unhandled request error"
      );
    } else {
      request.log.warn(
        {
          statusCode: resolved.statusCode,
          errorCode: resolved.payload.code,
          method: request.method,
          url: request.url
        },
        "Request rejected"
      );
    }

    void reply.status(resolved.statusCode).send(resolved.payload);
  });

  app.setNotFoundHandler((request, reply) => {
    const payload = buildErrorResponse({
      statusCode: 404,
      code: API_ERROR_CODES.NOT_FOUND,
      message: `Route ${request.method} ${request.url} not found.`
    });

    void reply.status(404).send(payload);
  });
}

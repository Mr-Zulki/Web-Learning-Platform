import { API_ERROR_CODES } from "@codecraft/shared";
import type { ZodError } from "zod";

/** Request parts that can be validated. Mirrors Fastify's `httpPart` values. */
export type RequestPart = "body" | "querystring" | "params" | "headers";

export interface ValidationIssue {
  /** Dotted path of the offending field, or `(root)` for the whole payload. */
  path: string;
  /** Zod issue code (for example `invalid_type`, `too_small`). */
  code: string;
  /** Human-readable explanation. */
  message: string;
}

export interface ValidationDetails {
  part: RequestPart;
  issues: ValidationIssue[];
}

/**
 * Convert a Zod error into client-safe issues.
 *
 * Only the field path, the issue code, and the message are copied. The received
 * value is deliberately dropped so rejected payloads are never echoed back.
 */
export function formatZodIssues(error: ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.map(String).join(".") : "(root)",
    code: issue.code,
    message: issue.message
  }));
}

/**
 * Validation failure raised by the Zod compiler or by `parseRequest`.
 *
 * Fastify recognises a thrown error carrying `statusCode`, so this becomes a
 * 400 response through the central error handler.
 */
export class RequestValidationError extends Error {
  readonly statusCode = 400;
  readonly code = API_ERROR_CODES.BAD_REQUEST;
  readonly part: RequestPart;
  readonly details: ValidationDetails;

  constructor(error: ZodError, part: RequestPart = "body") {
    super(`Request ${part} validation failed.`);
    this.name = "RequestValidationError";
    this.part = part;
    this.details = { part, issues: formatZodIssues(error) };
  }
}

/** Normalise Fastify's `httpPart` string to a `RequestPart`. */
export function toRequestPart(httpPart: string | undefined): RequestPart {
  switch (httpPart) {
    case "querystring":
    case "params":
    case "headers":
      return httpPart;
    default:
      return "body";
  }
}

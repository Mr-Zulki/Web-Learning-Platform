import { API_ERROR_CODES, type ApiErrorCode, type ApiErrorResponse } from "@codecraft/shared";

/** Canonical reason phrase for each HTTP status this API emits. */
const STATUS_TEXT: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  409: "Conflict",
  413: "Payload Too Large",
  415: "Unsupported Media Type",
  422: "Unprocessable Entity",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable"
};

/** Shared error code for an HTTP status. Unknown 4xx statuses fall back to `HTTP_<status>`. */
export function codeForStatus(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return API_ERROR_CODES.BAD_REQUEST;
    case 401:
      return API_ERROR_CODES.UNAUTHORIZED;
    case 403:
      return API_ERROR_CODES.FORBIDDEN;
    case 404:
      return API_ERROR_CODES.NOT_FOUND;
    case 409:
      return API_ERROR_CODES.CONFLICT;
    case 422:
      return API_ERROR_CODES.UNPROCESSABLE_ENTITY;
    case 429:
      return API_ERROR_CODES.TOO_MANY_REQUESTS;
    default:
      return statusCode >= 500
        ? API_ERROR_CODES.INTERNAL_SERVER_ERROR
        : `HTTP_${statusCode}`;
  }
}

export interface ErrorResponseInput {
  statusCode: number;
  message: string;
  /** Defaults to the shared code derived from `statusCode`. */
  code?: string;
  /** Optional structured context. Omitted from the payload entirely when undefined. */
  details?: unknown;
}

/**
 * Build the standard API error payload.
 *
 * Field order matches the shared `ApiErrorResponse` contract:
 * `statusCode`, `error`, `message`, `code`, and optional `details`.
 */
export function buildErrorResponse(input: ErrorResponseInput): ApiErrorResponse {
  const payload: ApiErrorResponse = {
    statusCode: input.statusCode,
    error: STATUS_TEXT[input.statusCode] ?? "Error",
    message: input.message,
    code: input.code ?? codeForStatus(input.statusCode)
  };

  if (input.details !== undefined) {
    payload.details = input.details;
  }

  return payload;
}

/** Type-only re-export so route modules can annotate local payloads. */
export type { ApiErrorCode, ApiErrorResponse };

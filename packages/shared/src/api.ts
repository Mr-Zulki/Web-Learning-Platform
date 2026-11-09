/**
 * Standard API response and error contracts for CodeCraft.
 *
 * Provides typed payloads for HTTP responses across client and server.
 */

export type { ApiErrorCode } from "./constants.js";
export { API_ERROR_CODES } from "./constants.js";

/**
 * Standard successful API response envelope.
 */
export interface ApiSuccessResponse<T = unknown> {
  statusCode: number;
  data: T;
  message?: string;
}

/**
 * Standard error API response payload matching Fastify default error structure.
 */
export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  code?: string;
  details?: unknown;
}

/**
 * Discriminated union of API responses.
 */
export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Type guard verifying if an arbitrary response payload represents an ApiErrorResponse.
 */
export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "statusCode" in value &&
    typeof (value as { statusCode: unknown }).statusCode === "number" &&
    (value as { statusCode: number }).statusCode >= 400 &&
    "error" in value &&
    typeof (value as { error: unknown }).error === "string" &&
    "message" in value &&
    typeof (value as { message: unknown }).message === "string"
  );
}

/**
 * Type guard verifying if an arbitrary response payload represents an ApiSuccessResponse.
 */
export function isApiSuccessResponse<T = unknown>(value: unknown): value is ApiSuccessResponse<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "statusCode" in value &&
    typeof (value as { statusCode: unknown }).statusCode === "number" &&
    (value as { statusCode: number }).statusCode >= 200 &&
    (value as { statusCode: number }).statusCode < 300 &&
    "data" in value
  );
}

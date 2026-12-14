import { API_ERROR_CODES } from "@codecraft/shared";

/**
 * Error type for deliberate, client-facing API failures.
 *
 * `message` is returned to the caller, so it must never contain stack traces,
 * credentials, SQL, or other internal detail. `details` is optional structured
 * context (for example field-level validation issues).
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  /** 400 - the request was understood but is invalid. */
  static badRequest(
    message = "The request could not be processed.",
    details?: unknown
  ): ApiError {
    return new ApiError(400, API_ERROR_CODES.BAD_REQUEST, message, details);
  }

  /** 401 - the caller must authenticate before using this resource. */
  static unauthorized(message = "Authentication is required to access this resource."): ApiError {
    return new ApiError(401, API_ERROR_CODES.UNAUTHORIZED, message);
  }

  /** 403 - the caller is authenticated but not permitted to do this. */
  static forbidden(message = "You do not have permission to perform this action."): ApiError {
    return new ApiError(403, API_ERROR_CODES.FORBIDDEN, message);
  }

  /** 404 - the addressed resource does not exist (or is not visible to the caller). */
  static notFound(message = "The requested resource was not found."): ApiError {
    return new ApiError(404, API_ERROR_CODES.NOT_FOUND, message);
  }

  /** 409 - the request conflicts with the current state of the resource. */
  static conflict(message = "The request conflicts with the current state of the resource."): ApiError {
    return new ApiError(409, API_ERROR_CODES.CONFLICT, message);
  }

  /** 422 - syntactically valid, semantically unacceptable. */
  static unprocessableEntity(
    message = "The request was well-formed but could not be accepted."
  ): ApiError {
    return new ApiError(422, API_ERROR_CODES.UNPROCESSABLE_ENTITY, message);
  }

  /** 429 - the caller exceeded an allowed request rate. */
  static tooManyRequests(message = "Too many requests. Please try again later."): ApiError {
    return new ApiError(429, API_ERROR_CODES.TOO_MANY_REQUESTS, message);
  }

  /** 500 - an unexpected failure. The message is intentionally generic. */
  static internal(message = "An unexpected error occurred while processing the request."): ApiError {
    return new ApiError(500, API_ERROR_CODES.INTERNAL_SERVER_ERROR, message);
  }

  /** 503 - a required backing service (such as the database) is unavailable. */
  static serviceUnavailable(
    message = "The service is temporarily unavailable.",
    code = "database_unavailable"
  ): ApiError {
    return new ApiError(503, code, message);
  }
}

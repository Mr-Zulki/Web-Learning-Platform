/**
 * Authentication error model.
 *
 * Errors carry a stable machine-readable `code` plus an HTTP status. The
 * human-readable message is safe to return to clients: it never contains the
 * token, signing keys, or upstream verifier diagnostics.
 */
export type AuthErrorCode =
  | "auth_not_configured"
  | "missing_token"
  | "malformed_token"
  | "invalid_token"
  | "expired_token"
  | "invalid_issuer"
  | "invalid_audience"
  | "invalid_role"
  | "invalid_claims"
  | "jwks_unavailable";

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly statusCode: 401 | 503;

  constructor(code: AuthErrorCode, message: string, statusCode?: 401 | 503) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.statusCode = statusCode ?? (code === "jwks_unavailable" ? 503 : 401);
  }
}

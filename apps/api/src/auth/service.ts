import { errors as joseErrors, jwtVerify, type JWTVerifyGetKey } from "jose";
import { AuthError } from "./errors.js";
import {
  DEFAULT_AUDIENCE,
  createJwksKeyResolver,
  deriveIssuer,
  deriveJwksUrl
} from "./jwks.js";
import type { AuthConfig, AuthenticatedUser } from "./types.js";

/**
 * Signature algorithms accepted for Supabase access tokens.
 *
 * Only asymmetric algorithms are allowed. Legacy symmetric HS256 tokens (signed
 * with the shared JWT secret) are rejected, because a shared secret cannot be
 * verified safely by a client-facing API and would allow token forgery.
 */
export const ALLOWED_ALGORITHMS = ["ES256", "RS256"] as const;

/** The only Supabase role that may call user-scoped API routes. */
const REQUIRED_ROLE = "authenticated";

const DEFAULT_CLOCK_TOLERANCE_SECONDS = 5;

export interface AuthService {
  /** False when no Supabase URL/issuer/JWKS URL is configured. */
  readonly isConfigured: boolean;
  /** Resolved JWKS URL, when configured. */
  readonly jwksUrl: string | null;
  /** Expected `iss` claim, when configured. */
  readonly issuer: string | null;
  /** Expected `aud` claim. */
  readonly audience: string;
  /**
   * Verify a raw `Authorization` header value and return the authenticated user.
   * Throws {@link AuthError} for every rejection reason.
   */
  authenticate(authorizationHeader: unknown): Promise<AuthenticatedUser>;
}

export interface AuthServiceDeps {
  /** Injectable key resolver (used by tests to avoid network access). */
  getKey?: JWTVerifyGetKey;
}

/**
 * Extract the bearer token from an `Authorization` header value.
 *
 * Only the exact `Bearer <token>` scheme is accepted; anything else is treated
 * as unauthenticated rather than guessed at.
 */
export function extractBearerToken(authorizationHeader: unknown): string {
  if (typeof authorizationHeader !== "string" || authorizationHeader.trim() === "") {
    throw new AuthError("missing_token", "Authentication required: no bearer token was provided.");
  }

  const match = /^Bearer[ ]+(\S+)$/i.exec(authorizationHeader.trim());
  if (!match) {
    throw new AuthError(
      "malformed_token",
      "Authentication failed: the Authorization header must use the Bearer scheme."
    );
  }

  const token = match[1];
  if (token.split(".").length !== 3) {
    throw new AuthError("malformed_token", "Authentication failed: the bearer token is malformed.");
  }

  return token;
}

function mapVerificationError(error: unknown): AuthError {
  if (error instanceof AuthError) {
    return error;
  }

  if (error instanceof joseErrors.JWTExpired) {
    return new AuthError("expired_token", "Authentication failed: the bearer token has expired.");
  }

  if (error instanceof joseErrors.JOSEAlgNotAllowed) {
    return new AuthError(
      "invalid_token",
      "Authentication failed: the bearer token uses an unsupported signing algorithm."
    );
  }

  if (error instanceof joseErrors.JWTClaimValidationFailed) {
    switch (error.claim) {
      case "iss":
        return new AuthError(
          "invalid_issuer",
          "Authentication failed: the bearer token was issued by an unexpected issuer."
        );
      case "aud":
        return new AuthError(
          "invalid_audience",
          "Authentication failed: the bearer token has an unexpected audience."
        );
      default:
        return new AuthError(
          "invalid_claims",
          "Authentication failed: the bearer token has invalid claims."
        );
    }
  }

  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";

  switch (code) {
    case "ERR_JWKS_TIMEOUT":
    case "ERR_JWKS_INVALID":
      return new AuthError(
        "jwks_unavailable",
        "Authentication is temporarily unavailable."
      );
    case "ERR_JWKS_NO_MATCHING_KEY":
      return new AuthError(
        "invalid_token",
        "Authentication failed: the bearer token is not signed by a recognized key."
      );
    case "ERR_JWS_SIGNATURE_VERIFICATION_FAILED":
    case "ERR_JWS_INVALID":
      return new AuthError("invalid_token", "Authentication failed: the bearer token is invalid.");
    case "ERR_JWT_INVALID":
      return new AuthError("malformed_token", "Authentication failed: the bearer token is malformed.");
    default:
      break;
  }

  if (error instanceof joseErrors.JOSEError) {
    return new AuthError("invalid_token", "Authentication failed: the bearer token is invalid.");
  }

  // A non-JOSE failure here is a JWKS transport problem (DNS, TLS, connection
  // reset), which is an upstream availability issue rather than proof that the
  // presented token is invalid.
  return new AuthError("jwks_unavailable", "Authentication is temporarily unavailable.");
}

function toAuthenticatedUser(payload: Record<string, unknown>): AuthenticatedUser {
  const sub = payload.sub;
  if (typeof sub !== "string" || sub.trim() === "") {
    throw new AuthError("invalid_claims", "Authentication failed: the bearer token has no subject.");
  }

  if (payload.role !== REQUIRED_ROLE) {
    throw new AuthError(
      "invalid_role",
      "Authentication failed: the bearer token does not carry an authenticated user role."
    );
  }

  const email = typeof payload.email === "string" ? payload.email : null;
  const sessionId = typeof payload.session_id === "string" ? payload.session_id : null;

  return Object.freeze({
    id: sub,
    role: REQUIRED_ROLE,
    email,
    // Supabase anonymous sign-ins are valid authenticated sessions. The
    // `is_anonymous` claim is surfaced, never treated as a rejection reason.
    isAnonymous: payload.is_anonymous === true,
    sessionId,
    claims: Object.freeze({ ...payload })
  });
}

/**
 * Create the Supabase JWT verification service.
 */
export function createAuthService(config: AuthConfig = {}, deps: AuthServiceDeps = {}): AuthService {
  const audience = config.audience?.trim() || DEFAULT_AUDIENCE;
  const issuer = config.issuer?.trim() || (config.supabaseUrl ? deriveIssuer(config.supabaseUrl) : null);
  const jwksUrl =
    config.jwksUrl?.trim() || (config.supabaseUrl ? deriveJwksUrl(config.supabaseUrl) : null);

  if ((jwksUrl && !issuer) || (issuer && !jwksUrl)) {
    throw new Error(
      "Invalid Supabase auth configuration: both a JWKS URL and an issuer are required for token verification."
    );
  }

  const isConfigured = Boolean(jwksUrl && issuer);
  const clockTolerance =
    config.clockToleranceSeconds !== undefined && config.clockToleranceSeconds >= 0
      ? config.clockToleranceSeconds
      : DEFAULT_CLOCK_TOLERANCE_SECONDS;

  let getKey: JWTVerifyGetKey | null = deps.getKey ?? null;

  function resolveKey(): JWTVerifyGetKey {
    if (!getKey) {
      if (!jwksUrl) {
        throw new AuthError("auth_not_configured", "Authentication is not configured.", 503);
      }
      getKey = createJwksKeyResolver(jwksUrl, config);
    }
    return getKey;
  }

  return Object.freeze({
    isConfigured,
    jwksUrl,
    issuer,
    audience,
    async authenticate(authorizationHeader: unknown): Promise<AuthenticatedUser> {
      if (!isConfigured || !issuer) {
        throw new AuthError("auth_not_configured", "Authentication is not configured.", 503);
      }

      const token = extractBearerToken(authorizationHeader);

      let payload: Record<string, unknown>;
      try {
        const verified = await jwtVerify(token, resolveKey(), {
          issuer,
          audience,
          algorithms: [...ALLOWED_ALGORITHMS],
          clockTolerance,
          requiredClaims: ["exp", "iat", "sub"]
        });
        payload = verified.payload as Record<string, unknown>;
      } catch (error) {
        throw mapVerificationError(error);
      }

      return toAuthenticatedUser(payload);
    }
  });
}

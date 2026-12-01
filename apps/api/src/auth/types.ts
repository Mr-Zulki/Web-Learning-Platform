/**
 * Types shared by the Supabase JWT authentication layer.
 */

/**
 * A user identity derived exclusively from a cryptographically verified token.
 *
 * This object is the only trusted source of user identity. Request bodies,
 * query strings, and headers (other than the verified `Authorization` token)
 * are never accepted as proof of identity.
 */
export interface AuthenticatedUser {
  /** Supabase auth user id (`sub` claim). Always a non-empty string. */
  readonly id: string;
  /** Supabase role claim. Only `authenticated` tokens are accepted. */
  readonly role: "authenticated";
  /** Email claim when present; anonymous users have no email. */
  readonly email: string | null;
  /** True for Supabase anonymous sessions (`is_anonymous` claim). */
  readonly isAnonymous: boolean;
  /** Supabase auth session id (`session_id` claim) when present. */
  readonly sessionId: string | null;
  /** A frozen copy of the verified payload for coarse-grained checks. */
  readonly claims: Readonly<Record<string, unknown>>;
}

/**
 * Configuration required to verify Supabase access tokens.
 *
 * All token verification is signature-based against the project's public
 * JWKS endpoint. No shared JWT secret is used anywhere.
 */
export interface AuthConfig {
  /** Supabase project URL, e.g. `https://<project-ref>.supabase.co`. */
  readonly supabaseUrl?: string;
  /** Explicit JWKS URL override (defaults to `<supabaseUrl>/auth/v1/.well-known/jwks.json`). */
  readonly jwksUrl?: string;
  /** Explicit issuer override (defaults to `<supabaseUrl>/auth/v1`). */
  readonly issuer?: string;
  /** Required audience. Supabase access tokens use `authenticated`. */
  readonly audience?: string;
  /** How long a fetched JWKS document may be reused, in milliseconds. */
  readonly jwksCacheMaxAgeMs?: number;
  /** Minimum delay before refetching JWKS after a miss, in milliseconds. */
  readonly jwksCooldownMs?: number;
  /** JWKS fetch timeout, in milliseconds. */
  readonly jwksTimeoutMs?: number;
  /** Allowed clock skew for `exp`/`nbf` validation, in seconds. */
  readonly clockToleranceSeconds?: number;
}

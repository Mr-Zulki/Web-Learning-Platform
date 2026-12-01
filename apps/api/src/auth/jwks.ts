import { createRemoteJWKSet, type JWTVerifyGetKey } from "jose";
import type { AuthConfig } from "./types.js";

/** Supabase publishes its signing keys here, relative to the project URL. */
export const SUPABASE_JWKS_PATH = "/auth/v1/.well-known/jwks.json";

/** Supabase access tokens are issued by `<project URL>/auth/v1`. */
export const SUPABASE_ISSUER_PATH = "/auth/v1";

/** Supabase access tokens for signed-in users (including anonymous) use this audience. */
export const DEFAULT_AUDIENCE = "authenticated";

const DEFAULT_CACHE_MAX_AGE_MS = 10 * 60 * 1000;
const DEFAULT_COOLDOWN_MS = 30 * 1000;
const DEFAULT_TIMEOUT_MS = 5 * 1000;

/**
 * Derive the JWKS endpoint from a Supabase project URL.
 */
export function deriveJwksUrl(supabaseUrl: string): string {
  return new URL(SUPABASE_JWKS_PATH, supabaseUrl).toString();
}

/**
 * Derive the expected token issuer from a Supabase project URL.
 */
export function deriveIssuer(supabaseUrl: string): string {
  return new URL(SUPABASE_ISSUER_PATH, supabaseUrl).toString();
}

/**
 * Build a JWKS-backed key resolver.
 *
 * `jose`'s remote key set caches the fetched JWKS for `cacheMaxAge`, coalesces
 * concurrent fetches, and — when a token references an unknown `kid` — refetches
 * the document (rate-limited by `cooldownDuration`). That behaviour covers key
 * rotation: a newly rotated signing key is fetched on demand, while tokens
 * signed with still-published older keys keep verifying.
 */
export function createJwksKeyResolver(
  jwksUrl: string,
  options: Pick<AuthConfig, "jwksCacheMaxAgeMs" | "jwksCooldownMs" | "jwksTimeoutMs"> = {}
): JWTVerifyGetKey {
  return createRemoteJWKSet(new URL(jwksUrl), {
    cacheMaxAge: options.jwksCacheMaxAgeMs ?? DEFAULT_CACHE_MAX_AGE_MS,
    cooldownDuration: options.jwksCooldownMs ?? DEFAULT_COOLDOWN_MS,
    timeoutDuration: options.jwksTimeoutMs ?? DEFAULT_TIMEOUT_MS
  });
}

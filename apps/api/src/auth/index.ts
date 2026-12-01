export { AuthError, type AuthErrorCode } from "./errors.js";
export {
  ALLOWED_ALGORITHMS,
  createAuthService,
  extractBearerToken,
  type AuthService,
  type AuthServiceDeps
} from "./service.js";
export {
  DEFAULT_AUDIENCE,
  SUPABASE_ISSUER_PATH,
  SUPABASE_JWKS_PATH,
  createJwksKeyResolver,
  deriveIssuer,
  deriveJwksUrl
} from "./jwks.js";
export { registerAuth } from "./plugin.js";
export type { AuthConfig, AuthenticatedUser } from "./types.js";

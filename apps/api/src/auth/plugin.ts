import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { buildErrorResponse } from "../errors/index.js";
import { AuthError, type AuthErrorCode } from "./errors.js";
import type { AuthService } from "./service.js";

/**
 * Client-safe messages for each failure reason. These intentionally contain no
 * token, claim, key, or upstream verifier detail.
 */
const ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  auth_not_configured: "Authentication is not configured.",
  missing_token: "Authentication required: no bearer token was provided.",
  malformed_token: "Authentication failed: the bearer token is malformed.",
  invalid_token: "Authentication failed: the bearer token is invalid.",
  expired_token: "Authentication failed: the bearer token has expired.",
  invalid_issuer: "Authentication failed: the bearer token was issued by an unexpected issuer.",
  invalid_audience: "Authentication failed: the bearer token has an unexpected audience.",
  invalid_role: "Authentication failed: the bearer token does not carry an authenticated user role.",
  invalid_claims: "Authentication failed: the bearer token has invalid claims.",
  jwks_unavailable: "Authentication is temporarily unavailable."
};

/**
 * Register the `authenticate` pre-handler and the `request.auth` decoration.
 *
 * The middleware is opt-in per route (`{ preHandler: app.authenticate }`) so
 * public routes such as health checks stay reachable without a token.
 */
export function registerAuth(app: FastifyInstance, service: AuthService): void {
  app.decorateRequest("auth", null);

  app.decorate(
    "authenticate",
    async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
      try {
        // Only the cryptographically verified token supplies identity.
        request.auth = await service.authenticate(request.headers.authorization);
        return;
      } catch (error) {
        const authError =
          error instanceof AuthError
            ? error
            : new AuthError("invalid_token", "Authentication failed: the bearer token is invalid.");

        // Log the reason only. The token, its claims, and header values never
        // reach the log because the redaction rules also strip the header.
        request.log.warn(
          { authErrorCode: authError.code },
          "Request rejected by authentication middleware"
        );

        const payload = buildErrorResponse({
          statusCode: authError.statusCode,
          code: authError.code,
          message: ERROR_MESSAGES[authError.code] ?? authError.message
        });

        void reply
          .header(
            "WWW-Authenticate",
            authError.statusCode === 503
              ? "Bearer"
              : `Bearer realm="codecraft-api", error="invalid_token"`
          )
          .status(authError.statusCode)
          .send(payload);
      }
    }
  );
}

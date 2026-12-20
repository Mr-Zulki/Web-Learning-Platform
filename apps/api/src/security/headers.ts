import type { FastifyInstance } from "fastify";

export interface SecurityHeadersOptions {
  readonly production: boolean;
}

/**
 * Attach conservative HTTP security headers to every API response.
 *
 * The API returns JSON payloads rather than HTML, so the CSP is locked down to
 * `default-src 'none'`. HSTS is emitted only in production so local HTTP dev
 * servers are never pinned to HTTPS.
 */
export function registerSecurityHeaders(
  app: FastifyInstance,
  options: SecurityHeadersOptions
): void {
  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "DENY");
    reply.header("Referrer-Policy", "strict-origin-when-cross-origin");
    reply.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    reply.header("Cross-Origin-Resource-Policy", "same-origin");
    reply.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    if (options.production) {
      reply.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    return payload;
  });
}

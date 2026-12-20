import type { IncomingMessage, ServerResponse } from "node:http";
import { buildApp } from "../apps/api/src/app.js";

// One Fastify instance is reused across warm Vercel Function invocations.
// buildApp() keeps the existing logger redaction rules and route registration.
const app = buildApp();
let ready: Promise<void> | undefined;

function ensureReady(): Promise<void> {
  if (!ready) {
    ready = Promise.resolve(app.ready())
      .then(() => undefined)
      .catch((error: unknown) => {
        ready = undefined;
        throw error;
      });
  }
  return ready;
}

/**
 * Convert the public `/api/...` request path into the Fastify route path.
 * Query strings are preserved. Non-API paths are left unchanged.
 */
export function stripApiPrefix(rawUrl: string | undefined): string {
  const incomingUrl = new URL(rawUrl ?? "/", "http://localhost");

  if (incomingUrl.pathname === "/api") {
    incomingUrl.pathname = "/";
  } else if (incomingUrl.pathname.startsWith("/api/")) {
    incomingUrl.pathname = incomingUrl.pathname.slice(4) || "/";
  }

  return `${incomingUrl.pathname}${incomingUrl.search}`;
}

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  try {
    await ensureReady();

    request.url = stripApiPrefix(request.url);

    // Fastify's documented integration point for an existing Node.js
    // request/response pair. It preserves method, headers (including
    // Authorization), body stream, and query string.
    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };

      response.once("finish", finish);
      response.once("close", finish);
      app.routing(request, response);
    });
  } catch (error) {
    // Do not expose connection strings or internal exception details to clients.
    app.log.error({ err: error }, "Vercel API function could not initialize");
    if (!response.headersSent) {
      response.statusCode = 503;
      response.setHeader("content-type", "application/json; charset=utf-8");
      response.setHeader("cache-control", "no-store");
      response.end(
        JSON.stringify({
          code: "service_unavailable",
          message: "The CodeCraft API is temporarily unavailable."
        })
      );
    } else if (!response.writableEnded) {
      response.end();
    }
  }
}

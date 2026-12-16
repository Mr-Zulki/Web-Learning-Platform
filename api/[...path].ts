import type { IncomingMessage, ServerResponse } from "node:http";
import { URL } from "node:url";
import { buildApp } from "../apps/api/src/app.js";
import { initDb } from "../apps/api/src/db/index.js";

// A single Fastify instance is reused across warm Vercel Function invocations.
const app = buildApp({ logger: true });
let ready: Promise<void> | undefined;

async function ensureReady(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      initDb();
      await app.ready();
    })().catch((error: unknown) => {
      ready = undefined;
      throw error;
    });
  }
  await ready;
}

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  try {
    await ensureReady();

    // The browser uses same-origin /api/* URLs. Fastify routes are registered
    // without that prefix, so remove it before handing the request to Fastify.
    const incomingUrl = new URL(request.url ?? "/", "http://localhost");
    incomingUrl.pathname = incomingUrl.pathname.replace(/^\/api(?=\/|$)/, "") || "/";
    request.url = `${incomingUrl.pathname}${incomingUrl.search}`;

    app.server.emit("request", request, response);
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
    }
  }
}

import { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { initDb, isDbInitialized, closeDb } from "./db/index.js";

export const app = buildApp();

/**
 * Factory creating a graceful shutdown handler with configurable exit callback.
 */
export function createShutdownHandler(
  server: FastifyInstance,
  exitFn: (code: number) => void = (code) => process.exit(code),
  cleanupFn?: () => Promise<void>
) {
  let isShuttingDown = false;

  return async function handleShutdown(signal: string): Promise<void> {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;

    server.log.info({ signal }, "Received termination signal, starting graceful shutdown...");

    try {
      // 1. Stop accepting new requests and close Fastify server
      await server.close();
      server.log.info("CodeCraft API server closed successfully");

      // 2. Perform database cleanup if initialized or if custom cleanup is provided
      if (cleanupFn) {
        await cleanupFn();
      } else if (isDbInitialized()) {
        await closeDb();
        server.log.info("Database pool closed successfully");
      }

      exitFn(0);
    } catch (err) {
      server.log.error(err, "Error occurred during server shutdown");
      try {
        if (cleanupFn) {
          await cleanupFn();
        } else if (isDbInitialized()) {
          await closeDb();
        }
      } catch (cleanupErr) {
        server.log.error(cleanupErr, "Error occurred during database pool shutdown");
      }
      exitFn(1);
    }
  };
}

export const handleShutdown = createShutdownHandler(app);

/**
 * Start the HTTP server.
 */
export async function start(): Promise<string> {
  try {
    // Open the pool before accepting traffic. Without this, the first
    // authenticated request would fail until a /health probe happened to
    // initialise the client lazily.
    if (!isDbInitialized()) {
      initDb();
    }

    const address = await app.listen({
      port: env.PORT,
      host: env.HOST
    });

    const serverAddress = app.server.address();
    const boundPort =
      typeof serverAddress === "object" && serverAddress !== null
        ? serverAddress.port
        : env.PORT;
    const boundHost =
      typeof serverAddress === "object" && serverAddress !== null
        ? serverAddress.address
        : env.HOST;

    // Log startup safely without exposing any sensitive configuration or secrets
    app.log.info(
      {
        address,
        host: boundHost,
        port: boundPort,
        nodeEnv: env.NODE_ENV
      },
      "CodeCraft API server started"
    );

    return address;
  } catch (err) {
    app.log.fatal(err, "Failed to start CodeCraft API server");
    process.exit(1);
  }
}

process.on("SIGINT", () => {
  void handleShutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void handleShutdown("SIGTERM");
});

process.on("message", (msg) => {
  if (msg === "SIGTERM" || msg === "SIGINT" || msg === "shutdown") {
    void handleShutdown(typeof msg === "string" ? msg : "SIGTERM");
  }
});

process.on("unhandledRejection", (err) => {
  app.log.fatal(err, "Unhandled promise rejection encountered");
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  app.log.fatal(err, "Uncaught exception encountered");
  process.exit(1);
});

// Automatically start if this module is the main process entry point
const isDirectExecution =
  process.argv[1] &&
  (process.argv[1].endsWith("index.ts") ||
    process.argv[1].endsWith("index.js") ||
    process.argv[1].endsWith("dist\\index.js") ||
    process.argv[1].endsWith("dist/index.js"));

if (isDirectExecution) {
  void start();
}

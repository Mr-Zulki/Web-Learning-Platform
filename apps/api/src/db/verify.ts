import { initDb, closeDb, isDbInitialized } from "./client.js";
import { env } from "../config/env.js";

export interface VerifyResult {
  readonly success: boolean;
  readonly skipped: boolean;
  readonly message: string;
  readonly errorCategory?: string;
  readonly diagnostic?: string;
}

/**
 * Executes a minimal non-production database connectivity verification (SELECT 1).
 *
 * Never leaks credentials or connection strings in logs or return values.
 */
export async function verifyDatabaseConnectivity(
  customUrl?: string
): Promise<VerifyResult> {
  const targetUrl = customUrl ?? env.DATABASE_URL;

  if (!targetUrl || targetUrl.trim() === "") {
    return {
      success: false,
      skipped: true,
      message:
        "Database connectivity verification SKIPPED: DATABASE_URL is not configured in environment.",
      errorCategory: "CONFIGURATION_MISSING",
      diagnostic: "DATABASE_URL is not set"
    };
  }

  try {
    const { client } = initDb({
      databaseUrl: targetUrl,
      connectTimeoutSeconds: 5
    });

    // Execute minimal lightweight verification query
    const result = await client`SELECT 1 as connected`;
    const isConnected =
      Array.isArray(result) &&
      result.length > 0 &&
      (result[0].connected === 1 || result[0].connected === "1");

    if (!isConnected) {
      return {
        success: false,
        skipped: false,
        message: "Database verification failed: Query SELECT 1 returned an unexpected result.",
        errorCategory: "UNEXPECTED_RESULT"
      };
    }

    return {
      success: true,
      skipped: false,
      message: "Database connectivity verified successfully: Connection established and SELECT 1 returned 1."
    };
  } catch (err: unknown) {
    const errorObj = err instanceof Error ? err : new Error(String(err));
    const msg = errorObj.message.toLowerCase();

    let errorCategory = "UNKNOWN_ERROR";
    if (
      msg.includes("password authentication failed") ||
      msg.includes("auth") ||
      msg.includes("sasl")
    ) {
      errorCategory = "AUTHENTICATION_FAILED";
    } else if (msg.includes("enotfound") || msg.includes("getaddrinfo")) {
      errorCategory = "DNS_RESOLUTION_FAILED";
    } else if (msg.includes("econnrefused") || msg.includes("connection refused")) {
      errorCategory = "CONNECTION_REFUSED";
    } else if (msg.includes("timeout") || msg.includes("etimedout")) {
      errorCategory = "CONNECTION_TIMEOUT";
    } else if (msg.includes("ssl") || msg.includes("tls") || msg.includes("handshake")) {
      errorCategory = "SSL_HANDSHAKE_ERROR";
    }

    // Sanitize error details to ensure no credentials or raw URLs are leaked
    const sanitizedDetails = errorObj.message
      .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[REDACTED_URL]")
      .replace(/password=[^\s&]+/gi, "password=***");

    return {
      success: false,
      skipped: false,
      message: `Database connectivity failed: ${sanitizedDetails}`,
      errorCategory,
      diagnostic: errorCategory
    };
  } finally {
    if (isDbInitialized()) {
      await closeDb();
    }
  }
}

// Allow standalone execution via tsx src/db/verify.ts
const isDirectExecution =
  process.argv[1] &&
  (process.argv[1].endsWith("verify.ts") ||
    process.argv[1].endsWith("verify.js") ||
    process.argv[1].endsWith("dist\\db\\verify.js") ||
    process.argv[1].endsWith("dist/db/verify.js"));

if (isDirectExecution) {
  verifyDatabaseConnectivity().then((result) => {
    console.log(`[db:verify] ${result.message}`);
    if (!result.success && !result.skipped) {
      process.exit(1);
    }
  });
}

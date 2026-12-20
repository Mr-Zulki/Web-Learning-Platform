import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { deriveIssuer, deriveJwksUrl } from "../auth/jwks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// In src/config or dist/config, packageRoot is 2 levels up
const packageRoot = path.resolve(__dirname, "..", "..");
const workspaceRoot = path.resolve(packageRoot, "..", "..");

// Attempt to load environment files with clear precedence (without overriding existing process.env):
// 1. Package-level local override (.env.local)
// 2. Package-level standard (.env)
// 3. Monorepo root local override (.env.local)
// 4. Monorepo root standard (.env)
// 5. CWD-relative (.env.local and .env) if invoked from a different location
const envCandidateFiles = [
  path.resolve(packageRoot, ".env.local"),
  path.resolve(packageRoot, ".env"),
  path.resolve(workspaceRoot, ".env.local"),
  path.resolve(workspaceRoot, ".env"),
  path.resolve(process.cwd(), ".env.local"),
  path.resolve(process.cwd(), ".env")
];

const uniqueCandidateFiles = Array.from(new Set(envCandidateFiles));
for (const envPath of uniqueCandidateFiles) {
  dotenv.config({ path: envPath });
}

export type NodeEnv = "development" | "production" | "test";
export type LogLevel = "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";

const VALID_NODE_ENVS: readonly NodeEnv[] = ["development", "production", "test"] as const;
const VALID_LOG_LEVELS: readonly LogLevel[] = [
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent"
] as const;

export interface EnvConfig {
  readonly NODE_ENV: NodeEnv;
  readonly HOST: string;
  readonly PORT: number;
  readonly LOG_LEVEL: LogLevel;
  readonly DATABASE_URL?: string;
  readonly DIRECT_DATABASE_URL?: string;
  readonly DB_MAX_CONNECTIONS: number;
  readonly DB_IDLE_TIMEOUT_SECONDS: number;
  readonly DB_CONNECT_TIMEOUT_SECONDS: number;
  readonly SUPABASE_URL?: string;
  readonly SUPABASE_JWKS_URL?: string;
  readonly SUPABASE_JWT_ISSUER?: string;
  readonly SUPABASE_JWT_AUDIENCE: string;
  readonly TRUST_PROXY: boolean;
  readonly RATE_LIMIT_MAX_REQUESTS: number;
  readonly RATE_LIMIT_WINDOW_MS: number;
  readonly BILLING_ENABLED: boolean;
  readonly GROQ_API_KEY?: string;
  readonly GROQ_MODEL: string;
  readonly AI_TIMEOUT_MS: number;
  readonly AI_FREE_DAILY_LIMIT: number;
  readonly AI_PRO_DAILY_LIMIT: number;
  readonly AI_RATE_LIMIT_PER_MINUTE: number;
}

export type ConfigCheckState = "configured" | "missing";

export interface ConfigHealthReport {
  readonly status: "ok" | "degraded";
  readonly environment: NodeEnv;
  readonly checks: {
    readonly databaseUrl: ConfigCheckState;
    readonly supabaseUrl: ConfigCheckState;
    readonly jwtVerification: ConfigCheckState;
    readonly aiTutor: ConfigCheckState;
  };
}

/**
 * Safe, value-free configuration report for health checks.
 *
 * It exposes only whether required settings are present. URLs, usernames,
 * passwords, and keys are never included.
 */
export function buildConfigHealth(config: EnvConfig): ConfigHealthReport {
  const jwksUrl =
    config.SUPABASE_JWKS_URL || (config.SUPABASE_URL ? deriveJwksUrl(config.SUPABASE_URL) : null);
  const issuer =
    config.SUPABASE_JWT_ISSUER || (config.SUPABASE_URL ? deriveIssuer(config.SUPABASE_URL) : null);
  const aiConfigured = Boolean(config.GROQ_API_KEY);
  const checks = Object.freeze({
    databaseUrl: config.DATABASE_URL ? "configured" : "missing",
    supabaseUrl: config.SUPABASE_URL ? "configured" : "missing",
    jwtVerification: jwksUrl && issuer ? "configured" : "missing",
    aiTutor: aiConfigured ? "configured" : "missing"
  }) as ConfigHealthReport["checks"];
  const healthy = checks.databaseUrl === "configured" && checks.jwtVerification === "configured";

  return Object.freeze({
    status: healthy ? "ok" : "degraded",
    environment: config.NODE_ENV,
    checks
  });
}

export function parsePort(rawPort: string | undefined, defaultPort = 4000): number {
  if (rawPort === undefined || rawPort.trim() === "") {
    return defaultPort;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(
      `Invalid PORT configuration: "${rawPort}". PORT must be an integer between 1 and 65535.`
    );
  }

  return parsed;
}

export function parsePositiveInt(
  rawValue: string | undefined,
  defaultValue: number,
  varName: string
): number {
  if (rawValue === undefined || rawValue.trim() === "") {
    return defaultValue;
  }

  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(
      `Invalid ${varName} configuration: "${rawValue}". Expected a positive integer.`
    );
  }

  return parsed;
}

export function parseDatabaseUrl(
  rawUrl: string | undefined,
  varName = "DATABASE_URL"
): string | undefined {
  if (rawUrl === undefined || rawUrl.trim() === "") {
    return undefined;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("postgresql://") && !trimmed.startsWith("postgres://")) {
    throw new Error(
      `Invalid ${varName} configuration: Expected a PostgreSQL connection string starting with "postgresql://" or "postgres://".`
    );
  }

  return trimmed;
}

/**
 * Redacts database credentials (username and password) from a database connection string.
 * Used for safe logging and diagnostics without exposing secrets.
 */
export function redactDatabaseUrl(rawUrl?: string): string {
  if (!rawUrl || rawUrl.trim() === "") {
    return "[not configured]";
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.password) {
      parsed.password = "******";
    }
    if (parsed.username) {
      parsed.username = "******";
    }
    return parsed.toString();
  } catch {
    return "[redacted-invalid-url]";
  }
}

/**
 * Parses and validates an absolute HTTP(S) URL, returning `undefined` when unset.
 */
export function parseHttpUrl(rawUrl: string | undefined, varName: string): string | undefined {
  if (rawUrl === undefined || rawUrl.trim() === "") {
    return undefined;
  }

  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid ${varName} configuration: expected an absolute URL.`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Invalid ${varName} configuration: expected an http(s) URL.`);
  }

  return trimmed;
}

export function parseNodeEnv(rawEnv: string | undefined): NodeEnv {
  if (!rawEnv || rawEnv.trim() === "") {
    return "development";
  }

  const normalized = rawEnv.trim().toLowerCase();
  if (VALID_NODE_ENVS.includes(normalized as NodeEnv)) {
    return normalized as NodeEnv;
  }

  throw new Error(
    `Invalid NODE_ENV configuration: "${rawEnv}". Expected one of: ${VALID_NODE_ENVS.join(", ")}.`
  );
}

export function parseLogLevel(rawLevel: string | undefined, nodeEnv: NodeEnv): LogLevel {
  if (!rawLevel || rawLevel.trim() === "") {
    return nodeEnv === "test" ? "silent" : "info";
  }

  const normalized = rawLevel.trim().toLowerCase();
  if (VALID_LOG_LEVELS.includes(normalized as LogLevel)) {
    return normalized as LogLevel;
  }

  throw new Error(
    `Invalid LOG_LEVEL configuration: "${rawLevel}". Expected one of: ${VALID_LOG_LEVELS.join(", ")}.`
  );
}

function parseBoolean(rawValue: string | undefined, defaultValue = false): boolean {
  if (rawValue === undefined || rawValue.trim() === "") return defaultValue;
  const normalized = rawValue.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return defaultValue;
}

function parseNonNegativeInt(
  rawValue: string | undefined,
  defaultValue: number,
  varName: string
): number {
  if (rawValue === undefined || rawValue.trim() === "") return defaultValue;
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(
      `Invalid ${varName} configuration: "${rawValue}". Expected a non-negative integer.`
    );
  }
  return parsed;
}

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const GROQ_MODEL_PATTERN = /^[A-Za-z0-9._/:+-]{1,120}$/;
const MAX_AI_TIMEOUT_MS = 120_000;

export function parseGroqModel(rawModel: string | undefined): string {
  if (!rawModel || rawModel.trim() === "") {
    return DEFAULT_GROQ_MODEL;
  }
  const trimmed = rawModel.trim();
  if (!GROQ_MODEL_PATTERN.test(trimmed)) {
    throw new Error(
      `Invalid GROQ_MODEL configuration: "${trimmed}". Expected a valid Groq model identifier.`
    );
  }
  return trimmed;
}

export function loadEnv(envSource: NodeJS.ProcessEnv = process.env): EnvConfig {
  const nodeEnv = parseNodeEnv(envSource.NODE_ENV);
  const host =
    envSource.HOST && envSource.HOST.trim() !== "" ? envSource.HOST.trim() : "127.0.0.1";
  const port = parsePort(envSource.PORT, 4000);
  const logLevel = parseLogLevel(envSource.LOG_LEVEL, nodeEnv);

  const rawDbUrl =
    envSource.DATABASE_URL ||
    envSource.SUPABASE_DATABASE_URL ||
    envSource.POSTGRES_URL;
  const databaseUrl = parseDatabaseUrl(rawDbUrl, "DATABASE_URL");

  const rawDirectUrl =
    envSource.DIRECT_DATABASE_URL ||
    envSource.DIRECT_URL ||
    envSource.SUPABASE_DIRECT_DATABASE_URL;
  const directDatabaseUrl = parseDatabaseUrl(rawDirectUrl, "DIRECT_DATABASE_URL");

  const dbMaxConnections = parsePositiveInt(
    envSource.DB_MAX_CONNECTIONS || envSource.DATABASE_MAX_CONNECTIONS,
    10,
    "DB_MAX_CONNECTIONS"
  );
  const dbIdleTimeoutSeconds = parsePositiveInt(
    envSource.DB_IDLE_TIMEOUT_SECONDS || envSource.DATABASE_IDLE_TIMEOUT_SECONDS,
    20,
    "DB_IDLE_TIMEOUT_SECONDS"
  );
  const dbConnectTimeoutSeconds = parsePositiveInt(
    envSource.DB_CONNECT_TIMEOUT_SECONDS || envSource.DATABASE_CONNECT_TIMEOUT_SECONDS,
    10,
    "DB_CONNECT_TIMEOUT_SECONDS"
  );

  // The API needs the Supabase project URL to derive the JWKS endpoint and
  // issuer. `NEXT_PUBLIC_SUPABASE_URL` is reused as a fallback so a single
  // project URL serves both apps; it is a public URL, not a secret.
  const supabaseUrl = parseHttpUrl(
    envSource.SUPABASE_URL || envSource.NEXT_PUBLIC_SUPABASE_URL,
    "SUPABASE_URL"
  );
  const supabaseJwksUrl = parseHttpUrl(envSource.SUPABASE_JWKS_URL, "SUPABASE_JWKS_URL");
  const supabaseJwtIssuer = parseHttpUrl(
    envSource.SUPABASE_JWT_ISSUER,
    "SUPABASE_JWT_ISSUER"
  );
  const supabaseJwtAudience =
    envSource.SUPABASE_JWT_AUDIENCE && envSource.SUPABASE_JWT_AUDIENCE.trim() !== ""
      ? envSource.SUPABASE_JWT_AUDIENCE.trim()
      : "authenticated";

  const trustProxy = parseBoolean(envSource.TRUST_PROXY, false);
  const rateLimitMaxRequests = parsePositiveInt(
    envSource.RATE_LIMIT_MAX_REQUESTS,
    120,
    "RATE_LIMIT_MAX_REQUESTS"
  );
  const rateLimitWindowMs = parsePositiveInt(
    envSource.RATE_LIMIT_WINDOW_MS,
    60_000,
    "RATE_LIMIT_WINDOW_MS"
  );
  const billingEnabled = parseBoolean(envSource.BILLING_ENABLED, false);
  const groqApiKey =
    envSource.GROQ_API_KEY && envSource.GROQ_API_KEY.trim() !== ""
      ? envSource.GROQ_API_KEY.trim()
      : undefined;
  const groqModel = parseGroqModel(envSource.GROQ_MODEL);
  const aiTimeoutMs = parsePositiveInt(envSource.AI_TIMEOUT_MS, 25_000, "AI_TIMEOUT_MS");
  if (aiTimeoutMs > MAX_AI_TIMEOUT_MS) {
    throw new Error(
      `Invalid AI_TIMEOUT_MS configuration: "${aiTimeoutMs}". Expected a value <= ${MAX_AI_TIMEOUT_MS}.`
    );
  }
  const aiFreeDailyLimit = parseNonNegativeInt(
    envSource.AI_FREE_DAILY_LIMIT,
    5,
    "AI_FREE_DAILY_LIMIT"
  );
  const aiProDailyLimit = parseNonNegativeInt(
    envSource.AI_PRO_DAILY_LIMIT,
    50,
    "AI_PRO_DAILY_LIMIT"
  );
  const aiRateLimitPerMinute = parsePositiveInt(
    envSource.AI_RATE_LIMIT_PER_MINUTE,
    10,
    "AI_RATE_LIMIT_PER_MINUTE"
  );

  // Production must fail at startup instead of running with missing persistence
  // or authentication. Development and tests keep the permissive local mode.
  if (nodeEnv === "production") {
    const missing: string[] = [];
    if (!databaseUrl) missing.push("DATABASE_URL");
    const authConfigured = Boolean(supabaseUrl || (supabaseJwksUrl && supabaseJwtIssuer));
    if (!authConfigured) {
      missing.push("SUPABASE_URL (or SUPABASE_JWKS_URL and SUPABASE_JWT_ISSUER)");
    }
    if (missing.length > 0) {
      throw new Error(
        `Missing required production configuration: ${missing.join(", ")}. Set these environment variables before starting the API.`
      );
    }
  }

  return Object.freeze({
    NODE_ENV: nodeEnv,
    HOST: host,
    PORT: port,
    LOG_LEVEL: logLevel,
    DATABASE_URL: databaseUrl,
    DIRECT_DATABASE_URL: directDatabaseUrl,
    DB_MAX_CONNECTIONS: dbMaxConnections,
    DB_IDLE_TIMEOUT_SECONDS: dbIdleTimeoutSeconds,
    DB_CONNECT_TIMEOUT_SECONDS: dbConnectTimeoutSeconds,
    SUPABASE_URL: supabaseUrl,
    SUPABASE_JWKS_URL: supabaseJwksUrl,
    SUPABASE_JWT_ISSUER: supabaseJwtIssuer,
    SUPABASE_JWT_AUDIENCE: supabaseJwtAudience,
    TRUST_PROXY: trustProxy,
    RATE_LIMIT_MAX_REQUESTS: rateLimitMaxRequests,
    RATE_LIMIT_WINDOW_MS: rateLimitWindowMs,
    BILLING_ENABLED: billingEnabled,
    GROQ_API_KEY: groqApiKey,
    GROQ_MODEL: groqModel,
    AI_TIMEOUT_MS: aiTimeoutMs,
    AI_FREE_DAILY_LIMIT: aiFreeDailyLimit,
    AI_PRO_DAILY_LIMIT: aiProDailyLimit,
    AI_RATE_LIMIT_PER_MINUTE: aiRateLimitPerMinute
  });
}

/**
 * Singleton configuration object loaded from process.env
 */
export const env: EnvConfig = loadEnv();

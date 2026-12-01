import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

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
    SUPABASE_JWT_AUDIENCE: supabaseJwtAudience
  });
}

/**
 * Singleton configuration object loaded from process.env
 */
export const env: EnvConfig = loadEnv();

/**
 * Pure frontend configuration validation.
 *
 * Shared by the Vite build config (Node) and the browser runtime, so it must
 * not reference `import.meta.env` or Node APIs. Issue messages only contain
 * variable names, never env values or keys.
 */

export interface FrontendConfigValidation {
  readonly ok: boolean;
  readonly production: boolean;
  readonly issues: readonly string[];
  readonly supabaseUrl: string;
  readonly publishableKey: string;
}

const URL_ENV_VARS = ["VITE_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"] as const;
const KEY_ENV_VARS = [
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
] as const;

function firstValue(
  env: Record<string, string | undefined>,
  names: readonly string[]
): string {
  for (const name of names) {
    const value = env[name];
    if (typeof value === "string" && value.trim() !== "") {
      return value.trim();
    }
  }
  return "";
}

function jwtRole(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export function validateFrontendConfig(
  env: Record<string, string | undefined>,
  options: { production: boolean }
): FrontendConfigValidation {
  const issues: string[] = [];
  const supabaseUrl = firstValue(env, URL_ENV_VARS);
  const publishableKey = firstValue(env, KEY_ENV_VARS);

  if (!supabaseUrl) {
    issues.push(
      "Missing Supabase project URL: set VITE_SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)."
    );
  } else {
    let parsed: URL | null = null;
    try {
      parsed = new URL(supabaseUrl);
    } catch {
      parsed = null;
    }
    if (!parsed || (parsed.protocol !== "https:" && parsed.protocol !== "http:")) {
      issues.push("Supabase project URL must be an absolute http(s) URL.");
    } else if (options.production && parsed.protocol !== "https:") {
      issues.push("Supabase project URL must use https in production.");
    }
  }

  if (!publishableKey) {
    issues.push(
      "Missing Supabase publishable key: set VITE_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)."
    );
  } else if (
    publishableKey.toLowerCase().startsWith("sb_secret_") ||
    jwtRole(publishableKey) === "service_role"
  ) {
    issues.push("Supabase key must be the publishable (anon) key, not a secret key.");
  }

  const ok = issues.length === 0;
  return Object.freeze({
    ok,
    production: options.production,
    issues: Object.freeze(issues),
    supabaseUrl: ok ? supabaseUrl : "",
    publishableKey: ok ? publishableKey : ""
  });
}

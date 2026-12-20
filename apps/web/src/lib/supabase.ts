import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { validateFrontendConfig } from "./config";

/**
 * Browser Supabase client used ONLY for authentication and session handling.
 *
 * All learning data goes through the CodeCraft API. The publishable (anon) key
 * is public by design; the service-role key must never appear in the frontend.
 */

export interface AuthCallbackInfo {
  readonly isAuthCallback: boolean;
  readonly isConfirmation: boolean;
  readonly hasAccessToken: boolean;
  readonly code: string | null;
  readonly tokenHash: string | null;
  readonly type: string | null;
  readonly error: string | null;
  readonly errorCode: string | null;
  readonly errorDescription: string | null;
}

const CONFIRMATION_TYPES = new Set(["signup", "email", "magiclink", "invite"]);

export function parseAuthCallback(href: string): AuthCallbackInfo {
  let parsed: URL;
  try {
    parsed = new URL(href);
  } catch {
    return {
      isAuthCallback: false,
      isConfirmation: false,
      hasAccessToken: false,
      code: null,
      tokenHash: null,
      type: null,
      error: null,
      errorCode: null,
      errorDescription: null,
    };
  }

  const hashQuery = parsed.hash.startsWith("#") ? parsed.hash.slice(1) : parsed.hash;
  const hashParams = new URLSearchParams(hashQuery);

  const readParam = (name: string): string | null => {
    const fromHash = hashParams.get(name);
    if (fromHash !== null && fromHash !== "") return fromHash;
    const fromSearch = parsed.searchParams.get(name);
    return fromSearch !== null && fromSearch !== "" ? fromSearch : null;
  };

  const hasAccessToken = Boolean(readParam("access_token"));
  const code = readParam("code");
  const tokenHash = readParam("token_hash");
  const type = readParam("type");
  const error = readParam("error");
  const errorCode = readParam("error_code");
  const errorDescription = readParam("error_description");

  const isAuthCallback = Boolean(
    hasAccessToken || code || tokenHash || error || errorCode || errorDescription
  );
  const isConfirmation = Boolean(
    (hasAccessToken || code || tokenHash) && (!type || CONFIRMATION_TYPES.has(type))
  );

  return {
    isAuthCallback,
    isConfirmation,
    hasAccessToken,
    code,
    tokenHash,
    type,
    error,
    errorCode,
    errorDescription,
  };
}

export function clearAuthParamsFromUrl(): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    const authQueryKeys = [
      "code",
      "token_hash",
      "type",
      "error",
      "error_code",
      "error_description",
      "flow_id",
    ];
    let changed = false;
    for (const key of authQueryKeys) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }

    if (url.hash) {
      const hashParams = new URLSearchParams(url.hash.slice(1));
      if (
        hashParams.has("access_token") ||
        hashParams.has("refresh_token") ||
        hashParams.has("error") ||
        hashParams.has("error_code") ||
        hashParams.has("error_description")
      ) {
        url.hash = "";
        changed = true;
      }
    }

    if (changed) {
      window.history.replaceState(window.history.state, "", url.toString());
    }
  } catch {
    // Ignore history errors in restricted environments.
  }
}

// Capture URL callback parameters synchronously BEFORE GoTrueClient._initialize()
// clears window.location.hash or query parameters.
let pendingInitialCallback: AuthCallbackInfo | null =
  typeof window !== "undefined" ? parseAuthCallback(window.location.href) : null;

export function peekInitialAuthCallback(): AuthCallbackInfo | null {
  return pendingInitialCallback;
}

export function clearInitialAuthCallback(): void {
  pendingInitialCallback = null;
}

const frontendConfig = validateFrontendConfig(
  import.meta.env as unknown as Record<string, string | undefined>,
  { production: Boolean(import.meta.env.PROD) }
);

const url = frontendConfig.supabaseUrl;
const publishableKey = frontendConfig.publishableKey;

export const isSupabaseConfigured = frontendConfig.ok;
export const frontendConfigIssues = frontendConfig.issues;
/** True when a production build cannot use cloud authentication. */
export const isProductionConfigError =
  frontendConfig.production && !frontendConfig.ok;

if (isProductionConfigError) {
  console.error(
    ["CodeCraft production configuration is invalid:", ...frontendConfig.issues].join("\n")
  );
}

function createBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;

  try {
    return createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: `sb-${new URL(url).hostname.split(".")[0]}-auth-token`
      }
    });
  } catch {
    return null;
  }
}

export const supabase = createBrowserClient();

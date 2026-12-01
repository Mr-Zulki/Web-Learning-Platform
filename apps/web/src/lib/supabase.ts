import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client used ONLY for authentication and session handling.
 *
 * All learning data goes through the CodeCraft API. The publishable (anon) key
 * is public by design; the service-role key must never appear in the frontend.
 */

const url =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined)?.trim() ||
  "";

const publishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  "";

export const isSupabaseConfigured = Boolean(url && publishableKey);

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

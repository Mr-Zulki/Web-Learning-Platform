import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import type { EmailOtpType, User as SupabaseUser } from "@supabase/supabase-js";
import type { MeResponse } from "@codecraft/shared";
import { CURRICULUM } from "../content";
import type { EditorFiles, Plan, User, UserProgress } from "./types";
import { bestStreak, computeStreak, todayKey } from "./stats";
import {
  clearAuthParamsFromUrl,
  clearInitialAuthCallback,
  isProductionConfigError,
  isSupabaseConfigured,
  peekInitialAuthCallback,
  supabase,
  type AuthCallbackInfo
} from "./supabase";
import { api, ApiRequestError } from "./api";
import { enqueueSync, flushSyncQueue, listSyncOps, type SyncOp } from "./sync-queue";

const DB_KEY = "codecraft.db.v1";
const DRAFT_KEY = "codecraft.drafts.v1";
const HASH_SALT = "codecraft.local.v1";

type UserRecord = User & { passwordHash: string };

type Database = {
  users: UserRecord[];
  sessionId: string | null;
};

type AuthResult = {
  ok: boolean;
  error?: string;
  needsConfirmation?: boolean;
  message?: string;
};

export type AuthNotice = {
  kind: "success" | "error";
  message: string;
};

type StoreValue = {
  user: User | null;
  signedIn: boolean;
  /** True when the signed-in user's data comes from the server account. */
  cloudSync: boolean;
  /** False only while the initial Supabase session lookup is in flight. */
  authReady: boolean;
  meLoading: boolean;
  meError: string | null;
  retryMe: () => void;
  authNotice: AuthNotice | null;
  clearAuthNotice: () => void;
  callbackRedirectTo: string | null;
  clearCallbackRedirectTo: () => void;
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInAsGuest: () => void;
  signOut: () => void;
  setPlan: (plan: Plan) => void;
  recordRun: (challengeId: string, passed: number, total: number) => void;
  addSeconds: (seconds: number) => void;
  getDraft: (challengeId: string) => EditorFiles | null;
  saveDraft: (challengeId: string, files: EditorFiles) => void;
  resetDraft: (challengeId: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function emptyProgress(): UserProgress {
  return { solved: {}, completed: {}, runs: 0, seconds: 0, activity: {}, streakBest: 0 };
}

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

function weakHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

async function digestPassword(password: string): Promise<string> {
  const payload = `${HASH_SALT}:${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  return weakHash(payload);
}

function seedDemoActivity(): Record<string, number> {
  const pattern = [0, 2, 3, 5, 0, 1, 6, 3, 7, 12, 6, 2, 0, 4, 8, 14, 11, 7, 3, 2, 0, 4, 9, 15, 18, 5, 9, 15];
  const activity: Record<string, number> = {};
  const today = new Date();
  pattern.forEach((count, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (pattern.length - 1 - index));
    activity[todayKey(date)] = count;
  });
  return activity;
}

function createDemoUser(): UserRecord {
  const solved: Record<string, number> = {};
  const completed: Record<string, string> = {};
  CURRICULUM.slice(0, 3).forEach((module, moduleIndex) => {
    module.challenges.forEach((challenge, challengeIndex) => {
      solved[challenge.id] = challenge.assertions.length;
      const date = new Date();
      date.setDate(date.getDate() - (8 - moduleIndex * 2 - Math.min(challengeIndex, 1)));
      completed[challenge.id] = date.toISOString();
    });
  });

  const firstOfModule4 = CURRICULUM[3].challenges[0];
  const secondOfModule4 = CURRICULUM[3].challenges[1];
  solved[firstOfModule4.id] = firstOfModule4.assertions.length;
  completed[firstOfModule4.id] = new Date(Date.now() - 1000 * 60 * 90).toISOString();
  solved[secondOfModule4.id] = 2;

  return {
    id: "demo-sarah",
    name: "Sarah M.",
    email: "sarah@codecraft.dev",
    plan: "pro",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 9).toISOString(),
    isGuest: false,
    passwordHash: weakHash(`${HASH_SALT}:codecraft`),
    progress: {
      solved,
      completed,
      runs: 52,
      seconds: 3.2 * 3600,
      activity: seedDemoActivity(),
      streakBest: 7,
    },
  };
}

function loadDatabase(): Database {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Database;
      if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) return parsed;
    }
  } catch {
    // Corrupt storage — rebuild.
  }
  return { users: [createDemoUser()], sessionId: null };
}

function loadDrafts(): Record<string, EditorFiles> {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return JSON.parse(raw) as Record<string, EditorFiles>;
  } catch {
    // ignore
  }
  return {};
}

function validateSignUp(name: string, email: string, password: string): AuthResult {
  if (name.trim().length < 2) return { ok: false, error: "Please enter your full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase())) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (password.length < 8) return { ok: false, error: "Passwords need at least 8 characters." };
  return { ok: true };
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "That email or password is not correct.";
  if (lower.includes("email not confirmed")) return "Confirm your email address before signing in.";
  if (lower.includes("already registered") || lower.includes("already been registered")) {
    return "An account with that email already exists.";
  }
  if (lower.includes("rate limit") || lower.includes("too many") || lower.includes("429")) {
    return "Too many authentication attempts. Please wait a moment before trying again.";
  }
  if (lower.includes("password")) return "Passwords need at least 8 characters.";
  if (lower.includes("email") || lower.includes("invalid_email")) {
    return "Supabase rejected this email address. Check the address and try again.";
  }
  if (lower.includes("fetch") || lower.includes("network")) {
    return "Could not reach the authentication service. Check your connection and try again.";
  }
  return "We could not complete that request. Please try again.";
}

function mapCallbackError(callback: Partial<AuthCallbackInfo>, fallbackMessage?: string): string {
  const combined = `${callback.errorCode ?? ""} ${callback.error ?? ""} ${callback.errorDescription ?? ""} ${fallbackMessage ?? ""}`.toLowerCase();
  if (combined.includes("expired") || combined.includes("otp_expired")) {
    return "Your confirmation link has expired or was already used. Sign in below or create a new account.";
  }
  if (combined.includes("code verifier") || combined.includes("pkce")) {
    return "Confirmation could not finish in this browser session. Please sign in with your email and password.";
  }
  if (combined.includes("access_denied") || combined.includes("invalid")) {
    return "That confirmation link is invalid or has already been used. Please sign in below.";
  }
  return "We could not complete email confirmation. Please sign in with your email and password.";
}

const VERIFY_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email"
]);

function applyRun(
  progress: UserProgress,
  challengeId: string,
  passed: number,
  total: number,
  activityDate: string
): UserProgress {
  const solved = {
    ...progress.solved,
    [challengeId]: Math.max(progress.solved[challengeId] ?? 0, passed)
  };
  const completed = { ...progress.completed };
  if (passed >= total && !completed[challengeId]) completed[challengeId] = new Date().toISOString();
  const activity = { ...progress.activity, [activityDate]: (progress.activity[activityDate] ?? 0) + 1 };
  return {
    ...progress,
    solved,
    completed,
    activity,
    runs: progress.runs + 1,
    streakBest: Math.max(progress.streakBest, bestStreak(activity), computeStreak(activity))
  };
}

/**
 * Overlay unsent write-ahead operations on freshly loaded server data.
 *
 * This is what prevents a failed save from disappearing after a refresh: the
 * UI renders the queued change immediately, then the queue is flushed and the
 * idempotent operation reaches the API.
 */
function applyQueuedOps(snapshot: MeResponse, userId: string): MeResponse {
  const ops = listSyncOps(userId);
  if (ops.length === 0) return snapshot;

  let next = snapshot;
  for (const op of ops) {
    switch (op.kind) {
      case "run":
        next = {
          ...next,
          user: {
            ...next.user,
            progress: applyRun(
              next.user.progress,
              op.input.challengeId,
              op.input.passed,
              op.input.total,
              op.input.activityDate ?? todayKey()
            )
          }
        };
        break;
      case "time":
        next = {
          ...next,
          user: {
            ...next.user,
            progress: {
              ...next.user.progress,
              seconds: Math.max(next.user.progress.seconds, op.seconds)
            }
          }
        };
        break;
      case "draft":
        next = {
          ...next,
          drafts: { ...next.drafts, [op.challengeId]: op.files }
        };
        break;
      case "draft-reset": {
        const drafts = { ...next.drafts };
        delete drafts[op.challengeId];
        next = { ...next, drafts };
        break;
      }
      case "plan":
        // Plan entitlements are strictly server-authoritative; ignore any legacy
        // or tampered client-side queued plan op.
        break;
    }
  }

  return next;
}

function StoreProviderInner({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [db, setDb] = useState<Database>(loadDatabase);
  const [drafts, setDrafts] = useState<Record<string, EditorFiles>>(loadDrafts);
  const [sessionUser, setSessionUser] = useState<SupabaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState<AuthNotice | null>(null);
  const [callbackRedirectTo, setCallbackRedirectTo] = useState<string | null>(null);

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);
  const clearCallbackRedirectTo = useCallback(() => setCallbackRedirectTo(null), []);

  const activeUserId = sessionUser?.id ?? null;
  // Local/demo fallback is only available outside a misconfigured production build.
  const localModeAllowed = !isProductionConfigError;

  // Legacy/demo mode keeps the original local account and demo experience.
  // Authenticated (Supabase) users never read or write learning data here.
  useEffect(() => {
    // Authenticated users never persist learning data locally; this key is
    // only the legacy/demo experience and the visual-test fixture.
    if (activeUserId || !localModeAllowed) return;
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // Storage full or unavailable — keep the in-memory session working.
    }
  }, [db, activeUserId, localModeAllowed]);

  useEffect(() => {
    if (activeUserId || !localModeAllowed) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
    } catch {
      // ignore
    }
  }, [drafts, activeUserId, localModeAllowed]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthReady(true);
      return;
    }

    let active = true;
    // Never leave the whole application blank forever if session recovery
    // stalls on a slow network. A late result still updates the session.
    const fallback = window.setTimeout(() => {
      if (active) setAuthReady(true);
    }, 8_000);

    const completeAuthInit = async () => {
      const callback = peekInitialAuthCallback();
      try {
        const { data, error: sessionError } = await client.auth.getSession();
        if (!active) return;

        if (callback?.isAuthCallback) {
          if (callback.error || callback.errorCode || callback.errorDescription) {
            clearInitialAuthCallback();
            clearAuthParamsFromUrl();
            setSessionUser(data.session?.user ?? null);
            setAuthNotice({
              kind: "error",
              message: mapCallbackError(callback)
            });
            if (!data.session && window.location.pathname !== "/auth") {
              setCallbackRedirectTo("/auth");
            }
            return;
          }

          if (callback.tokenHash && callback.type) {
            const otpType = VERIFY_OTP_TYPES.has(callback.type as EmailOtpType)
              ? (callback.type as EmailOtpType)
              : "email";
            const { data: verifyData, error: verifyError } = await client.auth.verifyOtp({
              token_hash: callback.tokenHash,
              type: otpType
            });
            if (!active) return;
            clearInitialAuthCallback();
            clearAuthParamsFromUrl();

            if (verifyError) {
              setSessionUser(null);
              setAuthNotice({
                kind: "error",
                message: mapCallbackError(callback, verifyError.message)
              });
              if (window.location.pathname !== "/auth") {
                setCallbackRedirectTo("/auth");
              }
              return;
            }

            if (verifyData.session) {
              setSessionUser(verifyData.session.user);
              setAuthNotice({
                kind: "success",
                message: "Email confirmed! You are now signed in."
              });
              if (window.location.pathname === "/" || window.location.pathname === "/auth") {
                setCallbackRedirectTo("/dashboard");
              }
              return;
            }

            setSessionUser(null);
            setAuthNotice({
              kind: "success",
              message: "Email confirmed! Please sign in to continue."
            });
            if (window.location.pathname !== "/auth") {
              setCallbackRedirectTo("/auth");
            }
            return;
          }

          if (data.session) {
            clearInitialAuthCallback();
            clearAuthParamsFromUrl();
            setSessionUser(data.session.user);
            if (callback.isConfirmation) {
              setAuthNotice({
                kind: "success",
                message: "Email confirmed! You are now signed in."
              });
            }
            if (window.location.pathname === "/" || window.location.pathname === "/auth") {
              setCallbackRedirectTo("/dashboard");
            }
            return;
          }

          if (callback.code) {
            const { data: exchangeData, error: exchangeError } =
              await client.auth.exchangeCodeForSession(callback.code);
            if (!active) return;
            clearInitialAuthCallback();
            clearAuthParamsFromUrl();

            if (exchangeData.session) {
              setSessionUser(exchangeData.session.user);
              setAuthNotice({
                kind: "success",
                message: "Email confirmed! You are now signed in."
              });
              if (window.location.pathname === "/" || window.location.pathname === "/auth") {
                setCallbackRedirectTo("/dashboard");
              }
              return;
            }

            setSessionUser(null);
            setAuthNotice({
              kind: "error",
              message: mapCallbackError(callback, exchangeError?.message)
            });
            if (window.location.pathname !== "/auth") {
              setCallbackRedirectTo("/auth");
            }
            return;
          }

          clearInitialAuthCallback();
          clearAuthParamsFromUrl();
          setSessionUser(null);
          setAuthNotice({
            kind: "error",
            message: mapCallbackError(callback, sessionError?.message)
          });
          if (window.location.pathname !== "/auth") {
            setCallbackRedirectTo("/auth");
          }
          return;
        }

        setSessionUser(data.session?.user ?? null);
      } catch (err) {
        if (!active) return;
        if (callback?.isAuthCallback) {
          clearInitialAuthCallback();
          clearAuthParamsFromUrl();
          setAuthNotice({
            kind: "error",
            message: mapCallbackError(callback, err instanceof Error ? err.message : undefined)
          });
          if (window.location.pathname !== "/auth") {
            setCallbackRedirectTo("/auth");
          }
        }
      } finally {
        if (active) {
          window.clearTimeout(fallback);
          setAuthReady(true);
        }
      }
    };

    void completeAuthInit();

    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      // Defer out of Supabase's auth lock before any React state update that
      // can trigger another Supabase call (session read for the API token).
      window.setTimeout(() => {
        if (!active) return;
        setSessionUser(nextUser);
        setAuthReady(true);
      }, 0);
    });

    return () => {
      active = false;
      window.clearTimeout(fallback);
      listener.subscription.unsubscribe();
    };
  }, []);

  const meQuery = useQuery<MeResponse>({
    queryKey: ["me", activeUserId],
    queryFn: async () => {
      const snapshot = await api.getMe();
      return activeUserId ? applyQueuedOps(snapshot, activeUserId) : snapshot;
    },
    enabled: Boolean(activeUserId),
    // Server data is authoritative. Refetch on focus so another browser's
    // newer writes are not hidden by an endless client cache.
    staleTime: 0,
    gcTime: 30 * 60 * 1000,
    retry: (failureCount, error) => {
      if (failureCount >= 2) return false;
      // A missing route is a deployment/configuration problem, not a transient
      // failure. Retrying it only floods the browser console with 404s.
      if (error instanceof ApiRequestError) {
        return error.status === 0 || error.status === 429 || error.status >= 500;
      }
      return true;
    },
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 4000)
  });

  const previousUserId = useRef<string | null>(null);
  useEffect(() => {
    const previous = previousUserId.current;
    if (previous && previous !== activeUserId) {
      void queryClient.cancelQueries({ queryKey: ["me", previous] });
      queryClient.removeQueries({ queryKey: ["me", previous] });
    }
    previousUserId.current = activeUserId;
  }, [activeUserId, queryClient]);

  // A token that cannot be refreshed is a real sign-out, not an API outage.
  useEffect(() => {
    if (!(meQuery.error instanceof ApiRequestError) || meQuery.error.status !== 401) return;
    setSessionUser(null);
    void queryClient.cancelQueries({ queryKey: ["me"] });
    queryClient.removeQueries({ queryKey: ["me"] });
    void supabase?.auth.signOut().catch(() => undefined);
  }, [meQuery.error, queryClient]);

  const updateRemoteData = useCallback(
    (userId: string, updater: (data: MeResponse) => MeResponse) => {
      queryClient.setQueryData<MeResponse>(["me", userId], (previous) =>
        previous ? updater(previous) : previous
      );
    },
    [queryClient]
  );

  const flushing = useRef(new Map<string, Promise<void>>());

  const flush = useCallback(
    (userId: string): Promise<void> => {
      const running = flushing.current.get(userId);
      if (running) return running;

      const task = flushSyncQueue(userId, async (op: SyncOp) => {
        switch (op.kind) {
          case "run":
            await api.recordRun(op.input);
            return;
          case "time":
            await api.setTimeSpent(op.seconds);
            return;
          case "draft":
            await api.saveDraft(op.challengeId, op.files);
            return;
          case "draft-reset":
            await api.deleteDraft(op.challengeId);
            return;
          case "plan":
            // Never replay self-service plan upgrades from client storage.
            return;
        }
      }).finally(() => {
        flushing.current.delete(userId);
      });

      flushing.current.set(userId, task);
      return task;
    },
    []
  );

  const localUser = useMemo(() => {
    if (!localModeAllowed || !db.sessionId) return null;
    const record = db.users.find((candidate) => candidate.id === db.sessionId);
    if (!record) return null;
    const { passwordHash: _passwordHash, ...rest } = record;
    return rest;
  }, [db, localModeAllowed]);

  // Cloud sync is true only for a verified Supabase session. Local/demo users
  // and misconfigured builds can never report cloud sync.
  const cloudSync = Boolean(activeUserId && supabase && isSupabaseConfigured);
  const user = activeUserId
    ? cloudSync
      ? meQuery.data?.user ?? null
      : null
    : localUser;
  const remoteDrafts = cloudSync ? meQuery.data?.drafts ?? {} : {};

  useEffect(() => {
    if (!activeUserId || !meQuery.data) return;
    void flush(activeUserId);
  }, [activeUserId, meQuery.data, flush]);

  useEffect(() => {
    if (!activeUserId) return;
    const retry = () => {
      void flush(activeUserId);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") retry();
    };

    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(retry, 30_000);

    return () => {
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [activeUserId, flush]);

  const updateCurrentUser = useCallback((updater: (record: UserRecord) => UserRecord) => {
    setDb((previous) => ({
      ...previous,
      users: previous.users.map((record) => (record.id === previous.sessionId ? updater(record) : record)),
    }));
  }, []);

  const loadRemote = useCallback(
    async (userId: string) => {
      try {
        const snapshot = await api.getMe();
        queryClient.setQueryData<MeResponse>(["me", userId], applyQueuedOps(snapshot, userId));
      } catch (error) {
        // The session is valid but the API is unreachable. TanStack Query
        // keeps retrying; the UI stays blank rather than showing fake data.
        console.warn("CodeCraft could not load account data.", error);
      }
    },
    [queryClient]
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string): Promise<AuthResult> => {
      if (isProductionConfigError) {
        return { ok: false, error: "Authentication is not configured in this deployment." };
      }
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      const validation = validateSignUp(cleanName, cleanEmail, password);
      if (!validation.ok) return validation;

      if (!supabase) {
        const record: UserRecord = {
          id: randomId(),
          name: cleanName,
          email: cleanEmail,
          plan: "free",
          createdAt: new Date().toISOString(),
          isGuest: false,
          passwordHash: await digestPassword(password),
          progress: emptyProgress(),
        };

        let outcome: AuthResult = { ok: true };
        setDb((previous) => {
          if (previous.users.some((candidate) => candidate.email === cleanEmail)) {
            outcome = { ok: false, error: "An account with that email already exists." };
            return previous;
          }
          return { users: [...previous.users, record], sessionId: record.id };
        });
        return outcome;
      }

      const emailRedirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { name: cleanName },
          emailRedirectTo
        },
      });

      if (error) return { ok: false, error: mapAuthError(error.message) };

      if (
        !data.session &&
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return {
          ok: false,
          error: "An account with that email already exists."
        };
      }

      if (!data.session) {
        return {
          ok: true,
          needsConfirmation: true,
          message: "Check your email inbox and click the confirmation link to continue.",
        };
      }

      await loadRemote(data.session.user.id);
      setSessionUser(data.session.user);
      return { ok: true };
    },
    [loadRemote]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      if (isProductionConfigError) {
        return { ok: false, error: "Authentication is not configured in this deployment." };
      }
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) return { ok: false, error: "Enter your email address." };
      if (!password) return { ok: false, error: "Enter your password." };

      if (!supabase) {
        const record = db.users.find((candidate) => candidate.email === cleanEmail);
        if (!record) return { ok: false, error: "No account found for that email." };
        const hash = await digestPassword(password);
        if (hash !== record.passwordHash) return { ok: false, error: "That password does not match." };
        setDb((previous) => ({ ...previous, sessionId: record.id }));
        return { ok: true };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) return { ok: false, error: mapAuthError(error.message) };

      await loadRemote(data.user.id);
      setSessionUser(data.user);
      return { ok: true };
    },
    [db.users, loadRemote]
  );

  const signInAsGuest = useCallback(() => {
    if (activeUserId || isProductionConfigError) return;
    setDb((previous) => {
      const demo = previous.users.find((candidate) => candidate.email === "sarah@codecraft.dev") ?? createDemoUser();
      const users = previous.users.some((candidate) => candidate.id === demo.id)
        ? previous.users
        : [...previous.users, demo];
      return { users, sessionId: demo.id };
    });
  }, [activeUserId]);

  const signOut = useCallback(() => {
    if (supabase && activeUserId) {
      void supabase.auth.signOut().catch(() => undefined);
    }
    setSessionUser(null);
    // Cancel in-flight account reads and drop every cached account snapshot so
    // a later user can never receive the previous user's data.
    void queryClient.cancelQueries({ queryKey: ["me"] });
    queryClient.removeQueries({ queryKey: ["me"] });
    setDb((previous) => ({ ...previous, sessionId: null }));
  }, [activeUserId, queryClient]);

  const setPlan = useCallback(
    (plan: Plan) => {
      if (activeUserId) {
        // Cloud plans are server-authoritative; never optimistically fake an upgrade.
        return;
      }
      updateCurrentUser((record) => ({ ...record, plan }));
    },
    [activeUserId, updateCurrentUser]
  );

  const recordRun = useCallback(
    (challengeId: string, passed: number, total: number) => {
      if (activeUserId) {
        const activityDate = todayKey();
        updateRemoteData(activeUserId, (data) => ({
          ...data,
          user: {
            ...data.user,
            progress: applyRun(data.user.progress, challengeId, passed, total, activityDate)
          }
        }));
        enqueueSync({
          userId: activeUserId,
          kind: "run",
          input: {
            runId: randomId(),
            challengeId,
            passed,
            total,
            activityDate
          }
        });
        void flush(activeUserId);
        return;
      }

      updateCurrentUser((record) => ({
        ...record,
        progress: applyRun(record.progress, challengeId, passed, total, todayKey())
      }));
    },
    [activeUserId, flush, updateCurrentUser, updateRemoteData]
  );

  const addSeconds = useCallback(
    (seconds: number) => {
      if (seconds <= 0) return;

      if (activeUserId) {
        const current = queryClient.getQueryData<MeResponse>(["me", activeUserId]);
        const nextSeconds = (current?.user.progress.seconds ?? 0) + seconds;
        updateRemoteData(activeUserId, (data) => ({
          ...data,
          user: {
            ...data.user,
            progress: { ...data.user.progress, seconds: data.user.progress.seconds + seconds }
          }
        }));
        enqueueSync({ userId: activeUserId, kind: "time", seconds: nextSeconds });
        void flush(activeUserId);
        return;
      }

      updateCurrentUser((record) => ({
        ...record,
        progress: { ...record.progress, seconds: record.progress.seconds + seconds },
      }));
    },
    [activeUserId, flush, queryClient, updateCurrentUser, updateRemoteData]
  );

  const draftKeyFor = useCallback(
    (challengeId: string) => `${localUser?.id ?? "anon"}:${challengeId}`,
    [localUser?.id]
  );

  const getDraft = useCallback(
    (challengeId: string) => {
      if (activeUserId) return remoteDrafts[challengeId] ?? null;
      return drafts[draftKeyFor(challengeId)] ?? null;
    },
    [activeUserId, drafts, draftKeyFor, remoteDrafts]
  );

  const saveDraft = useCallback(
    (challengeId: string, files: EditorFiles) => {
      if (activeUserId) {
        updateRemoteData(activeUserId, (data) => ({
          ...data,
          drafts: { ...data.drafts, [challengeId]: files }
        }));
        enqueueSync({ userId: activeUserId, kind: "draft", challengeId, files });
        void flush(activeUserId);
        return;
      }
      setDrafts((previous) => ({ ...previous, [draftKeyFor(challengeId)]: files }));
    },
    [activeUserId, draftKeyFor, flush, updateRemoteData]
  );

  const resetDraft = useCallback(
    (challengeId: string) => {
      if (activeUserId) {
        updateRemoteData(activeUserId, (data) => {
          const next = { ...data.drafts };
          delete next[challengeId];
          return { ...data, drafts: next };
        });
        enqueueSync({ userId: activeUserId, kind: "draft-reset", challengeId });
        void flush(activeUserId);
        return;
      }
      setDrafts((previous) => {
        const next = { ...previous };
        delete next[draftKeyFor(challengeId)];
        return next;
      });
    },
    [activeUserId, draftKeyFor, flush, updateRemoteData]
  );

  const meLoading = Boolean(activeUserId) && !meQuery.data && !meQuery.isError;
  const meError =
    activeUserId && meQuery.isError
      ? meQuery.error instanceof Error
        ? meQuery.error.message
        : "The CodeCraft service is temporarily unavailable."
      : null;
  const retryMe = useCallback(() => {
    void meQuery.refetch();
  }, [meQuery]);

  const value: StoreValue = {
    user,
    signedIn: activeUserId ? true : Boolean(localUser),
    cloudSync,
    authReady,
    meLoading,
    meError,
    retryMe,
    authNotice,
    clearAuthNotice,
    callbackRedirectTo,
    clearCallbackRedirectTo,
    signUp,
    signIn,
    signInAsGuest,
    signOut,
    setPlan,
    recordRun,
    addSeconds,
    getDraft,
    saveDraft,
    resetDraft,
  };

  return (
    <StoreContext.Provider value={value}>
      {authReady ? children : null}
    </StoreContext.Provider>
  );
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 2,
            retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 4000),
            refetchOnWindowFocus: true
          }
        }
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <StoreProviderInner>{children}</StoreProviderInner>
    </QueryClientProvider>
  );
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside <StoreProvider>");
  return value;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { CURRICULUM } from "../content";
import type { EditorFiles, Plan, User, UserProgress } from "./types";
import { bestStreak, computeStreak, todayKey } from "./stats";

const DB_KEY = "codecraft.db.v1";
const DRAFT_KEY = "codecraft.drafts.v1";
const HASH_SALT = "codecraft.local.v1";

type UserRecord = User & { passwordHash: string };

type Database = {
  users: UserRecord[];
  sessionId: string | null;
};

type AuthResult = { ok: boolean; error?: string };

type StoreValue = {
  user: User | null;
  signedIn: boolean;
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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(loadDatabase);
  const [drafts, setDrafts] = useState<Record<string, EditorFiles>>(loadDrafts);

  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // Storage full or unavailable — keep the in-memory session working.
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
    } catch {
      // ignore
    }
  }, [drafts]);

  const user = useMemo(() => {
    if (!db.sessionId) return null;
    const record = db.users.find((candidate) => candidate.id === db.sessionId);
    if (!record) return null;
    const { passwordHash: _passwordHash, ...rest } = record;
    return rest;
  }, [db]);

  const updateCurrentUser = useCallback((updater: (record: UserRecord) => UserRecord) => {
    setDb((previous) => ({
      ...previous,
      users: previous.users.map((record) => (record.id === previous.sessionId ? updater(record) : record)),
    }));
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string): Promise<AuthResult> => {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (cleanName.length < 2) return { ok: false, error: "Please enter your full name." };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) return { ok: false, error: "Enter a valid email address." };
      if (password.length < 8) return { ok: false, error: "Passwords need at least 8 characters." };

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
    },
    [],
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      const record = db.users.find((candidate) => candidate.email === cleanEmail);
      if (!record) return { ok: false, error: "No account found for that email." };
      const hash = await digestPassword(password);
      if (hash !== record.passwordHash) return { ok: false, error: "That password does not match." };
      setDb((previous) => ({ ...previous, sessionId: record.id }));
      return { ok: true };
    },
    [db.users],
  );

  const signInAsGuest = useCallback(() => {
    setDb((previous) => {
      const demo = previous.users.find((candidate) => candidate.email === "sarah@codecraft.dev") ?? createDemoUser();
      const users = previous.users.some((candidate) => candidate.id === demo.id)
        ? previous.users
        : [...previous.users, demo];
      return { users, sessionId: demo.id };
    });
  }, []);

  const signOut = useCallback(() => {
    setDb((previous) => ({ ...previous, sessionId: null }));
  }, []);

  const setPlan = useCallback(
    (plan: Plan) => {
      updateCurrentUser((record) => ({ ...record, plan }));
    },
    [updateCurrentUser],
  );

  const recordRun = useCallback(
    (challengeId: string, passed: number, total: number) => {
      const dateKey = todayKey();
      updateCurrentUser((record) => {
        const progress = record.progress;
        const solved = { ...progress.solved, [challengeId]: Math.max(progress.solved[challengeId] ?? 0, passed) };
        const completed = { ...progress.completed };
        if (passed >= total && !completed[challengeId]) completed[challengeId] = new Date().toISOString();
        const activity = { ...progress.activity, [dateKey]: (progress.activity[dateKey] ?? 0) + 1 };
        return {
          ...record,
          progress: {
            ...progress,
            solved,
            completed,
            activity,
            runs: progress.runs + 1,
            streakBest: Math.max(progress.streakBest, bestStreak(activity), computeStreak(activity)),
          },
        };
      });
    },
    [updateCurrentUser],
  );

  const addSeconds = useCallback(
    (seconds: number) => {
      if (seconds <= 0) return;
      updateCurrentUser((record) => ({
        ...record,
        progress: { ...record.progress, seconds: record.progress.seconds + seconds },
      }));
    },
    [updateCurrentUser],
  );

  const draftKeyFor = useCallback(
    (challengeId: string) => `${user?.id ?? "anon"}:${challengeId}`,
    [user?.id],
  );

  const getDraft = useCallback(
    (challengeId: string) => drafts[draftKeyFor(challengeId)] ?? null,
    [drafts, draftKeyFor],
  );

  const saveDraft = useCallback(
    (challengeId: string, files: EditorFiles) => {
      setDrafts((previous) => ({ ...previous, [draftKeyFor(challengeId)]: files }));
    },
    [draftKeyFor],
  );

  const resetDraft = useCallback(
    (challengeId: string) => {
      setDrafts((previous) => {
        const next = { ...previous };
        delete next[draftKeyFor(challengeId)];
        return next;
      });
    },
    [draftKeyFor],
  );

  const value: StoreValue = {
    user,
    signedIn: Boolean(user),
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

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside <StoreProvider>");
  return value;
}

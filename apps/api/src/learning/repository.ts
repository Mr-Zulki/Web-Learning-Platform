import { and, eq, sql } from "drizzle-orm";
import type {
  EditorFiles,
  Plan,
  RecordRunRequest,
  User,
  UserProgress
} from "@codecraft/shared";
import {
  bestStreak,
  computeStreak,
  createEmptyUserProgress,
  formatDateKey
} from "@codecraft/shared";
import type { AuthenticatedUser } from "../auth/index.js";
import {
  activity,
  categorizeDatabaseError,
  completions,
  drafts,
  getDb,
  initDb,
  isDbInitialized,
  profiles,
  progress,
  projectProgress,
  runs,
  type AppDatabase
} from "../db/index.js";
import { ApiError } from "../errors/index.js";
import type { LearningRepository, LearningSnapshot } from "./types.js";

const MAX_SECONDS = 60 * 60 * 24 * 365 * 10;
const DATABASE_UNAVAILABLE_CODE = "database_unavailable";
const TRANSIENT_DB_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EPIPE",
  "CONNECTION_CLOSED",
  "CONNECTION_ENDED",
  "CONNECTION_DESTROYED",
  "CONNECT_TIMEOUT"
]);

function isDatabaseOutageError(error: unknown, depth = 0): boolean {
  if (!error || typeof error !== "object" || depth > 5) return false;
  const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  if (TRANSIENT_DB_ERROR_CODES.has(code)) return true;
  const message = error instanceof Error ? error.message : String(error);
  if (categorizeDatabaseError(message) !== "query_failed") return true;

  if ("cause" in error && error.cause && isDatabaseOutageError(error.cause, depth + 1)) {
    return true;
  }
  if (
    "errors" in error &&
    Array.isArray((error as { errors?: unknown[] }).errors) &&
    (error as { errors: unknown[] }).errors.some((nested) =>
      isDatabaseOutageError(nested, depth + 1)
    )
  ) {
    return true;
  }
  return false;
}

export interface LearningRepositoryOptions {
  /** Override database lookup (used in tests for unconfigured/outage paths). */
  getDb?: () => AppDatabase;
}

function resolveDb(customGetDb?: () => AppDatabase): AppDatabase {
  if (customGetDb) {
    try {
      return customGetDb();
    } catch (error) {
      if (isDatabaseOutageError(error)) {
        throw ApiError.serviceUnavailable("Database is unavailable.", DATABASE_UNAVAILABLE_CODE);
      }
      throw error;
    }
  }
  if (isDbInitialized()) {
    return getDb();
  }
  try {
    return initDb().db;
  } catch (error) {
    if (isDatabaseOutageError(error)) {
      throw ApiError.serviceUnavailable("Database is unavailable.", DATABASE_UNAVAILABLE_CODE);
    }
    throw error;
  }
}

async function withDbErrorHandling<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (isDatabaseOutageError(error)) {
      throw ApiError.serviceUnavailable("Database is unavailable.", DATABASE_UNAVAILABLE_CODE);
    }
    throw error;
  }
}

function firstNameFromEmail(email: string): string {
  const localPart = email.includes("@") ? email.slice(0, email.indexOf("@")) : email;
  const cleaned = localPart.replace(/[._+-]+/g, " ").trim();
  return cleaned.length > 0 ? cleaned : "Learner";
}

function displayNameFor(authUser: AuthenticatedUser, email: string): string {
  const metadata = authUser.claims.user_metadata;
  if (metadata && typeof metadata === "object") {
    const name = (metadata as { name?: unknown }).name;
    if (typeof name === "string" && name.trim().length > 0) {
      return name.trim().slice(0, 120);
    }
  }
  return firstNameFromEmail(email).slice(0, 120);
}

/**
 * Create the public profile row on first authenticated request.
 *
 * The id always comes from the verified JWT subject, so a caller can never
 * create or claim another user's profile. The email fallback is a synthetic,
 * unique address used only for anonymous sessions (the real email column is
 * NOT NULL with a unique index).
 */
async function ensureProfile(db: AppDatabase, authUser: AuthenticatedUser) {
  const existing = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, authUser.id))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const rawEmail = typeof authUser.email === "string" ? authUser.email.trim() : "";
  const email = rawEmail.length > 0 ? rawEmail : `${authUser.id}@guest.codecraft.local`;

  await db
    .insert(profiles)
    .values({
      id: authUser.id,
      name: displayNameFor(authUser, email),
      email,
      plan: "free",
      isGuest: authUser.isAnonymous || rawEmail.length === 0
    })
    .onConflictDoNothing({ target: profiles.id });

  const created = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, authUser.id))
    .limit(1);

  if (created.length === 0) {
    throw new Error("Unable to load the authenticated user's profile.");
  }

  return created[0];
}

async function ensureProgress(db: AppDatabase, userId: string) {
  const existing = await db
    .select()
    .from(progress)
    .where(eq(progress.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  await db
    .insert(progress)
    .values({ userId })
    .onConflictDoNothing({ target: progress.userId });

  const created = await db
    .select()
    .from(progress)
    .where(eq(progress.userId, userId))
    .limit(1);

  if (created.length === 0) {
    throw new Error("Unable to initialize the authenticated user's progress.");
  }

  return created[0];
}

async function loadActivity(db: AppDatabase, userId: string): Promise<Record<string, number>> {
  const rows = await db
    .select({ date: activity.date, count: activity.count })
    .from(activity)
    .where(eq(activity.userId, userId));

  const map: Record<string, number> = {};
  for (const row of rows) {
    map[row.date] = row.count;
  }
  return map;
}

async function loadCompletions(
  db: AppDatabase,
  userId: string
): Promise<Record<string, string>> {
  const rows = await db
    .select({ challengeId: completions.challengeId, completedAt: completions.completedAt })
    .from(completions)
    .where(eq(completions.userId, userId));

  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.challengeId] = row.completedAt;
  }
  return map;
}

function normalizePlan(value: string): Plan {
  return value === "pro" ? "pro" : "free";
}

function toEditorFiles(row: { html: string; css: string; js: string | null }): EditorFiles {
  const files: EditorFiles = { html: row.html, css: row.css };
  if (row.js !== null) files.js = row.js;
  return files;
}

function buildProgress(
  row: { runs: number; seconds: number; streakBest: number; solved: Record<string, number>; completed: Record<string, string> },
  activityMap: Record<string, number>,
  completionMap: Record<string, string>
): UserProgress {
  const merged = { ...createEmptyUserProgress(), ...row };
  return {
    solved: merged.solved ?? {},
    completed: { ...merged.completed, ...completionMap },
    runs: merged.runs,
    seconds: merged.seconds,
    activity: activityMap,
    streakBest: merged.streakBest
  };
}

function toUser(
  profile: {
    id: string;
    name: string;
    email: string;
    plan: string;
    isGuest: boolean;
    createdAt: string;
  },
  progressRow: {
    runs: number;
    seconds: number;
    streakBest: number;
    solved: Record<string, number>;
    completed: Record<string, string>;
  },
  activityMap: Record<string, number>,
  completionMap: Record<string, string>
): User {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    plan: normalizePlan(profile.plan),
    createdAt: profile.createdAt,
    isGuest: profile.isGuest,
    progress: buildProgress(progressRow, activityMap, completionMap)
  };
}

/**
 * Drizzle-backed implementation.
 *
 * The API connects with the project's database credentials, which bypass RLS;
 * every query is nevertheless scoped by the verified JWT subject. RLS remains
 * the defence-in-depth layer for direct PostgREST access.
 */
export function createLearningRepository(
  options: LearningRepositoryOptions = {}
): LearningRepository {
  const getActiveDb = () => resolveDb(options.getDb);

  return {
    async getSnapshot(authUser: AuthenticatedUser): Promise<LearningSnapshot> {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        const profile = await ensureProfile(db, authUser);
        const progressRow = await ensureProgress(db, profile.id);

        const [draftRows, activityMap, completionMap] = await Promise.all([
          db.select().from(drafts).where(eq(drafts.userId, profile.id)),
          loadActivity(db, profile.id),
          loadCompletions(db, profile.id)
        ]);

        const draftMap: Record<string, EditorFiles> = {};
        for (const row of draftRows) {
          draftMap[row.challengeId] = toEditorFiles(row);
        }

        return {
          user: toUser(profile, progressRow, activityMap, completionMap),
          drafts: draftMap
        };
      });
    },

    async updatePlan(authUser: AuthenticatedUser, plan: Plan): Promise<Plan> {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        await ensureProfile(db, authUser);

        const [updated] = await db
          .update(profiles)
          .set({ plan, updatedAt: new Date().toISOString() })
          .where(eq(profiles.id, authUser.id))
          .returning({ plan: profiles.plan });

        return normalizePlan(updated.plan);
      });
    },

    async recordRun(
      authUser: AuthenticatedUser,
      input: RecordRunRequest
    ): Promise<UserProgress> {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        const profile = await ensureProfile(db, authUser);
        await ensureProgress(db, profile.id);
        const now = new Date().toISOString();
        const activityDate = input.activityDate ?? formatDateKey(new Date());

        return db.transaction(async (tx) => {
          // Serialize concurrent writes for one user so runs/solved/activity are
          // never lost to a read-modify-write race.
          const [locked] = await tx
            .select()
            .from(progress)
            .where(eq(progress.userId, profile.id))
            .for("update");

          if (!locked) {
            throw new Error("Unable to lock the authenticated user's progress row.");
          }

          const inserted = await tx
            .insert(runs)
            .values({
              id: input.runId,
              userId: profile.id,
              challengeId: input.challengeId,
              passed: input.passed,
              total: input.total,
              durationMs: input.durationMs ?? null
            })
            .onConflictDoNothing({ target: runs.id })
            .returning({ id: runs.id });

          let apply = inserted.length > 0;

          if (!apply) {
            const [existing] = await tx
              .select({ userId: runs.userId })
              .from(runs)
              .where(eq(runs.id, input.runId))
              .limit(1);

            // A colliding run id belonging to another user must never suppress
            // this user's run. Fall back to a server-generated id.
            if (!existing || existing.userId !== profile.id) {
              await tx.insert(runs).values({
                userId: profile.id,
                challengeId: input.challengeId,
                passed: input.passed,
                total: input.total,
                durationMs: input.durationMs ?? null
              });
              apply = true;
            }
          }

          const [activityRows, completionRows] = await Promise.all([
            tx
              .select({ date: activity.date, count: activity.count })
              .from(activity)
              .where(eq(activity.userId, profile.id)),
            tx
              .select({
                challengeId: completions.challengeId,
                completedAt: completions.completedAt
              })
              .from(completions)
              .where(eq(completions.userId, profile.id))
          ]);

          const activityMap: Record<string, number> = {};
          for (const row of activityRows) activityMap[row.date] = row.count;

          const completionMap: Record<string, string> = {};
          for (const row of completionRows) {
            completionMap[row.challengeId] = row.completedAt;
          }

          if (!apply) {
            // Idempotent replay: the run was already counted. Return the stored
            // aggregate unchanged so a retry cannot inflate progress.
            return buildProgress(locked, activityMap, completionMap);
          }

          const solved = {
            ...locked.solved,
            [input.challengeId]: Math.max(
              locked.solved[input.challengeId] ?? 0,
              input.passed
            )
          };

          const completed = { ...locked.completed };
          if (input.passed >= input.total && !completed[input.challengeId]) {
            completed[input.challengeId] = now;
          }

          activityMap[activityDate] = (activityMap[activityDate] ?? 0) + 1;

          await tx
            .insert(activity)
            .values({ userId: profile.id, date: activityDate, count: 1 })
            .onConflictDoUpdate({
              target: [activity.userId, activity.date],
              set: {
                count: sql`${activity.count} + 1`,
                updatedAt: now
              }
            });

          if (input.passed >= input.total) {
            await tx
              .insert(completions)
              .values({
                userId: profile.id,
                challengeId: input.challengeId,
                completedAt: now
              })
              .onConflictDoNothing({
                target: [completions.userId, completions.challengeId]
              });
            completionMap[input.challengeId] = completionMap[input.challengeId] ?? now;
          }

          const streakBest = Math.max(
            locked.streakBest,
            bestStreak(activityMap),
            computeStreak(activityMap, new Date(`${activityDate}T12:00:00`))
          );

          const [updated] = await tx
            .update(progress)
            .set({
              solved,
              completed,
              runs: locked.runs + 1,
              streakBest,
              updatedAt: now
            })
            .where(eq(progress.userId, profile.id))
            .returning();

          return buildProgress(updated, activityMap, completionMap);
        });
      });
    },

    async setTimeSpent(authUser: AuthenticatedUser, seconds: number): Promise<number> {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        const profile = await ensureProfile(db, authUser);
        await ensureProgress(db, profile.id);
        const requested = Math.min(Math.max(Math.trunc(seconds), 0), MAX_SECONDS);

        return db.transaction(async (tx) => {
          const [row] = await tx
            .select({ seconds: progress.seconds })
            .from(progress)
            .where(eq(progress.userId, profile.id))
            .for("update");

          const next = Math.max(row?.seconds ?? 0, requested);

          await tx
            .update(progress)
            .set({ seconds: next, updatedAt: new Date().toISOString() })
            .where(eq(progress.userId, profile.id));

          return next;
        });
      });
    },

    async saveDraft(authUser, challengeId, files) {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        const profile = await ensureProfile(db, authUser);
        const now = new Date().toISOString();

        const [row] = await db
          .insert(drafts)
          .values({
            userId: profile.id,
            challengeId,
            html: files.html,
            css: files.css,
            js: files.js ?? null
          })
          .onConflictDoUpdate({
            target: [drafts.userId, drafts.challengeId],
            set: {
              html: files.html,
              css: files.css,
              js: files.js ?? null,
              updatedAt: now
            }
          })
          .returning();

        return {
          challengeId: row.challengeId,
          files: toEditorFiles(row),
          updatedAt: row.updatedAt
        };
      });
    },

    async deleteDraft(authUser, challengeId) {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        await db
          .delete(drafts)
          .where(and(eq(drafts.userId, authUser.id), eq(drafts.challengeId, challengeId)));
      });
    },

    async getProjectProgress(authUser) {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        const rows = await db
          .select({
            stepId: projectProgress.stepId,
            completed: projectProgress.completed
          })
          .from(projectProgress)
          .where(eq(projectProgress.userId, authUser.id));

        const result: Record<string, boolean> = {};
        for (const row of rows) {
          if (row.completed) {
            result[row.stepId] = true;
          }
        }
        return result;
      });
    },

    async setProjectStep(authUser, projectId, stepId, completed) {
      return withDbErrorHandling(async () => {
        const db = getActiveDb();
        const profile = await ensureProfile(db, authUser);
        const now = new Date().toISOString();

        const [row] = await db
          .insert(projectProgress)
          .values({
            userId: profile.id,
            projectId,
            stepId,
            completed,
            updatedAt: now
          })
          .onConflictDoUpdate({
            target: [projectProgress.userId, projectProgress.projectId, projectProgress.stepId],
            set: {
              completed,
              updatedAt: now
            }
          })
          .returning();

        return {
          projectId: row.projectId,
          stepId: row.stepId,
          completed: row.completed,
          updatedAt: row.updatedAt
        };
      });
    }
  };
}

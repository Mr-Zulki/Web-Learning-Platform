import { and, eq, sql } from "drizzle-orm";
import type { AiQuotaSnapshot } from "@codecraft/shared";
import {
  aiUsage,
  categorizeDatabaseError,
  getDb,
  initDb,
  isDbInitialized,
  type AppDatabase
} from "../db/index.js";
import { ApiError } from "../errors/index.js";

export interface AiQuotaConsumeResult {
  readonly allowed: boolean;
  readonly quota: AiQuotaSnapshot;
}

export interface AiQuotaStore {
  snapshot(userId: string, dailyLimit: number): Promise<AiQuotaSnapshot>;
  consume(userId: string, dailyLimit: number): Promise<AiQuotaConsumeResult>;
  refund(userId: string, usageDateUtc?: string): Promise<void>;
  clear(): Promise<void>;
}

export interface AiQuotaStoreOptions {
  readonly now?: () => Date;
  readonly maxEntries?: number;
}

export interface PostgresAiQuotaStoreOptions {
  readonly getDb?: () => AppDatabase;
  readonly now?: () => Date;
}

function utcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function nextUtcMidnightIso(date: Date): string {
  const next = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1));
  return next.toISOString();
}

function toSnapshot(used: number, dailyLimit: number, date: Date, dateUtc?: string): AiQuotaSnapshot {
  const safeLimit = Math.max(0, Math.trunc(dailyLimit));
  const safeUsed = Math.max(0, Math.trunc(used));
  return {
    dateUtc: dateUtc ?? utcDateKey(date),
    usedToday: safeUsed,
    dailyLimit: safeLimit,
    remainingToday: Math.max(0, safeLimit - safeUsed),
    resetsAt: nextUtcMidnightIso(date)
  };
}

function isDatabaseOutage(error: unknown, depth = 0): boolean {
  if (!error || typeof error !== "object" || depth > 5) return false;
  const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  if (
    code === "ECONNREFUSED" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "ENOTFOUND" ||
    code === "CONNECT_TIMEOUT"
  ) {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  if (categorizeDatabaseError(message) !== "query_failed") return true;
  if ("cause" in error && error.cause && isDatabaseOutage(error.cause, depth + 1)) {
    return true;
  }
  return false;
}

function resolveDb(customGetDb?: () => AppDatabase): AppDatabase {
  if (customGetDb) {
    try {
      return customGetDb();
    } catch (error) {
      if (isDatabaseOutage(error)) {
        throw ApiError.serviceUnavailable("Database is unavailable.", "database_unavailable");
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
    if (isDatabaseOutage(error)) {
      throw ApiError.serviceUnavailable("Database is unavailable.", "database_unavailable");
    }
    throw error;
  }
}

/**
 * Atomic, PostgreSQL-backed daily AI quota store suitable for Vercel serverless
 * and multi-instance production deployments.
 *
 * `consume()` performs a single conditional `INSERT ... ON CONFLICT DO UPDATE
 * ... WHERE used_count < daily_limit`, guaranteeing concurrent requests cannot
 * exceed the caller's plan limit.
 */
export function createPostgresAiQuotaStore(
  options: PostgresAiQuotaStoreOptions = {}
): AiQuotaStore {
  const now = options.now ?? (() => new Date());
  const getActiveDb = () => resolveDb(options.getDb);

  const readUsedCount = async (db: AppDatabase, userId: string, dateUtc: string): Promise<number> => {
    const rows = await db
      .select({ usedCount: aiUsage.usedCount })
      .from(aiUsage)
      .where(and(eq(aiUsage.userId, userId), eq(aiUsage.usageDate, dateUtc)))
      .limit(1);
    return rows[0]?.usedCount ?? 0;
  };

  return {
    async snapshot(userId: string, dailyLimit: number): Promise<AiQuotaSnapshot> {
      try {
        const db = getActiveDb();
        const date = now();
        const dateUtc = utcDateKey(date);
        const used = await readUsedCount(db, userId, dateUtc);
        return toSnapshot(used, dailyLimit, date, dateUtc);
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (isDatabaseOutage(error)) {
          throw ApiError.serviceUnavailable("Database is unavailable.", "database_unavailable");
        }
        throw error;
      }
    },

    async consume(userId: string, dailyLimit: number): Promise<AiQuotaConsumeResult> {
      try {
        const db = getActiveDb();
        const date = now();
        const dateUtc = utcDateKey(date);
        const safeLimit = Math.max(0, Math.trunc(dailyLimit));

        if (safeLimit === 0) {
          const used = await readUsedCount(db, userId, dateUtc);
          return { allowed: false, quota: toSnapshot(used, 0, date, dateUtc) };
        }

        const updatedRows = await db
          .insert(aiUsage)
          .values({
            userId,
            usageDate: dateUtc,
            usedCount: 1,
            updatedAt: date.toISOString()
          })
          .onConflictDoUpdate({
            target: [aiUsage.userId, aiUsage.usageDate],
            set: {
              usedCount: sql`${aiUsage.usedCount} + 1`,
              updatedAt: date.toISOString()
            },
            setWhere: sql`${aiUsage.usedCount} < ${safeLimit}`
          })
          .returning({ usedCount: aiUsage.usedCount });

        if (updatedRows.length === 0) {
          const used = await readUsedCount(db, userId, dateUtc);
          return { allowed: false, quota: toSnapshot(used, safeLimit, date, dateUtc) };
        }

        return {
          allowed: true,
          quota: toSnapshot(updatedRows[0].usedCount, safeLimit, date, dateUtc)
        };
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (isDatabaseOutage(error)) {
          throw ApiError.serviceUnavailable("Database is unavailable.", "database_unavailable");
        }
        throw error;
      }
    },

    async refund(userId: string, usageDateUtc?: string): Promise<void> {
      try {
        const db = getActiveDb();
        const date = now();
        const targetDate = usageDateUtc ?? utcDateKey(date);
        await db
          .update(aiUsage)
          .set({
            usedCount: sql`GREATEST(0, ${aiUsage.usedCount} - 1)`,
            updatedAt: date.toISOString()
          })
          .where(
            and(
              eq(aiUsage.userId, userId),
              eq(aiUsage.usageDate, targetDate),
              sql`${aiUsage.usedCount} > 0`
            )
          );
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (isDatabaseOutage(error)) {
          throw ApiError.serviceUnavailable("Database is unavailable.", "database_unavailable");
        }
        throw error;
      }
    },

    async clear(): Promise<void> {
      // Intentional no-op for persistent production store.
    }
  };
}

/**
 * Bounded in-memory daily AI quota tracker used for unit tests and local runs
 * without a configured `DATABASE_URL`.
 */
export function createAiQuotaStore(options: AiQuotaStoreOptions = {}): AiQuotaStore {
  const now = options.now ?? (() => new Date());
  const maxEntries = Math.max(100, Math.trunc(options.maxEntries ?? 25_000));
  const usage = new Map<string, number>();

  const makeKey = (userId: string, dateUtc: string) => `${dateUtc}:${userId}`;

  const prune = (activeDateUtc: string) => {
    for (const key of usage.keys()) {
      if (!key.startsWith(`${activeDateUtc}:`)) {
        usage.delete(key);
      }
    }
    if (usage.size >= maxEntries) {
      const overflow = usage.size - maxEntries + 1;
      let removed = 0;
      for (const key of usage.keys()) {
        usage.delete(key);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  };

  return {
    async snapshot(userId: string, dailyLimit: number): Promise<AiQuotaSnapshot> {
      const date = now();
      const dateUtc = utcDateKey(date);
      const used = usage.get(makeKey(userId, dateUtc)) ?? 0;
      return toSnapshot(used, dailyLimit, date, dateUtc);
    },

    async consume(userId: string, dailyLimit: number): Promise<AiQuotaConsumeResult> {
      const date = now();
      const dateUtc = utcDateKey(date);
      const key = makeKey(userId, dateUtc);
      const used = usage.get(key) ?? 0;
      const safeLimit = Math.max(0, Math.trunc(dailyLimit));

      if (used >= safeLimit) {
        return { allowed: false, quota: toSnapshot(used, safeLimit, date, dateUtc) };
      }

      if (!usage.has(key) && usage.size >= maxEntries) {
        prune(dateUtc);
      }
      const nextUsed = used + 1;
      usage.set(key, nextUsed);
      return { allowed: true, quota: toSnapshot(nextUsed, safeLimit, date, dateUtc) };
    },

    async refund(userId: string, usageDateUtc?: string): Promise<void> {
      const targetDate = usageDateUtc ?? utcDateKey(now());
      const key = makeKey(userId, targetDate);
      const used = usage.get(key) ?? 0;
      if (used <= 1) {
        usage.delete(key);
      } else {
        usage.set(key, used - 1);
      }
    },

    async clear(): Promise<void> {
      usage.clear();
    }
  };
}

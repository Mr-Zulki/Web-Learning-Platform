import { pgTable, uuid, integer, jsonb, timestamp, uniqueIndex, check, pgPolicy } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

/**
 * User-level learning progress tracking aggregate state.
 * Preserves existing module/challenge progress semantics consistent
 * with UserProgress contract from @codecraft/shared.
 */
export const progress = pgTable(
  "progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    runs: integer("runs").notNull().default(0),
    seconds: integer("seconds").notNull().default(0),
    streakBest: integer("streak_best").notNull().default(0),
    solved: jsonb("solved").$type<Record<string, number>>().notNull().default({}),
    completed: jsonb("completed").$type<Record<string, string>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("progress_user_id_idx").on(table.userId),
    check("progress_runs_check", sql`${table.runs} >= 0`),
    check("progress_seconds_check", sql`${table.seconds} >= 0`),
    check("progress_streak_best_check", sql`${table.streakBest} >= 0`),
    // RLS: authenticated users may only access their own progress row.
    pgPolicy("progress_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
    pgPolicy("progress_insert_own", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("progress_update_own", {
      for: "update",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("progress_delete_own", {
      for: "delete",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
  ]
).enableRLS();

export type Progress = typeof progress.$inferSelect;
export type InsertProgress = typeof progress.$inferInsert;

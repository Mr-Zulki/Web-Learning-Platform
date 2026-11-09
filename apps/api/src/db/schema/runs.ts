import { pgTable, uuid, text, integer, timestamp, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

/**
 * Individual test run execution records.
 * Preserves LearningRunRecord semantics with execution duration validation
 * and supports efficient chronological history queries.
 */
export const runs = pgTable(
  "runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    challengeId: text("challenge_id").notNull(),
    passed: integer("passed").notNull(),
    total: integer("total").notNull(),
    durationMs: integer("duration_ms"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("runs_user_created_at_idx").on(table.userId, table.createdAt),
    index("runs_user_challenge_idx").on(table.userId, table.challengeId),
    check("runs_passed_check", sql`${table.passed} >= 0`),
    check("runs_total_check", sql`${table.total} >= 0`),
    check("runs_passed_lte_total_check", sql`${table.passed} <= ${table.total}`),
    check("runs_duration_ms_check", sql`${table.durationMs} IS NULL OR ${table.durationMs} >= 0`),
    check("runs_challenge_id_check", sql`length(${table.challengeId}) > 0`),
  ]
);

export type Run = typeof runs.$inferSelect;
export type InsertRun = typeof runs.$inferInsert;

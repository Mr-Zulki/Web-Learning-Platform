import { pgTable, uuid, text, timestamp, uniqueIndex, index, check, pgPolicy } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

/**
 * Permanent record of successfully completed challenges.
 * Preserved independently from aggregate progress to provide auditability and history.
 * Uniqueness enforced per user/challenge.
 */
export const completions = pgTable(
  "completions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    challengeId: text("challenge_id").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("completions_user_challenge_idx").on(table.userId, table.challengeId),
    index("completions_user_completed_at_idx").on(table.userId, table.completedAt),
    check("completions_challenge_id_check", sql`length(${table.challengeId}) > 0`),
    // RLS: authenticated users may only access their own completions.
    pgPolicy("completions_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
    pgPolicy("completions_insert_own", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("completions_update_own", {
      for: "update",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("completions_delete_own", {
      for: "delete",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
  ]
).enableRLS();

export type Completion = typeof completions.$inferSelect;
export type InsertCompletion = typeof completions.$inferInsert;

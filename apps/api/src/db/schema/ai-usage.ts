import { pgTable, uuid, date, integer, timestamp, uniqueIndex, check, pgPolicy } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

/**
 * Persistent per-user daily AI Tutor quota tracker.
 *
 * Exactly one row per `(user_id, usage_date)` in UTC. Atomic consumption uses
 * an `INSERT ... ON CONFLICT DO UPDATE ... WHERE used_count < daily_limit`
 * query so concurrent serverless invocations cannot bypass plan quotas.
 */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    usageDate: date("usage_date", { mode: "string" }).notNull(),
    usedCount: integer("used_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("ai_usage_user_date_idx").on(table.userId, table.usageDate),
    check("ai_usage_count_non_negative_check", sql`${table.usedCount} >= 0`),
    // RLS: authenticated users may only read their own quota rows.
    // Writes happen strictly through the trusted Fastify API server.
    pgPolicy("ai_usage_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
  ]
).enableRLS();

export type AiUsage = typeof aiUsage.$inferSelect;
export type InsertAiUsage = typeof aiUsage.$inferInsert;

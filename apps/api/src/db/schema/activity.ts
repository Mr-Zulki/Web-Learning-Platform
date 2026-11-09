import { pgTable, uuid, date, integer, timestamp, uniqueIndex, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

/**
 * Daily learner activity log for practice heatmaps and streak calculations.
 * Exactly one daily record per user/date using native PostgreSQL date type (YYYY-MM-DD).
 */
export const activity = pgTable(
  "activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    count: integer("count").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("activity_user_date_idx").on(table.userId, table.date),
    check("activity_count_check", sql`${table.count} >= 0`),
  ]
);

export type Activity = typeof activity.$inferSelect;
export type InsertActivity = typeof activity.$inferInsert;

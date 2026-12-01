import { pgTable, uuid, text, timestamp, uniqueIndex, index, check, pgPolicy } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

/**
 * Per-user challenge editor code drafts.
 * Preserves the existing HTML/CSS/JS editor-file structure.
 * Enforces one draft per user/challenge with update timestamps.
 */
export const drafts = pgTable(
  "drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    challengeId: text("challenge_id").notNull(),
    html: text("html").notNull().default(""),
    css: text("css").notNull().default(""),
    js: text("js"),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("drafts_user_challenge_idx").on(table.userId, table.challengeId),
    index("drafts_user_updated_at_idx").on(table.userId, table.updatedAt),
    check("drafts_challenge_id_check", sql`length(${table.challengeId}) > 0`),
    // RLS: authenticated users may only access their own drafts.
    pgPolicy("drafts_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
    pgPolicy("drafts_insert_own", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("drafts_update_own", {
      for: "update",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("drafts_delete_own", {
      for: "delete",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
  ]
).enableRLS();

export type Draft = typeof drafts.$inferSelect;
export type InsertDraft = typeof drafts.$inferInsert;

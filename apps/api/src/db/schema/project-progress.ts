import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  uniqueIndex,
  index,
  check,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

/**
 * Authenticated, server-persisted milestone progress for guided project labs.
 * Scoped strictly to `(user_id, project_id, step_id)`.
 */
export const projectProgress = pgTable(
  "project_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    projectId: text("project_id").notNull(),
    stepId: text("step_id").notNull(),
    completed: boolean("completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("project_progress_user_project_step_idx").on(
      table.userId,
      table.projectId,
      table.stepId
    ),
    index("project_progress_user_idx").on(table.userId),
    check("project_progress_project_id_check", sql`length(${table.projectId}) BETWEEN 1 AND 120`),
    check("project_progress_step_id_check", sql`length(${table.stepId}) BETWEEN 1 AND 120`),
    pgPolicy("project_progress_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
    pgPolicy("project_progress_insert_own", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("project_progress_update_own", {
      for: "update",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
      withCheck: sql`auth.uid() = user_id`,
    }),
    pgPolicy("project_progress_delete_own", {
      for: "delete",
      to: "authenticated",
      using: sql`auth.uid() = user_id`,
    }),
  ]
).enableRLS();

export type ProjectProgress = typeof projectProgress.$inferSelect;
export type InsertProjectProgress = typeof projectProgress.$inferInsert;

import { pgSchema, pgTable, uuid, text, boolean, timestamp, uniqueIndex, check, pgPolicy } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Supabase auth schema definition.
 * Managed by Supabase GoTrue authentication engine, not application migrations.
 */
export const authSchema = pgSchema("auth");
export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

/**
 * Public user profiles table.
 * 1:1 relation with Supabase Auth users via cascading foreign key.
 * Stores user identity, display name, and subscription tier.
 */
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    plan: text("plan").notNull().default("free"),
    isGuest: boolean("is_guest").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("profiles_email_idx").on(table.email),
    check("profiles_plan_check", sql`${table.plan} IN ('free', 'pro')`),
    // RLS: authenticated users may only read their own profile via PostgREST.
    // Profile updates (especially `plan`) happen strictly through trusted
    // server-side paths so clients cannot self-escalate to Pro.
    pgPolicy("profiles_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth.uid() = id`,
    }),
  ]
).enableRLS();

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = typeof profiles.$inferInsert;

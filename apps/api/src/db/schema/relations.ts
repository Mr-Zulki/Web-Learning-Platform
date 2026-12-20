import { relations } from "drizzle-orm";
import { profiles } from "./profiles.js";
import { progress } from "./progress.js";
import { completions } from "./completions.js";
import { drafts } from "./drafts.js";
import { activity } from "./activity.js";
import { runs } from "./runs.js";
import { aiUsage } from "./ai-usage.js";
import { projectProgress } from "./project-progress.js";

/**
 * Drizzle relational query configuration.
 * Defines 1:1 and 1:many relationships rooted at the user profile.
 */
export const profilesRelations = relations(profiles, ({ one, many }) => ({
  progress: one(progress, {
    fields: [profiles.id],
    references: [progress.userId],
  }),
  completions: many(completions),
  drafts: many(drafts),
  activity: many(activity),
  runs: many(runs),
  aiUsage: many(aiUsage),
  projectProgress: many(projectProgress),
}));

export const progressRelations = relations(progress, ({ one }) => ({
  profile: one(profiles, {
    fields: [progress.userId],
    references: [profiles.id],
  }),
}));

export const completionsRelations = relations(completions, ({ one }) => ({
  profile: one(profiles, {
    fields: [completions.userId],
    references: [profiles.id],
  }),
}));

export const draftsRelations = relations(drafts, ({ one }) => ({
  profile: one(profiles, {
    fields: [drafts.userId],
    references: [profiles.id],
  }),
}));

export const activityRelations = relations(activity, ({ one }) => ({
  profile: one(profiles, {
    fields: [activity.userId],
    references: [profiles.id],
  }),
}));

export const runsRelations = relations(runs, ({ one }) => ({
  profile: one(profiles, {
    fields: [runs.userId],
    references: [profiles.id],
  }),
}));

export const aiUsageRelations = relations(aiUsage, ({ one }) => ({
  profile: one(profiles, {
    fields: [aiUsage.userId],
    references: [profiles.id],
  }),
}));

export const projectProgressRelations = relations(projectProgress, ({ one }) => ({
  profile: one(profiles, {
    fields: [projectProgress.userId],
    references: [profiles.id],
  }),
}));

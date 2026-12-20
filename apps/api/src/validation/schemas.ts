import { z } from "zod";
import { PLANS, isValidDateKey } from "@codecraft/shared";

/**
 * Reusable Zod building blocks for API request validation.
 *
 * Route modules compose these instead of re-declaring primitives, so identifiers,
 * pagination, and enumerations stay consistent across endpoints and in sync with
 * `@codecraft/shared`.
 */

/** PostgreSQL `uuid` primary key used by drafts, runs, completions, and profiles. */
export const uuidSchema = z.uuid();

/** `/:id` route parameter holding a UUID. */
export const idParamSchema = z.object({ id: uuidSchema });
export type IdParam = z.infer<typeof idParamSchema>;

/** Curriculum challenge identifier (e.g. `ch-01`). */
export const challengeIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[A-Za-z0-9_-]+$/);

/** Calendar date key (`YYYY-MM-DD`), validated with the shared regex. */
export const dateKeySchema = z
  .string()
  .refine((value) => isValidDateKey(value), "Must be a calendar date formatted as YYYY-MM-DD.");

/** Subscription tier, derived from the shared `PLANS` tuple. */
export const planSchema = z.enum(PLANS);

/** Offset/limit pagination with bounded, coerced query values. */
export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0)
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** HTML/CSS source buffers stored for one challenge. */
export const editorFilesSchema = z.object({
  html: z.string().max(200_000),
  css: z.string().max(200_000),
  js: z.string().max(200_000).optional()
});

/** `PUT /me/drafts/:challengeId` body. */
export const saveDraftBodySchema = z.object({
  files: editorFilesSchema
});

/** `POST /me/runs` body. A run can never pass more checks than it contains. */
export const recordRunBodySchema = z
  .object({
    runId: uuidSchema,
    challengeId: challengeIdSchema,
    passed: z.number().int().min(0).max(10_000),
    total: z.number().int().min(1).max(10_000),
    durationMs: z.number().int().min(0).max(600_000).optional().nullable(),
    activityDate: dateKeySchema.optional()
  })
  .refine((value) => value.passed <= value.total, {
    message: "passed cannot exceed total",
    path: ["passed"]
  });

/** `PUT /me/time` body: absolute cumulative seconds, not a delta. */
export const setTimeSpentBodySchema = z.object({
  seconds: z.number().int().min(0).max(315_360_000)
});

/** `PATCH /me` body. */
export const updatePlanBodySchema = z.object({
  plan: planSchema
});

/** `POST /ai/chat` and `POST /ai/review` body. */
export const aiTutorModeSchema = z.enum(["explain", "hint", "debug", "review"]);

export const aiTutorMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4_000)
});

export const aiTutorContextSchema = z.object({
  challengeId: challengeIdSchema.optional(),
  challengeTitle: z.string().trim().max(200).optional(),
  objective: z.string().trim().max(2_000).optional(),
  html: z.string().max(100_000).optional(),
  css: z.string().max(100_000).optional(),
  js: z.string().max(100_000).optional(),
  lastError: z.string().trim().max(2_000).optional()
});

export const aiTutorBodySchema = z.object({
  mode: aiTutorModeSchema.default("explain"),
  message: z.string().trim().min(1).max(4_000),
  history: z.array(aiTutorMessageSchema).max(10).optional(),
  context: aiTutorContextSchema.optional()
});

/** `PUT /me/projects/:projectId/steps/:stepId` params & body. */
export const projectStepParamsSchema = z.object({
  projectId: z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9_-]+$/),
  stepId: z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9_-]+$/)
});

export const updateProjectStepBodySchema = z.object({
  completed: z.boolean()
});

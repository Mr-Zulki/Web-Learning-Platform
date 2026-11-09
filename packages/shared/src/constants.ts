/**
 * Shared constants and enumerations for CodeCraft.
 *
 * Framework-independent constants, regex patterns, and string-union values.
 */

export const SHARED_VERSION = "0.1.0";

/** Available user subscription tiers */
export const PLANS = ["free", "pro"] as const;
export type Plan = (typeof PLANS)[number];
export const DEFAULT_PLAN: Plan = "free";

export function isValidPlan(value: unknown): value is Plan {
  return typeof value === "string" && (PLANS as readonly string[]).includes(value);
}

/** Curriculum lesson difficulty tiers */
export const LESSON_LEVELS = ["Beginner", "Core", "Intermediate"] as const;
export type LessonLevel = (typeof LESSON_LEVELS)[number];

export function isValidLessonLevel(value: unknown): value is LessonLevel {
  return typeof value === "string" && (LESSON_LEVELS as readonly string[]).includes(value);
}

/** Standard API error code strings */
export const API_ERROR_CODES = {
  BAD_REQUEST: "BAD_REQUEST",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  UNPROCESSABLE_ENTITY: "UNPROCESSABLE_ENTITY",
  TOO_MANY_REQUESTS: "TOO_MANY_REQUESTS",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR"
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

/** ISO-8601 calendar date format (YYYY-MM-DD) */
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Validate calendar date string formatted as YYYY-MM-DD */
export function isValidDateKey(dateKey: string): boolean {
  return ISO_DATE_REGEX.test(dateKey);
}

/**
 * Format a Date object as a canonical calendar date string (YYYY-MM-DD).
 * Mirrors frontend todayKey utility for consistent daily activity tracking.
 */
export function formatDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Activity and learning-run contracts for CodeCraft.
 *
 * Tracks individual challenge test runs, daily practice counts, and activity heatmaps.
 */

/**
 * Record of an individual challenge evaluation run.
 */
export interface LearningRunRecord {
  id?: string;
  userId?: string;
  challengeId: string;
  passed: number;
  total: number;
  durationMs?: number | null;
  createdAt: string;
}

/**
 * Payload contract for recording a challenge execution run.
 */
export interface CreateRunRequest {
  challengeId: string;
  passed: number;
  total: number;
  durationMs?: number | null;
}

/**
 * Practice activity tally for a single calendar day.
 */
export interface DailyActivityRecord {
  /** ISO date string (YYYY-MM-DD) */
  date: string;
  /** Number of test runs recorded on this day */
  count: number;
}

/**
 * Map of calendar date strings to activity counts (YYYY-MM-DD -> number).
 */
export type ActivityMap = Record<string, number>;

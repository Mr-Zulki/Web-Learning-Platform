/**
 * Progress and completion contracts for CodeCraft.
 *
 * Source of truth for learner progress state, challenge completion, and run statistics.
 */

import { formatDateKey } from "./constants.js";

/**
 * Aggregated user progress representation.
 * Exactly matches existing frontend UserProgress contract.
 */
export interface UserProgress {
  /** Best number of assertions passed for each challenge: challengeId -> count */
  solved: Record<string, number>;
  /** ISO timestamp when a challenge was first fully passed: challengeId -> ISO string */
  completed: Record<string, string>;
  /** Total challenge test runs executed */
  runs: number;
  /** Cumulative practice time spent in workspace in seconds */
  seconds: number;
  /** Activity log: ISO calendar date (YYYY-MM-DD) -> test runs count */
  activity: Record<string, number>;
  /** Best consecutive practice day streak achieved */
  streakBest: number;
}

/**
 * Factory creating initial blank user progress.
 */
export function createEmptyUserProgress(): UserProgress {
  return {
    solved: {},
    completed: {},
    runs: 0,
    seconds: 0,
    activity: {},
    streakBest: 0
  };
}

/**
 * Progress status for a specific challenge.
 */
export interface ChallengeProgressRecord {
  challengeId: string;
  passedAssertions: number;
  completedAt?: string | null;
}

/**
 * Permanent completion record for a solved challenge.
 */
export interface ChallengeCompletionRecord {
  challengeId: string;
  completedAt: string;
}

/**
 * Payload contract for submitting challenge run results to the backend.
 */
export interface ProgressUpdateRequest {
  challengeId: string;
  passed: number;
  total: number;
}

/**
 * Payload contract for reporting time spent practicing in the workspace.
 */
export interface TimeSpentUpdateRequest {
  seconds: number;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/**
 * Current consecutive practice-day streak, counting back from today.
 *
 * A missing run today does not break the streak as long as yesterday has
 * activity; this mirrors the existing dashboard behaviour.
 */
export function computeStreak(
  activity: Record<string, number>,
  reference: Date = new Date()
): number {
  let cursor = new Date(reference);
  if (!activity[formatDateKey(reference)]) {
    cursor = addDays(reference, -1);
    if (!activity[formatDateKey(cursor)]) return 0;
  }

  let streak = 0;
  while (activity[formatDateKey(cursor)]) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Longest consecutive run of active days in the whole activity map. */
export function bestStreak(activity: Record<string, number>): number {
  const days = Object.keys(activity)
    .filter((key) => activity[key] > 0)
    .sort();

  let best = 0;
  let current = 0;
  let previous: string | null = null;

  for (const day of days) {
    if (!previous) {
      current = 1;
    } else {
      const expected = formatDateKey(addDays(new Date(`${previous}T00:00:00`), 1));
      current = expected === day ? current + 1 : 1;
    }
    best = Math.max(best, current);
    previous = day;
  }

  return best;
}

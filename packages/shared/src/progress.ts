/**
 * Progress and completion contracts for CodeCraft.
 *
 * Source of truth for learner progress state, challenge completion, and run statistics.
 */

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

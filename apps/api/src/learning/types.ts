/**
 * Server-side contracts for authenticated learning data.
 *
 * Every method takes the verified Supabase identity, never a user id from the
 * request body. The repository is the only place that maps a JWT subject to
 * database rows, which keeps cross-user access impossible by construction.
 */

import type {
  EditorFiles,
  Plan,
  RecordRunRequest,
  User,
  UserProgress
} from "@codecraft/shared";
import type { AuthenticatedUser } from "../auth/index.js";

export interface LearningSnapshot {
  user: User;
  drafts: Record<string, EditorFiles>;
}

export interface LearningRepository {
  /** Read the caller's profile, progress, completions, activity, and drafts. */
  getSnapshot(user: AuthenticatedUser): Promise<LearningSnapshot>;

  /** Persist the caller's subscription tier. */
  updatePlan(user: AuthenticatedUser, plan: Plan): Promise<Plan>;

  /**
   * Record one run idempotently and return the updated aggregate progress.
   * Replaying the same `runId` must not increment runs or activity twice.
   */
  recordRun(user: AuthenticatedUser, input: RecordRunRequest): Promise<UserProgress>;

  /**
   * Set absolute cumulative practice seconds. The stored total never decreases,
   * so retries and multiple devices cannot corrupt it.
   */
  setTimeSpent(user: AuthenticatedUser, seconds: number): Promise<number>;

  /** Create or replace one challenge draft. */
  saveDraft(
    user: AuthenticatedUser,
    challengeId: string,
    files: EditorFiles
  ): Promise<{ challengeId: string; files: EditorFiles; updatedAt: string }>;

  /** Delete one challenge draft. Missing drafts are not an error. */
  deleteDraft(user: AuthenticatedUser, challengeId: string): Promise<void>;

  /** Read the caller's completed project-lab milestone map (`stepId -> completed`). */
  getProjectProgress?(user: AuthenticatedUser): Promise<Record<string, boolean>>;

  /** Persist a single project-lab milestone completion state for the caller. */
  setProjectStep?(
    user: AuthenticatedUser,
    projectId: string,
    stepId: string,
    completed: boolean
  ): Promise<{ projectId: string; stepId: string; completed: boolean; updatedAt: string }>;
}

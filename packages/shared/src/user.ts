/**
 * User and account identity contracts for CodeCraft.
 *
 * Defines user profile, session, authentication, and aggregated learner identity.
 */

import type { Plan } from "./constants.js";
import type { UserProgress } from "./progress.js";

/**
 * Core user profile identity stored in backend and returned across API endpoints.
 * Free of UI-specific logic or password hashes.
 */
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  plan: Plan;
  createdAt: string;
  isGuest: boolean;
}

/**
 * Full user model including profile identity and current learning progress.
 * Exactly matches existing frontend User contract.
 */
export interface User extends UserProfile {
  progress: UserProgress;
}

/**
 * Minimal public summary of a user account.
 */
export interface UserSummary {
  id: string;
  name: string;
  email: string;
  plan: Plan;
}

/**
 * Standard credentials for email/password authentication.
 */
export interface AuthCredentials {
  email: string;
  password: string;
}

/**
 * Standard registration credentials.
 */
export interface SignUpCredentials extends AuthCredentials {
  name: string;
}

/**
 * Authentication outcome representation.
 */
export interface AuthResult {
  ok: boolean;
  error?: string;
}

/**
 * Authenticated session payload returning bearer token and user profile.
 */
export interface AuthSession {
  accessToken: string;
  tokenType: "Bearer";
  user: UserProfile;
  expiresAt?: number;
}

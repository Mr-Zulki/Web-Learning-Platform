/**
 * Framework-independent curriculum and test result contracts for CodeCraft.
 *
 * Browser-DOM-specific types (such as TestContext and Assertion) remain in apps/web.
 */

export type { LessonLevel } from "./constants.js";
export { LESSON_LEVELS, isValidLessonLevel } from "./constants.js";

/**
 * Quick-reference syntax card accompanying challenge instructions.
 * Exactly matches existing frontend SyntaxCard contract.
 */
export interface SyntaxCard {
  code: string;
  kind: string;
  description: string;
}

/**
 * Result of evaluating a challenge assertion.
 * Exactly matches existing frontend TestResult contract.
 */
export interface TestResult {
  id: string;
  label: string;
  passed: boolean;
  error?: string;
}

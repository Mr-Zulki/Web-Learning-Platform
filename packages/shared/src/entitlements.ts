/**
 * Shared Free / Pro entitlement definitions for CodeCraft.
 *
 * The backend is the single authority that computes and enforces these
 * entitlements from the persisted `profiles.plan` value. The frontend reads
 * them only to adapt UI affordances honestly.
 */

import type { Plan } from "./constants.js";

export const ENTITLEMENT_FEATURES = [
  "core_curriculum",
  "basic_analytics",
  "ai_tutor",
  "ai_code_review",
  "personalized_roadmap",
  "advanced_challenges",
  "premium_projects",
  "detailed_analytics"
] as const;

export type EntitlementFeature = (typeof ENTITLEMENT_FEATURES)[number];

export interface PlanEntitlements {
  readonly plan: Plan;
  readonly features: Record<EntitlementFeature, boolean>;
  readonly aiDailyLimit: number;
}

export interface AiQuotaSnapshot {
  readonly dateUtc: string;
  readonly usedToday: number;
  readonly dailyLimit: number;
  readonly remainingToday: number;
  readonly resetsAt: string;
}

export interface EntitlementsResponse extends PlanEntitlements {
  readonly aiQuota: AiQuotaSnapshot;
  readonly billingAvailable: boolean;
}

export const DEFAULT_AI_FREE_DAILY_LIMIT = 5;
export const DEFAULT_AI_PRO_DAILY_LIMIT = 50;

export function buildPlanEntitlements(
  plan: Plan,
  limits?: { freeDailyLimit?: number; proDailyLimit?: number }
): PlanEntitlements {
  const isPro = plan === "pro";
  const freeDailyLimit = Math.max(0, limits?.freeDailyLimit ?? DEFAULT_AI_FREE_DAILY_LIMIT);
  const proDailyLimit = Math.max(0, limits?.proDailyLimit ?? DEFAULT_AI_PRO_DAILY_LIMIT);

  return {
    plan,
    features: {
      core_curriculum: true,
      basic_analytics: true,
      ai_tutor: true,
      ai_code_review: isPro,
      personalized_roadmap: isPro,
      advanced_challenges: isPro,
      premium_projects: isPro,
      detailed_analytics: isPro
    },
    aiDailyLimit: isPro ? proDailyLimit : freeDailyLimit
  };
}

export function hasFeatureEntitlement(
  entitlements: PlanEntitlements,
  feature: EntitlementFeature
): boolean {
  return entitlements.features[feature] === true;
}

/**
 * Curriculum modules considered "advanced" for backend entitlement metadata.
 * Note: core curriculum remains playable on Free to preserve existing user progress.
 */
export const ADVANCED_MODULE_IDS = ["css-modern", "js-dom", "js-modern"] as const;

export type AiTutorMode = "explain" | "hint" | "debug" | "review";

export interface AiTutorMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiTutorContext {
  challengeId?: string;
  challengeTitle?: string;
  objective?: string;
  html?: string;
  css?: string;
  js?: string;
  lastError?: string;
}

export interface AiTutorRequest {
  mode: AiTutorMode;
  message: string;
  history?: AiTutorMessage[];
  context?: AiTutorContext;
}

export interface AiTutorResponse {
  reply: string;
  mode: AiTutorMode;
  provider: string;
  model: string;
  quota: AiQuotaSnapshot;
}

export interface AiStatusResponse {
  configured: boolean;
  provider: string | null;
  model: string | null;
  reason?: string;
}

export interface DetailedAnalyticsResponse {
  plan: Plan;
  totals: {
    runs: number;
    seconds: number;
    solvedChallenges: number;
    completedChallenges: number;
    streakBest: number;
    activeDays: number;
    averageRunsPerActiveDay: number;
  };
  activityLast30Days: Array<{ date: string; count: number }>;
  challengeAccuracy: Array<{ challengeId: string; passed: number; completedAt: string | null }>;
}

export interface PersonalizedRoadmapResponse {
  plan: Plan;
  generatedAt: string;
  focusAreas: Array<{
    id: string;
    title: string;
    reason: string;
    priority: "high" | "medium" | "low";
  }>;
  statsSummary: {
    completedChallenges: number;
    totalRuns: number;
    practiceHours: number;
  };
}

export interface AdvancedChallengeItem {
  readonly id: string;
  readonly title: string;
  readonly moduleId: string;
  readonly difficulty: "Intermediate" | "Advanced";
  readonly estimatedMinutes: number;
  readonly xp: number;
  readonly focus: string;
  readonly objective: string;
  readonly previewFree: boolean;
  readonly workspaceChallengeId: string;
}

export interface AdvancedChallengesResponse {
  readonly plan: Plan;
  readonly unlockedAll: boolean;
  readonly challenges: AdvancedChallengeItem[];
}

export interface PremiumProjectStep {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
}

export interface PremiumProjectItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly difficulty: "Intermediate" | "Advanced";
  readonly estimatedHours: number;
  readonly tags: string[];
  readonly outcome: string;
  readonly relatedChallengeId: string;
  readonly steps: PremiumProjectStep[];
}

export interface PremiumProjectsResponse {
  readonly plan: Plan;
  readonly projects: PremiumProjectItem[];
  readonly progress?: Record<string, boolean>;
}

export interface UpdateProjectStepRequest {
  readonly completed: boolean;
}

export interface UpdateProjectStepResponse {
  readonly projectId: string;
  readonly stepId: string;
  readonly completed: boolean;
  readonly updatedAt: string;
}

/**
 * Curated advanced coding challenges mapped to real curriculum labs.
 * Selected entries (`previewFree: true`) stay open to Free learners while
 * Pro unlocks the full advanced suite and guided reviews.
 */
export const ADVANCED_CHALLENGE_CATALOG: readonly AdvancedChallengeItem[] = [
  {
    id: "adv-css-tokens",
    title: "Custom Properties & Design Tokens",
    moduleId: "css-modern",
    difficulty: "Intermediate",
    estimatedMinutes: 20,
    xp: 60,
    focus: "CSS Architecture",
    objective: "Build a themeable component token layer using `:root` custom properties and fallbacks.",
    previewFree: true,
    workspaceChallengeId: "css-modern-1"
  },
  {
    id: "adv-css-motion",
    title: "Keyframe Animations & Motion",
    moduleId: "css-modern",
    difficulty: "Advanced",
    estimatedMinutes: 25,
    xp: 80,
    focus: "Motion & Polish",
    objective: "Compose accessible `@keyframes` sequences with smooth easing and transform choreography.",
    previewFree: false,
    workspaceChallengeId: "css-modern-3"
  },
  {
    id: "adv-css-capstone",
    title: "Modern CSS Capstone",
    moduleId: "css-modern",
    difficulty: "Advanced",
    estimatedMinutes: 35,
    xp: 120,
    focus: "Responsive Systems",
    objective: "Combine fluid `clamp()` typography, container queries, and `:has()` state styling.",
    previewFree: false,
    workspaceChallengeId: "css-modern-5"
  },
  {
    id: "adv-js-events",
    title: "Events and Event Listeners",
    moduleId: "js-dom",
    difficulty: "Intermediate",
    estimatedMinutes: 20,
    xp: 60,
    focus: "DOM Interaction",
    objective: "Wire resilient click, input, and keyboard event handlers without leaking global state.",
    previewFree: true,
    workspaceChallengeId: "js-events-1"
  },
  {
    id: "adv-js-async",
    title: "Promises and Async/Await",
    moduleId: "js-modern",
    difficulty: "Advanced",
    estimatedMinutes: 30,
    xp: 100,
    focus: "Async JavaScript",
    objective: "Handle asynchronous flows cleanly with `async`/`await`, error boundaries, and state guards.",
    previewFree: false,
    workspaceChallengeId: "js-async-1"
  },
  {
    id: "adv-js-final",
    title: "Final JavaScript Project Lab",
    moduleId: "js-modern",
    difficulty: "Advanced",
    estimatedMinutes: 45,
    xp: 150,
    focus: "Full-Stack Thinking",
    objective: "Combine fetch, persistence, validation, and dynamic DOM rendering into one cohesive app.",
    previewFree: false,
    workspaceChallengeId: "js-project-1"
  }
];

/**
 * Guided project-based learning briefs unlocked on the Pro plan.
 */
export const PREMIUM_PROJECT_CATALOG: readonly PremiumProjectItem[] = [
  {
    id: "proj-design-system",
    title: "Tokenized UI Component Kit",
    subtitle: "Design & ship an accessible button, card, and badge library using modern CSS.",
    difficulty: "Intermediate",
    estimatedHours: 3,
    tags: ["CSS Variables", "Accessibility", "Responsive"],
    outcome: "Reusable component stylesheet ready for any portfolio project.",
    relatedChallengeId: "css-modern-5",
    steps: [
      { id: "ds-1", title: "Define semantic surface & accent tokens", detail: "Create `:root` variables for colors, spacing, radii, and elevation." },
      { id: "ds-2", title: "Implement interactive button states", detail: "Add hover, focus-visible, active, and disabled states with accessible contrast." },
      { id: "ds-3", title: "Build responsive card & badge layout", detail: "Use CSS Grid, `gap`, and container-aware typography with `clamp()`." },
      { id: "ds-4", title: "Run AI Code Review on your CSS", detail: "Use CodeCraft Buddy Review mode to audit specificity and semantics." }
    ]
  },
  {
    id: "proj-interactive-tasks",
    title: "Offline-First Task Tracker",
    subtitle: "Build a state-driven task board with validation, filtering, and local persistence.",
    difficulty: "Advanced",
    estimatedHours: 4,
    tags: ["DOM API", "localStorage", "Forms"],
    outcome: "Complete client-side web app with clean state updates and keyboard support.",
    relatedChallengeId: "js-app-1",
    steps: [
      { id: "tt-1", title: "Structure accessible form markup", detail: "Use semantic `<form>`, `<label>`, and live validation feedback." },
      { id: "tt-2", title: "Model tasks as pure state updates", detail: "Separate add/toggle/delete helpers from DOM rendering logic." },
      { id: "tt-3", title: "Persist safely with JSON & try/catch", detail: "Hydrate from `localStorage` and recover gracefully from corrupt JSON." },
      { id: "tt-4", title: "Polish empty state & AI Review", detail: "Check edge cases and ask CodeCraft Buddy for a structured code review." }
    ]
  },
  {
    id: "proj-async-dashboard",
    title: "Live Data Insights Widget",
    subtitle: "Fetch remote JSON safely, display loading/error states, and format insights cleanly.",
    difficulty: "Advanced",
    estimatedHours: 5,
    tags: ["Fetch API", "Async/Await", "Error Handling"],
    outcome: "Production-minded async widget handling slow, empty, and failing responses.",
    relatedChallengeId: "js-project-1",
    steps: [
      { id: "ad-1", title: "Create resilient async loader", detail: "Check `response.ok` and guard UI updates against stale requests." },
      { id: "ad-2", title: "Design loading, empty & error states", detail: "Render honest status banners and a working Retry action." },
      { id: "ad-3", title: "Transform data into summary cards", detail: "Compute totals, percentages, and sorted highlights cleanly." },
      { id: "ad-4", title: "Review performance & accessibility", detail: "Verify `aria-live` updates and run a full AI Code Review." }
    ]
  }
];

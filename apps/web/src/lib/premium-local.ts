import {
  ADVANCED_CHALLENGE_CATALOG,
  PREMIUM_PROJECT_CATALOG,
  type AdvancedChallengesResponse,
  type DetailedAnalyticsResponse,
  type PersonalizedRoadmapResponse,
  type Plan,
  type PremiumProjectsResponse,
  type UserProgress,
} from "@codecraft/shared";

/**
 * Local-mode equivalents of backend entitlement endpoints.
 * Used ONLY when `cloudSync === false` (no Supabase session). Cloud mode
 * always fetches authoritative data from the Fastify API.
 */
export function buildLocalDetailedAnalytics(
  plan: Plan,
  progress: UserProgress
): DetailedAnalyticsResponse {
  const activeDates = Object.keys(progress.activity).filter(
    (date) => (progress.activity[date] ?? 0) > 0
  );
  const activeDays = activeDates.length;
  const totalActivityRuns = activeDates.reduce(
    (sum, date) => sum + (progress.activity[date] ?? 0),
    0
  );

  const today = new Date();
  const activityLast30Days: Array<{ date: string; count: number }> = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    activityLast30Days.push({ date: key, count: progress.activity[key] ?? 0 });
  }

  const challengeAccuracy = Object.entries(progress.solved)
    .map(([challengeId, passed]) => ({
      challengeId,
      passed,
      completedAt: progress.completed[challengeId] ?? null,
    }))
    .sort((a, b) => a.challengeId.localeCompare(b.challengeId));

  return {
    plan,
    totals: {
      runs: progress.runs,
      seconds: progress.seconds,
      solvedChallenges: Object.keys(progress.solved).length,
      completedChallenges: Object.keys(progress.completed).length,
      streakBest: progress.streakBest,
      activeDays,
      averageRunsPerActiveDay:
        activeDays === 0 ? 0 : Math.round((totalActivityRuns / activeDays) * 10) / 10,
    },
    activityLast30Days,
    challengeAccuracy,
  };
}

export function buildLocalPersonalizedRoadmap(
  plan: Plan,
  progress: UserProgress
): PersonalizedRoadmapResponse {
  const completedIds = new Set(Object.keys(progress.completed));
  const inProgressIds = Object.keys(progress.solved).filter((id) => !completedIds.has(id));
  const focusAreas: PersonalizedRoadmapResponse["focusAreas"] = [];

  if (inProgressIds.length > 0) {
    focusAreas.push({
      id: "finish-in-progress",
      title: `Finish ${inProgressIds.length} started challenge${inProgressIds.length === 1 ? "" : "s"}`,
      reason: `You already have partial assertion progress on ${inProgressIds.slice(0, 3).join(", ")}.`,
      priority: "high",
    });
  } else {
    focusAreas.push({
      id: "start-next-module",
      title: "Advance to the next curriculum challenge",
      reason: "No partially solved challenges remain—keep your momentum moving forward.",
      priority: "high",
    });
  }

  if (progress.runs < 5) {
    focusAreas.push({
      id: "build-run-habit",
      title: "Run tests earlier while coding",
      reason: "Short edit-run cycles catch layout and syntax mismatches faster.",
      priority: "medium",
    });
  }

  if (Object.keys(progress.activity).length < 3) {
    focusAreas.push({
      id: "establish-streak",
      title: "Aim for three active sessions this week",
      reason: "Consistent 15-minute practice blocks outperform long infrequent sessions.",
      priority: "medium",
    });
  } else {
    focusAreas.push({
      id: "deepen-review",
      title: "Use AI Code Review on completed labs",
      reason: "Refactor passing HTML, CSS, and JS solutions for semantics and maintainability.",
      priority: "low",
    });
  }

  return {
    plan,
    generatedAt: new Date().toISOString(),
    focusAreas,
    statsSummary: {
      completedChallenges: completedIds.size,
      totalRuns: progress.runs,
      practiceHours: Math.round((progress.seconds / 3600) * 10) / 10,
    },
  };
}

export function buildLocalAdvancedChallenges(plan: Plan): AdvancedChallengesResponse {
  const unlockedAll = plan === "pro";
  return {
    plan,
    unlockedAll,
    challenges: unlockedAll
      ? [...ADVANCED_CHALLENGE_CATALOG]
      : ADVANCED_CHALLENGE_CATALOG.filter((item) => item.previewFree),
  };
}

export function buildLocalPremiumProjects(plan: Plan): PremiumProjectsResponse {
  return {
    plan,
    projects: plan === "pro" ? [...PREMIUM_PROJECT_CATALOG] : [],
  };
}

export function projectChecklistStorageKey(userId: string): string {
  return `codecraft.project-steps.v1:${userId}`;
}

export function loadCompletedProjectSteps(userId: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(projectChecklistStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function saveCompletedProjectSteps(userId: string, state: Record<string, boolean>): void {
  try {
    localStorage.setItem(projectChecklistStorageKey(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

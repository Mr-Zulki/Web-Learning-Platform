import type { Challenge, LessonModule, UserProgress } from "./types";
import { CURRICULUM } from "../content";

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function computeStreak(activity: Record<string, number>): number {
  const today = new Date();
  let cursor = new Date(today);
  if (!activity[todayKey(today)]) {
    cursor = addDays(today, -1);
    if (!activity[todayKey(cursor)]) return 0;
  }
  let streak = 0;
  while (activity[todayKey(cursor)]) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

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
      const expected = todayKey(addDays(new Date(`${previous}T00:00:00`), 1));
      current = expected === day ? current + 1 : 1;
    }
    best = Math.max(best, current);
    previous = day;
  }
  return best;
}

export function activitySeries(activity: Record<string, number>, days = 28) {
  const today = new Date();
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(today, index - (days - 1));
    const key = todayKey(date);
    return {
      key,
      count: activity[key] ?? 0,
      date,
      weekday: date.getDay(),
    };
  });
}

export function challengeProgress(progress: UserProgress | undefined, challengeId: string) {
  const passed = progress?.solved[challengeId] ?? 0;
  return {
    passed,
    completedAt: progress?.completed[challengeId],
  };
}

export function isChallengeMastered(progress: UserProgress | undefined, challenge: Challenge) {
  return (progress?.solved[challenge.id] ?? 0) >= challenge.assertions.length;
}

export function moduleTotals(module: LessonModule) {
  return {
    challenges: module.challenges.length,
    assertions: module.challenges.reduce((sum, challenge) => sum + challenge.assertions.length, 0),
  };
}

export function moduleProgress(progress: UserProgress | undefined, module: LessonModule) {
  const total = module.challenges.reduce((sum, challenge) => sum + challenge.assertions.length, 0);
  const passed = module.challenges.reduce(
    (sum, challenge) => sum + Math.min(progress?.solved[challenge.id] ?? 0, challenge.assertions.length),
    0,
  );
  const mastered = module.challenges.filter((challenge) => isChallengeMastered(progress, challenge)).length;
  return {
    passed,
    total,
    mastered,
    challenges: module.challenges.length,
    /** Weighted percentage across every assertion in the module. */
    percent: total === 0 ? 0 : Math.round((passed / total) * 100),
  };
}

export function isModuleComplete(progress: UserProgress | undefined, module: LessonModule) {
  return module.challenges.every((challenge) => isChallengeMastered(progress, challenge));
}

export function isModuleUnlocked(progress: UserProgress | undefined, module: LessonModule) {
  if (module.order === 1) return true;
  const previous = CURRICULUM.find((item) => item.order === module.order - 1);
  return previous ? isModuleComplete(progress, previous) : false;
}

export function overallStats(progress: UserProgress | undefined) {
  const totalChallenges = CURRICULUM.reduce((sum, module) => sum + module.challenges.length, 0);
  const totalAssertions = CURRICULUM.reduce(
    (sum, module) => sum + module.challenges.reduce((inner, challenge) => inner + challenge.assertions.length, 0),
    0,
  );
  const solvedChallenges = CURRICULUM.reduce(
    (sum, module) => sum + module.challenges.filter((challenge) => isChallengeMastered(progress, challenge)).length,
    0,
  );
  const masteredModules = CURRICULUM.filter((module) => isModuleComplete(progress, module)).length;
  const passedAssertions = CURRICULUM.reduce(
    (sum, module) =>
      sum +
      module.challenges.reduce(
        (inner, challenge) => inner + Math.min(progress?.solved[challenge.id] ?? 0, challenge.assertions.length),
        0,
      ),
    0,
  );
  return {
    totalChallenges,
    totalAssertions,
    solvedChallenges,
    masteredModules,
    passedAssertions,
    percent: totalAssertions === 0 ? 0 : Math.round((passedAssertions / totalAssertions) * 100),
    modulePercent: Math.round((masteredModules / CURRICULUM.length) * 100),
  };
}

export function nextChallenge(progress: UserProgress | undefined) {
  for (const module of CURRICULUM) {
    if (!isModuleUnlocked(progress, module)) break;
    for (const [index, challenge] of module.challenges.entries()) {
      if (!isChallengeMastered(progress, challenge)) {
        return { module, challenge, index };
      }
    }
  }
  const last = CURRICULUM[CURRICULUM.length - 1];
  return { module: last, challenge: last.challenges[last.challenges.length - 1], index: last.challenges.length - 1 };
}

export function activeModule(progress: UserProgress | undefined): LessonModule {
  for (const module of CURRICULUM) {
    if (!isModuleComplete(progress, module) && isModuleUnlocked(progress, module)) return module;
  }
  return CURRICULUM[CURRICULUM.length - 1];
}

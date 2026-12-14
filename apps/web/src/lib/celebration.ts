import type { LessonModule, UserProgress } from "./types";
import { isModuleComplete } from "./stats";

const CELEBRATED_KEY = "codecraft.celebrated-badges.v1";

function readCelebratedMap(): Record<string, string[]> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(CELEBRATED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) {
        out[k] = v.filter((item): item is string => typeof item === "string");
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeCelebratedMap(map: Record<string, string[]>): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(CELEBRATED_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors.
  }
}

export function scopeKeyForUser(userId: string | null | undefined): string {
  return userId && userId.trim().length > 0 ? userId : "anon";
}

export function hasCelebratedBadge(userId: string | null | undefined, moduleId: string): boolean {
  const scope = scopeKeyForUser(userId);
  const map = readCelebratedMap();
  return (map[scope] ?? []).includes(moduleId);
}

export function markBadgeCelebrated(userId: string | null | undefined, moduleId: string): void {
  const scope = scopeKeyForUser(userId);
  const map = readCelebratedMap();
  const current = map[scope] ?? [];
  if (current.includes(moduleId)) return;
  map[scope] = [...current, moduleId];
  writeCelebratedMap(map);
}

/**
 * Determine whether a just-finished test run transitioned `module` from
 * incomplete to complete for the first time for this user.
 *
 * Returns true ONLY when:
 * - all assertions in the current challenge passed (`passed >= total`),
 * - the module was NOT already complete before this run,
 * - all other challenges in the module are already mastered (meaning this run
 *   completed the module), and
 * - this user has not previously celebrated this module's badge.
 */
export function shouldTriggerChapterCelebration(params: {
  userId: string | null | undefined;
  previousProgress: UserProgress | undefined;
  module: LessonModule;
  challengeId: string;
  passed: number;
  total: number;
}): boolean {
  const { userId, previousProgress, module, challengeId, passed, total } = params;
  if (total <= 0 || passed < total) return false;
  if (isModuleComplete(previousProgress, module)) return false;
  if (hasCelebratedBadge(userId, module.id)) return false;

  const simulatedProgress: UserProgress = {
    solved: {
      ...(previousProgress?.solved ?? {}),
      [challengeId]: Math.max(previousProgress?.solved[challengeId] ?? 0, passed),
    },
    completed: previousProgress?.completed ?? {},
    runs: (previousProgress?.runs ?? 0) + 1,
    seconds: previousProgress?.seconds ?? 0,
    activity: previousProgress?.activity ?? {},
    streakBest: previousProgress?.streakBest ?? 0,
  };

  return isModuleComplete(simulatedProgress, module);
}

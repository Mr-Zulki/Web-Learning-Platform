import { module1, module2, module3 } from "./modules-01-03";
import { module4, module5 } from "./modules-04-05";
import type { Challenge, LessonModule } from "../lib/types";

export const CURRICULUM: LessonModule[] = [module1, module2, module3, module4, module5];

export const ALL_CHALLENGES = CURRICULUM.flatMap((module) =>
  module.challenges.map((challenge, index) => ({ module, challenge, index })),
);

export const TOTAL_CHALLENGES = ALL_CHALLENGES.length;

export function getModule(id: string): LessonModule | undefined {
  return CURRICULUM.find((module) => module.id === id);
}

export function findChallenge(id: string): { module: LessonModule; challenge: Challenge; index: number } | undefined {
  return ALL_CHALLENGES.find((entry) => entry.challenge.id === id);
}

export function challengeNumber(id: string): number {
  const entry = ALL_CHALLENGES.find((item) => item.challenge.id === id);
  return entry ? entry.index + 1 : 1;
}

export const FAST_TRACK_DOCS = [
  { title: "HTML5 Standard Elements Cheat Sheet", icon: "code" },
  { title: "CSS Specificity Calculator & Matrix", icon: "functions" },
  { title: "Box Model Visualizer Debug Tool", icon: "crop_square" },
];

import {
  htmlStructureChallenges,
  textSemanticsChallenges,
  linksMediaChallenges,
} from "./modules-01-03";
import { formsChallenges } from "./modules-forms";
import { selectorsChallenges, boxModelChallenges } from "./modules-04-05";
import { metadataChallenges } from "./modules-metadata";
import { cssFlowChallenges } from "./modules-css-flow";
import { cssLayoutChallenges } from "./modules-css-layout";
import { cssModernChallenges } from "./modules-css-modern";
import { jsFundamentalsChallenges } from "./modules-js-fundamentals";
import { jsFunctionsChallenges } from "./modules-js-functions";
import { jsDomChallenges } from "./modules-js-dom";
import { jsModernChallenges } from "./modules-js-modern";
import type { Challenge, LessonModule } from "../lib/types";

/**
 * Every challenge in the curriculum, in the order the mapping assigns.
 * The module arrays are banks that exist only to keep authored content
 * together; the CURRICULUM below defines module boundaries.
 */

const CHALLENGE_BANKS: Challenge[][] = [
  htmlStructureChallenges,
  textSemanticsChallenges,
  linksMediaChallenges,
  formsChallenges,
  metadataChallenges,
  selectorsChallenges,
  boxModelChallenges,
  cssFlowChallenges,
  cssLayoutChallenges,
  cssModernChallenges,
  jsFundamentalsChallenges,
  jsFunctionsChallenges,
  jsDomChallenges,
  jsModernChallenges,
];

const CHALLENGE_INDEX = new Map<string, Challenge>();
for (const bank of CHALLENGE_BANKS) {
  for (const challenge of bank) {
    if (CHALLENGE_INDEX.has(challenge.id)) {
      throw new Error(`Duplicate challenge id: ${challenge.id}`);
    }
    CHALLENGE_INDEX.set(challenge.id, challenge);
  }
}

function lessonModule(
  module: Omit<LessonModule, "challenges">,
  challengeIds: string[],
): LessonModule {
  return {
    ...module,
    challenges: challengeIds.map((id) => {
      const challenge = CHALLENGE_INDEX.get(id);
      if (!challenge) throw new Error(`Unknown challenge id: ${id}`);
      return challenge;
    }),
  };
}

export const CURRICULUM: LessonModule[] = [
  lessonModule(
    {
      id: "html-foundations",
      label: "Module 01",
      order: 1,
      focus: "HTML FOUNDATIONS",
      title: "HTML Foundations",
      summary:
        "Parse documents correctly, build a clean heading outline, use semantic landmarks, and mark up inline text with meaning.",
      level: "Beginner",
      minutes: 12,
      xp: 150,
      tags: ["<!DOCTYPE html>", "<main>", "<h1>", "<strong>"],
    },
    ["m1c1", "m2c1", "m1c2", "m1c3", "m2c2"],
  ),
  lessonModule(
    {
      id: "html-content",
      label: "Module 02",
      order: 2,
      focus: "CONTENT, LINKS & MEDIA",
      title: "HTML Content, Links & Media",
      summary:
        "Structure lists and descriptions, connect pages with safe anchors, and embed responsive images with captions.",
      level: "Core",
      minutes: 14,
      xp: 150,
      tags: ["<ul> & <ol>", "<dl>", "<a href>", "<figure>"],
    },
    ["m2c3", "m2c4", "m3c1", "m3c2", "m3c3"],
  ),
  lessonModule(
    {
      id: "html-forms",
      label: "Module 03",
      order: 3,
      focus: "FORMS & INTERACTIVE",
      title: "HTML Forms & Interactive Elements",
      summary:
        "Embed media responsibly, structure real data in tables, and collect input with labelled, natively validated form controls.",
      level: "Core",
      minutes: 16,
      xp: 200,
      tags: ["<video>", "<table>", "<label>", "<select>"],
    },
    ["html-forms-1", "html-forms-2", "html-forms-3", "html-forms-4", "html-forms-5"],
  ),
  lessonModule(
    {
      id: "html-metadata",
      label: "Module 04",
      order: 4,
      focus: "METADATA & ACCESSIBILITY",
      title: "HTML Metadata, Accessibility & Capstone",
      summary:
        "Add native disclosure and dialogs, publish search and social metadata, apply ARIA deliberately, and ship an accessible landing page.",
      level: "Core",
      minutes: 18,
      xp: 250,
      tags: ["<dialog>", "<meta>", "aria-*", "srcset"],
    },
    ["html-meta-1", "html-meta-2", "html-meta-3", "html-meta-4", "html-meta-5"],
  ),
  lessonModule(
    {
      id: "css-selectors",
      label: "Module 05",
      order: 5,
      focus: "CASCADE & SPECIFICITY",
      title: "CSS Selectors & Fundamentals",
      summary:
        "Take control of page presentation. Master element, class, ID selectors, compound selectors, specificity, and interaction states.",
      level: "Intermediate",
      minutes: 18,
      xp: 250,
      tags: [".class-name", "#element-id", "specificity", ":hover"],
    },
    ["m4c1", "m4c2", "m4c3", "m4c4", "m4c5"],
  ),
  lessonModule(
    {
      id: "box-model",
      label: "Module 06",
      order: 6,
      focus: "BOX MODEL & FLOW",
      title: "The CSS Box Model & Flow",
      summary:
        "Understand sizing, auto margins, display modes, color and type systems, and the surfaces that give a page depth.",
      level: "Intermediate",
      minutes: 20,
      xp: 250,
      tags: ["box-sizing", "display", "rem", "box-shadow"],
    },
    ["m5c1", "m5c2", "css-flow-1", "css-flow-2", "css-flow-3"],
  ),
  lessonModule(
    {
      id: "css-layout",
      label: "Module 07",
      order: 7,
      focus: "LAYOUT SYSTEMS",
      title: "CSS Layout Systems",
      summary:
        "Build toolbars and responsive grids, lay pages out with named areas, escape normal flow with positioning, and generate decoration with pseudo-elements.",
      level: "Intermediate",
      minutes: 20,
      xp: 250,
      tags: ["display: flex", "display: grid", "grid-area", "position"],
    },
    ["m5c3", "m5c4", "css-layout-1", "css-layout-2", "css-layout-3"],
  ),
  lessonModule(
    {
      id: "css-modern",
      label: "Module 08",
      order: 8,
      focus: "MOTION & MODERN CSS",
      title: "CSS Motion, Responsive & Modern",
      summary:
        "Ship a design-token system, animate states and entrances responsibly, adopt a mobile-first breakpoint strategy, and combine modern selectors with container queries.",
      level: "Intermediate",
      minutes: 22,
      xp: 300,
      tags: ["custom properties", "transition", "@keyframes", "clamp()"],
    },
    ["css-modern-1", "css-modern-2", "css-modern-3", "css-modern-4", "css-modern-5"],
  ),
  lessonModule(
    {
      id: "js-fundamentals",
      label: "Module 09",
      order: 9,
      focus: "JAVASCRIPT FUNDAMENTALS",
      title: "JavaScript Fundamentals",
      summary:
        "Connect scripts to the DOM, declare values safely, compute with operators, branch with conditions, and loop over data.",
      level: "Beginner",
      minutes: 14,
      xp: 200,
      tags: ["script.js", "console.log", "template literals", "for…of"],
    },
    ["js-intro-1", "js-vars-1", "js-ops-1", "js-logic-1", "js-loops-1"],
  ),
  lessonModule(
    {
      id: "js-functions",
      label: "Module 10",
      order: 10,
      focus: "FUNCTIONS & DATA STRUCTURES",
      title: "Functions and Data Structures",
      summary:
        "Package logic into functions, keep state in closures, transform arrays and objects with array and object methods, and use modern syntax for destructuring, spread and guards.",
      level: "Intermediate",
      minutes: 20,
      xp: 250,
      tags: ["functions", "closures", "filter", "Object.keys"],
    },
    ["js-fn-1", "js-scope-1", "js-arrays-1", "js-objects-1", "js-syntax-1"],
  ),
  lessonModule(
    {
      id: "js-dom",
      label: "Module 11",
      order: 11,
      focus: "DOM & BROWSER INTERACTION",
      title: "DOM and Browser Interaction",
      summary:
        "Select and modify DOM elements, handle events and forms, build the interface from data, and combine it in a small interactive application.",
      level: "Intermediate",
      minutes: 20,
      xp: 250,
      tags: ["querySelector", "addEventListener", "FormData", "createElement"],
    },
    ["js-dom-1", "js-events-1", "js-forms-1", "js-render-1", "js-app-1"],
  ),
  lessonModule(
    {
      id: "js-modern",
      label: "Module 12",
      order: 12,
      focus: "MODERN JAVASCRIPT",
      title: "Modern JavaScript",
      summary:
        "Handle and report errors, persist data with JSON and localStorage, work with promises and async/await, fetch JSON data offline, and finish with an interactive tracker project.",
      level: "Intermediate",
      minutes: 24,
      xp: 300,
      tags: ["try/catch", "JSON", "fetch", "async/await"],
    },
    ["js-errors-1", "js-json-1", "js-async-1", "js-fetch-1", "js-project-1"],
  ),
];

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

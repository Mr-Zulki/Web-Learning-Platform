export type TestContext = {
  doc: Document;
  html: string;
  css: string;
  /** Computed value of `prop` for the first element matching `selector`. */
  style: (selector: string, prop: string) => string;
  /** Numeric pixel value of a computed length property. */
  px: (selector: string, prop: string) => number;
  /** True when a stylesheet rule matching `selector` (and optionally `prop`) exists. */
  hasRule: (selector: string, prop?: string) => boolean;
  count: (selector: string) => number;
  query: (selector: string) => Element | null;
};

export type Assertion = {
  id: string;
  label: string;
  check: (ctx: TestContext) => boolean;
};

export type SyntaxCard = {
  code: string;
  kind: string;
  description: string;
};

export type Challenge = {
  id: string;
  title: string;
  objective: string;
  bullets: string[];
  syntax: SyntaxCard[];
  starter: { html: string; css: string };
  solution: { html: string; css: string };
  assertions: Assertion[];
};

export type LessonModule = {
  id: string;
  label: string;
  order: number;
  focus: string;
  title: string;
  summary: string;
  level: "Beginner" | "Core" | "Intermediate";
  minutes: number;
  xp: number;
  tags: string[];
  challenges: Challenge[];
};

export type EditorFiles = { html: string; css: string };

export type TestResult = { id: string; label: string; passed: boolean; error?: string };

export type UserProgress = {
  /** Best number of assertions passed for each challenge. */
  solved: Record<string, number>;
  /** ISO timestamp when a challenge was first fully passed. */
  completed: Record<string, string>;
  runs: number;
  seconds: number;
  /** ISO date (yyyy-mm-dd) -> test runs that day. */
  activity: Record<string, number>;
  streakBest: number;
};

export type Plan = "free" | "pro";

export type User = {
  id: string;
  name: string;
  email: string;
  plan: Plan;
  createdAt: string;
  isGuest: boolean;
  progress: UserProgress;
};

import type {
  Plan,
  User,
  UserProfile,
  UserProgress,
  EditorFiles,
  SyntaxCard,
  TestResult,
  LessonLevel
} from "@codecraft/shared";

export type {
  Plan,
  User,
  UserProfile,
  UserProgress,
  EditorFiles,
  SyntaxCard,
  TestResult,
  LessonLevel
};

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

export type Challenge = {
  id: string;
  title: string;
  objective: string;
  bullets: string[];
  syntax: SyntaxCard[];
  starter: EditorFiles;
  solution: EditorFiles;
  assertions: Assertion[];
};

export type LessonModule = {
  id: string;
  label: string;
  order: number;
  focus: string;
  title: string;
  summary: string;
  level: LessonLevel;
  minutes: number;
  xp: number;
  tags: string[];
  challenges: Challenge[];
};

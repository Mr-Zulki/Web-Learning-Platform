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
  js: string;
  /** Console output captured from the learner script, in call order. */
  logs: string[];
  /** Uncaught errors and unhandled rejections from the learner script. */
  errors: string[];
  /** Live in-memory `localStorage` contents written by the learner script. */
  storage: Record<string, string>;
  /** Computed value of `prop` for the first element matching `selector`. */
  style: (selector: string, prop: string) => string;
  /** Numeric pixel value of a computed length property. */
  px: (selector: string, prop: string) => number;
  /** True when a stylesheet rule matching `selector` (and optionally `prop`) exists. */
  hasRule: (selector: string, prop?: string) => boolean;
  count: (selector: string) => number;
  query: (selector: string) => Element | null;
  /** Trimmed `textContent` of the first match, or an empty string. */
  text: (selector: string) => string;
  /** Clicks the first match; false when nothing matched. */
  click: (selector: string) => boolean;
  /** Sets a form control's value and fires `input` and `change`. */
  input: (selector: string, value: string) => boolean;
  /** Fires a cancelable `submit` event on the first match. */
  submit: (selector: string) => boolean;
  /** True when a computed color matches `hex` within a small rounding tolerance. */
  sameColor: (actual: string, hex: string) => boolean;
  /** True when `a` and `b` differ by at most `tolerance` (default `1`). */
  near: (a: number, b: number, tolerance?: number) => boolean;
  /** True when a stylesheet contains the given at-rule, e.g. `"media"`. */
  hasAtRule: (atRuleName: string) => boolean;
};

export type Assertion = {
  id: string;
  label: string;
  check: (ctx: TestContext) => boolean | Promise<boolean>;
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

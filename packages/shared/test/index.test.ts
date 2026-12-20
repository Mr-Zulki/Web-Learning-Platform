import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SHARED_VERSION,
  PLANS,
  DEFAULT_PLAN,
  isValidPlan,
  LESSON_LEVELS,
  isValidLessonLevel,
  API_ERROR_CODES,
  ISO_DATE_REGEX,
  isValidDateKey,
  formatDateKey,
  createEmptyUserProgress,
  EMPTY_EDITOR_FILES,
  formatDraftStorageKey,
  isApiErrorResponse,
  isApiSuccessResponse,
  buildPlanEntitlements,
  hasFeatureEntitlement,
  type User,
  type UserProfile,
  type UserProgress,
  type EditorFiles,
  type SyntaxCard,
  type TestResult,
  type ApiErrorResponse,
  type ApiSuccessResponse
} from "../src/index.js";

describe("@codecraft/shared - Constants & Enumerations", () => {
  it("exports matching shared version", () => {
    assert.equal(SHARED_VERSION, "0.1.0");
  });

  it("exports valid plans and default plan", () => {
    assert.deepEqual(PLANS, ["free", "pro"]);
    assert.equal(DEFAULT_PLAN, "free");
    assert.equal(isValidPlan("free"), true);
    assert.equal(isValidPlan("pro"), true);
    assert.equal(isValidPlan("enterprise"), false);
    assert.equal(isValidPlan(null), false);
    assert.equal(isValidPlan(123), false);
  });

  it("exports valid lesson levels", () => {
    assert.deepEqual(LESSON_LEVELS, ["Beginner", "Core", "Intermediate"]);
    assert.equal(isValidLessonLevel("Beginner"), true);
    assert.equal(isValidLessonLevel("Core"), true);
    assert.equal(isValidLessonLevel("Intermediate"), true);
    assert.equal(isValidLessonLevel("Advanced"), false);
  });

  it("exports standard API error codes", () => {
    assert.equal(API_ERROR_CODES.BAD_REQUEST, "BAD_REQUEST");
    assert.equal(API_ERROR_CODES.UNAUTHORIZED, "UNAUTHORIZED");
    assert.equal(API_ERROR_CODES.FORBIDDEN, "FORBIDDEN");
    assert.equal(API_ERROR_CODES.NOT_FOUND, "NOT_FOUND");
    assert.equal(API_ERROR_CODES.CONFLICT, "CONFLICT");
    assert.equal(API_ERROR_CODES.INTERNAL_SERVER_ERROR, "INTERNAL_SERVER_ERROR");
  });

  it("formats and validates calendar date keys (YYYY-MM-DD)", () => {
    assert.equal(ISO_DATE_REGEX.test("2026-11-09"), true);
    assert.equal(ISO_DATE_REGEX.test("2026-1-9"), false);
    assert.equal(isValidDateKey("2026-11-09"), true);
    assert.equal(isValidDateKey("invalid-date"), false);

    const testDate = new Date(2026, 10, 9); // Month is 0-indexed: 10 = November
    assert.equal(formatDateKey(testDate), "2026-11-09");
  });
});

describe("@codecraft/shared - Progress Contracts", () => {
  it("creates empty user progress matching initial state contract", () => {
    const empty = createEmptyUserProgress();
    assert.deepEqual(empty.solved, {});
    assert.deepEqual(empty.completed, {});
    assert.equal(empty.runs, 0);
    assert.equal(empty.seconds, 0);
    assert.deepEqual(empty.activity, {});
    assert.equal(empty.streakBest, 0);
  });
});

describe("@codecraft/shared - Draft Contracts", () => {
  it("provides immutable empty editor files", () => {
    assert.deepEqual(EMPTY_EDITOR_FILES, { html: "", css: "" });
    assert.throws(() => {
      // @ts-expect-error - runtime mutation should fail because of Object.freeze
      EMPTY_EDITOR_FILES.html = "test";
    });
  });

  it("formats draft storage key with user id or anon fallback", () => {
    assert.equal(formatDraftStorageKey("user-123", "ch-01"), "user-123:ch-01");
    assert.equal(formatDraftStorageKey(null, "ch-01"), "anon:ch-01");
    assert.equal(formatDraftStorageKey(undefined, "ch-01"), "anon:ch-01");
  });
});

describe("@codecraft/shared - API Envelope Contracts", () => {
  it("correctly identifies ApiErrorResponse payloads", () => {
    const validError: ApiErrorResponse = {
      statusCode: 404,
      error: "Not Found",
      message: "Resource does not exist"
    };
    assert.equal(isApiErrorResponse(validError), true);

    const internalError: ApiErrorResponse = {
      statusCode: 500,
      error: "Internal Server Error",
      message: "Something went wrong"
    };
    assert.equal(isApiErrorResponse(internalError), true);

    assert.equal(isApiErrorResponse({ statusCode: 200, error: "Not an error" }), false);
    assert.equal(isApiErrorResponse({ statusCode: 404 }), false);
    assert.equal(isApiErrorResponse(null), false);
    assert.equal(isApiErrorResponse("error"), false);
  });

  it("computes Free vs Pro entitlements accurately", () => {
    const free = buildPlanEntitlements("free", { freeDailyLimit: 4, proDailyLimit: 40 });
    assert.equal(free.plan, "free");
    assert.equal(free.aiDailyLimit, 4);
    assert.equal(hasFeatureEntitlement(free, "core_curriculum"), true);
    assert.equal(hasFeatureEntitlement(free, "basic_analytics"), true);
    assert.equal(hasFeatureEntitlement(free, "ai_tutor"), true);
    assert.equal(hasFeatureEntitlement(free, "ai_code_review"), false);
    assert.equal(hasFeatureEntitlement(free, "personalized_roadmap"), false);
    assert.equal(hasFeatureEntitlement(free, "detailed_analytics"), false);

    const pro = buildPlanEntitlements("pro", { freeDailyLimit: 4, proDailyLimit: 40 });
    assert.equal(pro.plan, "pro");
    assert.equal(pro.aiDailyLimit, 40);
    assert.equal(hasFeatureEntitlement(pro, "ai_code_review"), true);
    assert.equal(hasFeatureEntitlement(pro, "personalized_roadmap"), true);
    assert.equal(hasFeatureEntitlement(pro, "detailed_analytics"), true);
    assert.equal(hasFeatureEntitlement(pro, "advanced_challenges"), true);
  });

  it("correctly identifies ApiSuccessResponse payloads", () => {
    const validSuccess: ApiSuccessResponse<{ user: string }> = {
      statusCode: 200,
      data: { user: "Sarah" }
    };
    assert.equal(isApiSuccessResponse(validSuccess), true);

    assert.equal(isApiSuccessResponse({ statusCode: 404, data: null }), false);
    assert.equal(isApiSuccessResponse({ statusCode: 200 }), false);
    assert.equal(isApiSuccessResponse(null), false);
  });
});

describe("@codecraft/shared - Type Integrity Verification", () => {
  it("constructs valid User and UserProfile contracts", () => {
    const profile: UserProfile = {
      id: "demo-user",
      name: "Demo Learner",
      email: "demo@codecraft.dev",
      plan: "free",
      createdAt: "2026-11-09T00:00:00.000Z",
      isGuest: false
    };

    const user: User = {
      ...profile,
      progress: createEmptyUserProgress()
    };

    assert.equal(user.id, "demo-user");
    assert.equal(user.plan, "free");
    assert.equal(user.progress.runs, 0);
  });

  it("constructs valid EditorFiles and TestResult contracts", () => {
    const files: EditorFiles = {
      html: "<h1>Hello</h1>",
      css: "h1 { color: red; }"
    };
    const result: TestResult = {
      id: "rule-1",
      label: "Heading is red",
      passed: true
    };
    const card: SyntaxCard = {
      code: "color: red;",
      kind: "property",
      description: "Sets font color"
    };

    assert.equal(files.html, "<h1>Hello</h1>");
    assert.equal(result.passed, true);
    assert.equal(card.kind, "property");

    const filesWithJs: EditorFiles = {
      html: "<button>Click</button>",
      css: "button { color: blue; }",
      js: "console.log('clicked');"
    };
    assert.equal(filesWithJs.js, "console.log('clicked');");
  });
});

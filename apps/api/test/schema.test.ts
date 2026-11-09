import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getTableConfig } from "drizzle-orm/pg-core";
import {
  authUsers,
  profiles,
  progress,
  completions,
  drafts,
  activity,
  runs,
  profilesRelations,
  progressRelations,
  completionsRelations,
  draftsRelations,
  activityRelations,
  runsRelations,
  type Profile,
  type InsertProfile,
  type Progress,
  type InsertProgress,
  type Completion,
  type InsertCompletion,
  type Draft,
  type InsertDraft,
  type Activity,
  type InsertActivity,
  type Run,
  type InsertRun
} from "../src/db/index.js";
import type {
  UserProfile,
  UserProgress,
  ChallengeCompletionRecord,
  EditorFiles,
  UserDraftRecord,
  DailyActivityRecord,
  LearningRunRecord
} from "@codecraft/shared";

function findIndex(table: any, name: string) {
  const config = getTableConfig(table);
  return config.indexes.find((i: any) => i.config?.name === name);
}

function findForeignKey(table: any, colName: string) {
  const config = getTableConfig(table);
  return config.foreignKeys.find((fk: any) => {
    const ref = fk.reference();
    return ref.columns?.some((c: any) => c.name === colName);
  });
}

function findCheck(table: any, name: string) {
  const config = getTableConfig(table);
  return config.checks.find((c: any) => c.name === name);
}

describe("Database Schema — Six Approved Application Tables (db/schema)", () => {
  it("defines all six application tables and external auth table", () => {
    assert.equal(getTableConfig(profiles).name, "profiles");
    assert.equal(getTableConfig(progress).name, "progress");
    assert.equal(getTableConfig(completions).name, "completions");
    assert.equal(getTableConfig(drafts).name, "drafts");
    assert.equal(getTableConfig(activity).name, "activity");
    assert.equal(getTableConfig(runs).name, "runs");
    assert.equal(getTableConfig(authUsers).name, "users");
  });

  describe("Profiles Table (schema/profiles.ts)", () => {
    const config = getTableConfig(profiles);
    const columns = profiles;

    it("has UUID primary key referencing auth.users(id) with cascade deletion", () => {
      assert.equal(columns.id.primary, true);
      assert.equal(columns.id.dataType, "string");
      assert.equal(columns.id.columnType, "PgUUID");

      const authFk = findForeignKey(profiles, "id");
      assert.ok(authFk, "foreign key for profiles.id must exist");
      assert.equal(authFk.onDelete, "cascade");

      const ref = authFk.reference();
      assert.equal(ref.foreignColumns[0].name, "id");
      assert.equal(getTableConfig(ref.foreignTable).name, "users");
    });

    it("defines required columns with appropriate types and defaults", () => {
      assert.equal(columns.name.notNull, true);
      assert.equal(columns.name.columnType, "PgText");

      assert.equal(columns.email.notNull, true);
      assert.equal(columns.email.columnType, "PgText");

      assert.equal(columns.plan.notNull, true);
      assert.equal(columns.plan.default, "free");

      assert.equal(columns.isGuest.notNull, true);
      assert.equal(columns.isGuest.default, false);

      assert.equal(columns.createdAt.notNull, true);
      assert.equal(columns.createdAt.columnType, "PgTimestampString");

      assert.equal(columns.updatedAt.notNull, true);
      assert.equal(columns.updatedAt.columnType, "PgTimestampString");
    });

    it("enforces unique email index and plan enum check constraint", () => {
      const emailIdx = findIndex(profiles, "profiles_email_idx");
      assert.ok(emailIdx, "profiles_email_idx must exist");
      assert.equal(emailIdx.config.unique, true);
      assert.deepEqual(emailIdx.config.columns.map((c: any) => c.name), ["email"]);

      const planCheck = findCheck(profiles, "profiles_plan_check");
      assert.ok(planCheck, "profiles_plan_check must exist");
    });
  });

  describe("Progress Table (schema/progress.ts)", () => {
    const config = getTableConfig(progress);
    const columns = progress;

    it("has UUID primary key and references profiles(id) with cascade deletion", () => {
      assert.equal(columns.id.primary, true);
      assert.equal(columns.userId.notNull, true);

      const userFk = findForeignKey(progress, "user_id");
      assert.ok(userFk, "foreign key for user_id must exist");
      assert.equal(userFk.onDelete, "cascade");

      const ref = userFk.reference();
      assert.equal(ref.foreignColumns[0].name, "id");
      assert.equal(getTableConfig(ref.foreignTable).name, "profiles");
    });

    it("enforces unique progress record per user", () => {
      const userIdIdx = findIndex(progress, "progress_user_id_idx");
      assert.ok(userIdIdx, "progress_user_id_idx must exist");
      assert.equal(userIdIdx.config.unique, true);
      assert.deepEqual(userIdIdx.config.columns.map((c: any) => c.name), ["user_id"]);
    });

    it("stores structured progress in JSONB with non-negative check constraints", () => {
      assert.equal(columns.solved.columnType, "PgJsonb");
      assert.equal(columns.completed.columnType, "PgJsonb");
      assert.equal(columns.runs.columnType, "PgInteger");
      assert.equal(columns.seconds.columnType, "PgInteger");
      assert.equal(columns.streakBest.columnType, "PgInteger");

      assert.ok(findCheck(progress, "progress_runs_check"));
      assert.ok(findCheck(progress, "progress_seconds_check"));
      assert.ok(findCheck(progress, "progress_streak_best_check"));
    });
  });

  describe("Completions Table (schema/completions.ts)", () => {
    const config = getTableConfig(completions);
    const columns = completions;

    it("has UUID primary key and cascading profile foreign key", () => {
      assert.equal(columns.id.primary, true);
      assert.equal(columns.userId.notNull, true);
      assert.equal(columns.challengeId.notNull, true);
      assert.equal(columns.completedAt.columnType, "PgTimestampString");

      const userFk = findForeignKey(completions, "user_id");
      assert.ok(userFk);
      assert.equal(userFk.onDelete, "cascade");

      const ref = userFk.reference();
      assert.equal(ref.foreignColumns[0].name, "id");
      assert.equal(getTableConfig(ref.foreignTable).name, "profiles");
    });

    it("enforces unique completion per user/challenge and index for history queries", () => {
      const uniqueIdx = findIndex(completions, "completions_user_challenge_idx");
      assert.ok(uniqueIdx, "completions_user_challenge_idx must exist");
      assert.equal(uniqueIdx.config.unique, true);
      assert.deepEqual(uniqueIdx.config.columns.map((c: any) => c.name), ["user_id", "challenge_id"]);

      const historyIdx = findIndex(completions, "completions_user_completed_at_idx");
      assert.ok(historyIdx, "completions_user_completed_at_idx must exist");
      assert.deepEqual(historyIdx.config.columns.map((c: any) => c.name), ["user_id", "completed_at"]);
    });

    it("includes challenge identifier validation check constraint", () => {
      assert.ok(findCheck(completions, "completions_challenge_id_check"));
    });
  });

  describe("Drafts Table (schema/drafts.ts)", () => {
    const config = getTableConfig(drafts);
    const columns = drafts;

    it("preserves HTML/CSS/JS file structure with updated_at timestamp", () => {
      assert.equal(columns.id.primary, true);
      assert.equal(columns.userId.notNull, true);
      assert.equal(columns.challengeId.notNull, true);
      assert.equal(columns.html.notNull, true);
      assert.equal(columns.css.notNull, true);
      assert.equal(columns.js.notNull, false);
      assert.equal(columns.updatedAt.columnType, "PgTimestampString");
    });

    it("enforces one draft per user/challenge and user update index", () => {
      const uniqueIdx = findIndex(drafts, "drafts_user_challenge_idx");
      assert.ok(uniqueIdx, "drafts_user_challenge_idx must exist");
      assert.equal(uniqueIdx.config.unique, true);
      assert.deepEqual(uniqueIdx.config.columns.map((c: any) => c.name), ["user_id", "challenge_id"]);

      const updateIdx = findIndex(drafts, "drafts_user_updated_at_idx");
      assert.ok(updateIdx, "drafts_user_updated_at_idx must exist");
      assert.deepEqual(updateIdx.config.columns.map((c: any) => c.name), ["user_id", "updated_at"]);
    });

    it("has cascading foreign key and challenge ID check constraint", () => {
      const userFk = findForeignKey(drafts, "user_id");
      assert.ok(userFk);
      assert.equal(userFk.onDelete, "cascade");

      const ref = userFk.reference();
      assert.equal(ref.foreignColumns[0].name, "id");
      assert.equal(getTableConfig(ref.foreignTable).name, "profiles");

      assert.ok(findCheck(drafts, "drafts_challenge_id_check"));
    });
  });

  describe("Activity Table (schema/activity.ts)", () => {
    const config = getTableConfig(activity);
    const columns = activity;

    it("uses PostgreSQL native date type for calendar dates", () => {
      assert.equal(columns.date.columnType, "PgDateString");
      assert.equal(columns.date.notNull, true);
      assert.equal(columns.count.columnType, "PgInteger");
      assert.equal(columns.count.notNull, true);
      assert.equal(columns.count.default, 1);
    });

    it("enforces one daily record per user/date and non-negative count check", () => {
      const uniqueIdx = findIndex(activity, "activity_user_date_idx");
      assert.ok(uniqueIdx, "activity_user_date_idx must exist");
      assert.equal(uniqueIdx.config.unique, true);
      assert.deepEqual(uniqueIdx.config.columns.map((c: any) => c.name), ["user_id", "date"]);

      assert.ok(findCheck(activity, "activity_count_check"));
    });

    it("has cascading profile foreign key", () => {
      const userFk = findForeignKey(activity, "user_id");
      assert.ok(userFk);
      assert.equal(userFk.onDelete, "cascade");

      const ref = userFk.reference();
      assert.equal(ref.foreignColumns[0].name, "id");
      assert.equal(getTableConfig(ref.foreignTable).name, "profiles");
    });
  });

  describe("Runs Table (schema/runs.ts)", () => {
    const config = getTableConfig(runs);
    const columns = runs;

    it("stores challenge evaluation run details with duration support", () => {
      assert.equal(columns.id.primary, true);
      assert.equal(columns.userId.notNull, true);
      assert.equal(columns.challengeId.notNull, true);
      assert.equal(columns.passed.columnType, "PgInteger");
      assert.equal(columns.passed.notNull, true);
      assert.equal(columns.total.columnType, "PgInteger");
      assert.equal(columns.total.notNull, true);
      assert.equal(columns.durationMs.columnType, "PgInteger");
      assert.equal(columns.durationMs.notNull, false);
      assert.equal(columns.createdAt.columnType, "PgTimestampString");
    });

    it("includes chronological and per-challenge indexes", () => {
      const createdIdx = findIndex(runs, "runs_user_created_at_idx");
      assert.ok(createdIdx, "runs_user_created_at_idx must exist");
      assert.deepEqual(createdIdx.config.columns.map((c: any) => c.name), ["user_id", "created_at"]);

      const chIdx = findIndex(runs, "runs_user_challenge_idx");
      assert.ok(chIdx, "runs_user_challenge_idx must exist");
      assert.deepEqual(chIdx.config.columns.map((c: any) => c.name), ["user_id", "challenge_id"]);
    });

    it("enforces duration, bounds, and passed <= total check constraints", () => {
      assert.ok(findCheck(runs, "runs_passed_check"));
      assert.ok(findCheck(runs, "runs_total_check"));
      assert.ok(findCheck(runs, "runs_passed_lte_total_check"));
      assert.ok(findCheck(runs, "runs_duration_ms_check"));
      assert.ok(findCheck(runs, "runs_challenge_id_check"));
    });

    it("has cascading profile foreign key", () => {
      const userFk = findForeignKey(runs, "user_id");
      assert.ok(userFk);
      assert.equal(userFk.onDelete, "cascade");

      const ref = userFk.reference();
      assert.equal(ref.foreignColumns[0].name, "id");
      assert.equal(getTableConfig(ref.foreignTable).name, "profiles");
    });
  });

  describe("Drizzle Relational Queries Configuration (schema/relations.ts)", () => {
    it("defines relations for all six tables", () => {
      assert.ok(profilesRelations);
      assert.ok(progressRelations);
      assert.ok(completionsRelations);
      assert.ok(draftsRelations);
      assert.ok(activityRelations);
      assert.ok(runsRelations);
    });
  });

  describe("Inferred Type Inference & Shared Contract Compatibility", () => {
    it("allows building Profile records compatible with UserProfile", () => {
      const dbProfile: Profile = {
        id: "a0000000-0000-0000-0000-000000000001",
        name: "Sarah M.",
        email: "sarah@codecraft.dev",
        plan: "pro",
        isGuest: false,
        createdAt: "2026-11-09T00:00:00.000Z",
        updatedAt: "2026-11-09T00:00:00.000Z"
      };

      const sharedProfile: UserProfile = {
        id: dbProfile.id,
        name: dbProfile.name,
        email: dbProfile.email,
        plan: dbProfile.plan === "pro" ? "pro" : "free",
        createdAt: dbProfile.createdAt,
        isGuest: dbProfile.isGuest
      };

      assert.equal(sharedProfile.id, dbProfile.id);
      assert.equal(sharedProfile.plan, "pro");

      const insertProfile: InsertProfile = {
        id: "a0000000-0000-0000-0000-000000000001",
        name: "Sarah M.",
        email: "sarah@codecraft.dev"
      };
      assert.equal(insertProfile.name, "Sarah M.");
    });

    it("allows building Progress records compatible with UserProgress", () => {
      const dbProgress: Progress = {
        id: "b0000000-0000-0000-0000-000000000001",
        userId: "a0000000-0000-0000-0000-000000000001",
        runs: 5,
        seconds: 360,
        streakBest: 3,
        solved: { m1c1: 4, m1c2: 2 },
        completed: { m1c1: "2026-11-09T10:00:00.000Z" },
        createdAt: "2026-11-09T00:00:00.000Z",
        updatedAt: "2026-11-09T10:00:00.000Z"
      };

      const sharedProgress: UserProgress = {
        solved: dbProgress.solved,
        completed: dbProgress.completed,
        runs: dbProgress.runs,
        seconds: dbProgress.seconds,
        activity: { "2026-11-09": 5 },
        streakBest: dbProgress.streakBest
      };

      assert.equal(sharedProgress.runs, 5);
      assert.equal(sharedProgress.solved.m1c1, 4);

      const insertProgress: InsertProgress = {
        userId: "a0000000-0000-0000-0000-000000000001"
      };
      assert.equal(insertProgress.userId, "a0000000-0000-0000-0000-000000000001");
    });

    it("allows building Completion records compatible with ChallengeCompletionRecord", () => {
      const dbCompletion: Completion = {
        id: "c0000000-0000-0000-0000-000000000001",
        userId: "a0000000-0000-0000-0000-000000000001",
        challengeId: "m1c1",
        completedAt: "2026-11-09T10:00:00.000Z"
      };

      const sharedRecord: ChallengeCompletionRecord = {
        challengeId: dbCompletion.challengeId,
        completedAt: dbCompletion.completedAt
      };

      assert.equal(sharedRecord.challengeId, "m1c1");

      const insertCompletion: InsertCompletion = {
        userId: "a0000000-0000-0000-0000-000000000001",
        challengeId: "m1c1"
      };
      assert.equal(insertCompletion.challengeId, "m1c1");
    });

    it("allows building Draft records compatible with EditorFiles and UserDraftRecord", () => {
      const dbDraft: Draft = {
        id: "d0000000-0000-0000-0000-000000000001",
        userId: "a0000000-0000-0000-0000-000000000001",
        challengeId: "m1c1",
        html: "<h1>Hello</h1>",
        css: "h1 { color: red; }",
        js: null,
        updatedAt: "2026-11-09T11:00:00.000Z"
      };

      const editorFiles: EditorFiles = {
        html: dbDraft.html,
        css: dbDraft.css,
        js: dbDraft.js ?? undefined
      };

      const sharedDraft: UserDraftRecord = {
        userId: dbDraft.userId,
        challengeId: dbDraft.challengeId,
        html: dbDraft.html,
        css: dbDraft.css,
        js: dbDraft.js,
        updatedAt: dbDraft.updatedAt
      };

      assert.equal(editorFiles.html, "<h1>Hello</h1>");
      assert.equal(sharedDraft.challengeId, "m1c1");

      const insertDraft: InsertDraft = {
        userId: "a0000000-0000-0000-0000-000000000001",
        challengeId: "m1c1",
        html: "<p>New</p>"
      };
      assert.equal(insertDraft.html, "<p>New</p>");
    });

    it("allows building Activity records compatible with DailyActivityRecord", () => {
      const dbActivity: Activity = {
        id: "e0000000-0000-0000-0000-000000000001",
        userId: "a0000000-0000-0000-0000-000000000001",
        date: "2026-11-09",
        count: 7,
        createdAt: "2026-11-09T00:00:00.000Z",
        updatedAt: "2026-11-09T12:00:00.000Z"
      };

      const sharedDaily: DailyActivityRecord = {
        date: dbActivity.date,
        count: dbActivity.count
      };

      assert.equal(sharedDaily.date, "2026-11-09");
      assert.equal(sharedDaily.count, 7);

      const insertActivity: InsertActivity = {
        userId: "a0000000-0000-0000-0000-000000000001",
        date: "2026-11-09",
        count: 1
      };
      assert.equal(insertActivity.count, 1);
    });

    it("allows building Run records compatible with LearningRunRecord", () => {
      const dbRun: Run = {
        id: "f0000000-0000-0000-0000-000000000001",
        userId: "a0000000-0000-0000-0000-000000000001",
        challengeId: "m1c1",
        passed: 4,
        total: 4,
        durationMs: 125,
        createdAt: "2026-11-09T12:00:00.000Z"
      };

      const sharedRun: LearningRunRecord = {
        id: dbRun.id,
        userId: dbRun.userId,
        challengeId: dbRun.challengeId,
        passed: dbRun.passed,
        total: dbRun.total,
        durationMs: dbRun.durationMs,
        createdAt: dbRun.createdAt
      };

      assert.equal(sharedRun.passed, 4);
      assert.equal(sharedRun.durationMs, 125);

      const insertRun: InsertRun = {
        userId: "a0000000-0000-0000-0000-000000000001",
        challengeId: "m1c1",
        passed: 3,
        total: 4,
        durationMs: 95
      };
      assert.equal(insertRun.durationMs, 95);
    });
  });
});

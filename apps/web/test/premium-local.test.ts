import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ADVANCED_CHALLENGE_CATALOG,
  PREMIUM_PROJECT_CATALOG,
  createEmptyUserProgress,
} from "@codecraft/shared";
import { findChallenge } from "../src/content/index.js";
import {
  buildLocalAdvancedChallenges,
  buildLocalDetailedAnalytics,
  buildLocalPersonalizedRoadmap,
  buildLocalPremiumProjects,
} from "../src/lib/premium-local.js";

describe("Premium catalog & local helpers", () => {
  it("maps every advanced challenge and project lab to a real curriculum challenge", () => {
    for (const challenge of ADVANCED_CHALLENGE_CATALOG) {
      assert.ok(
        findChallenge(challenge.workspaceChallengeId),
        `Missing challenge ${challenge.workspaceChallengeId}`
      );
    }
    for (const project of PREMIUM_PROJECT_CATALOG) {
      assert.ok(
        findChallenge(project.relatedChallengeId),
        `Missing project challenge ${project.relatedChallengeId}`
      );
      assert.ok(project.steps.length >= 3);
    }
  });

  it("gates advanced challenges and projects honestly between free and pro", () => {
    const freeAdv = buildLocalAdvancedChallenges("free");
    assert.equal(freeAdv.unlockedAll, false);
    assert.equal(freeAdv.challenges.length, 2);

    const proAdv = buildLocalAdvancedChallenges("pro");
    assert.equal(proAdv.unlockedAll, true);
    assert.equal(proAdv.challenges.length, ADVANCED_CHALLENGE_CATALOG.length);

    assert.equal(buildLocalPremiumProjects("free").projects.length, 0);
    assert.equal(buildLocalPremiumProjects("pro").projects.length, PREMIUM_PROJECT_CATALOG.length);
  });

  it("computes detailed analytics and personalized roadmap summaries accurately", () => {
    const progress = {
      ...createEmptyUserProgress(),
      runs: 10,
      seconds: 7200,
      solved: { m1c1: 3, m1c2: 1 },
      completed: { m1c1: "2026-12-10T00:00:00.000Z" },
      activity: { "2026-12-19": 4, "2026-12-20": 6 },
      streakBest: 2,
    };

    const analytics = buildLocalDetailedAnalytics("pro", progress);
    assert.equal(analytics.activityLast30Days.length, 30);
    assert.equal(analytics.totals.activeDays, 2);
    assert.equal(analytics.totals.averageRunsPerActiveDay, 5);
    assert.equal(analytics.challengeAccuracy.length, 2);

    const roadmap = buildLocalPersonalizedRoadmap("pro", progress);
    assert.equal(roadmap.statsSummary.completedChallenges, 1);
    assert.equal(roadmap.statsSummary.practiceHours, 2);
    assert.ok(roadmap.focusAreas.some((area) => area.id === "finish-in-progress"));
  });
});

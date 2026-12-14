import { test, expect } from "@playwright/test";
import { ALL_CHALLENGES } from "../../apps/web/src/content";

/**
 * Permanent curriculum integrity test.
 * Verifies: 60 lessons / 12 modules (5 each), unique ordered ids,
 * the original 40 HTML/CSS lessons are preserved in order, every
 * reference solution passes all assertions, and every starter
 * fails at least one assertion.
 *
 * Curriculum and runner modules are imported in the browser (Vite
 * dev server) because the runner needs DOM APIs.
 */
test("curriculum structure and solution/starter behavior", async ({ page }) => {
  await page.goto("/");
  const payload = await page.evaluate(async () => {
    const content: any = await import("/src/content/index.ts");
    const runner: any = await import("/src/lib/runner.ts");

    const allIds: string[] = content.ALL_CHALLENGES.map((e: any) => e.challenge.id);
    const modules = content.CURRICULUM.map((m: any) => ({
      id: m.id,
      order: m.order,
      ids: m.challenges.map((c: any) => c.id),
    }));

    const perChallenge: Record<
      string,
      { solutionAllPass: boolean; starterFailsAtLeastOne: boolean }
    > = {};
    for (const entry of content.ALL_CHALLENGES) {
      const ch = entry.challenge;
      const solution = await runner.runAssertions(
        ch.solution.html,
        ch.solution.css,
        ch.solution.js,
        ch.assertions,
      );
      const starter = await runner.runAssertions(
        ch.starter.html,
        ch.starter.css,
        ch.starter.js,
        ch.assertions,
      );
      perChallenge[ch.id] = {
        solutionAllPass: solution.results.every((r: any) => r.passed),
        starterFailsAtLeastOne: starter.results.some((r: any) => !r.passed),
      };
    }

    return { totalChallenges: content.TOTAL_CHALLENGES, moduleCount: content.CURRICULUM.length, allIds, modules, perChallenge };
  });

  // Structure: 60 lessons, 12 modules, 5 lessons each, unique ordered ids.
  expect(payload.totalChallenges).toBe(60);
  expect(payload.moduleCount).toBe(12);
  expect(payload.allIds).toHaveLength(60);
  expect(new Set(payload.allIds).size).toBe(60);
  expect(payload.modules.map((m: any) => m.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const m of payload.modules) {
    expect(m.ids).toHaveLength(5);
  }

  // The original 40 HTML/CSS lesson ids, in order.
  const originalIds = [
    "m1c1", "m2c1", "m1c2", "m1c3", "m2c2",
    "m2c3", "m2c4", "m3c1", "m3c2", "m3c3",
    "html-forms-1", "html-forms-2", "html-forms-3", "html-forms-4", "html-forms-5",
    "html-meta-1", "html-meta-2", "html-meta-3", "html-meta-4", "html-meta-5",
    "m4c1", "m4c2", "m4c3", "m4c4", "m4c5",
    "m5c1", "m5c2", "css-flow-1", "css-flow-2", "css-flow-3",
    "m5c3", "m5c4", "css-layout-1", "css-layout-2", "css-layout-3",
    "css-modern-1", "css-modern-2", "css-modern-3", "css-modern-4", "css-modern-5",
  ];
  expect(payload.allIds.slice(0, 40)).toEqual(originalIds);
  expect(new Set(originalIds).size).toBe(40);

  // Every reference solution passes; every starter fails at least one assertion.
  expect(Object.keys(payload.perChallenge)).toHaveLength(60);
  for (const [id, stats] of Object.entries<any>(payload.perChallenge)) {
    expect(stats.solutionAllPass, id).toBe(true);
    expect(stats.starterFailsAtLeastOne, id).toBe(true);
  }
});

const JS_ENTRIES = ALL_CHALLENGES.filter(
  (entry) => entry.challenge.solution.js !== undefined,
);
const JS_IDS = JS_ENTRIES.map((entry) => entry.challenge.id);
const ALL_IDS = ALL_CHALLENGES.map((entry) => entry.challenge.id);
const SOLUTIONS: Record<string, { html: string; css: string; js?: string }> =
  Object.fromEntries(
    JS_ENTRIES.map(({ challenge }) => [
      challenge.id,
      {
        html: challenge.solution.html,
        css: challenge.solution.css,
        js: challenge.solution.js,
      },
    ]),
  );

/**
 * Production build check: boots the minified app and runs every JavaScript
 * reference solution through the real workspace UI and sandbox runner.
 *
 * Run with `npm run test:curriculum:prod` (builds and previews automatically).
 */
test("prod build: every JavaScript reference solution passes in the minified app", async ({ page }) => {
  const baseURL = String(test.info().project.use.baseURL ?? "http://127.0.0.1:5173");
  test.skip(baseURL.includes(":5173"), "run with npm run test:curriculum:prod");

  expect(JS_IDS).toHaveLength(20);

  await page.goto("/auth");
  await page.getByRole("button", { name: /demo account/i }).click();
  await page.waitForURL(/\/(dashboard|roadmap)/, { timeout: 15000 });

  // Seed every challenge as complete so all 12 modules are unlocked, and load
  // each JavaScript reference solution as the learner draft. The init script
  // runs before the app boots on every reload; the guard keeps it to one write.
  await page.addInitScript(
    ({ allIds, solutions }) => {
      if (localStorage.getItem("__codecraft_curriculum_seeded__")) return;
      const raw = localStorage.getItem("codecraft.db.v1");
      if (!raw) return;
      const db = JSON.parse(raw);
      const record = db.users?.find((candidate: any) => candidate.id === db.sessionId);
      if (!record) return;
      record.progress ??= {};
      record.progress.solved ??= {};
      record.progress.completed ??= {};
      for (const id of allIds) {
        record.progress.solved[id] = 99;
        record.progress.completed[id] = new Date().toISOString();
      }
      localStorage.setItem("codecraft.db.v1", JSON.stringify(db));

      const drafts = JSON.parse(localStorage.getItem("codecraft.drafts.v1") ?? "{}");
      for (const [id, files] of Object.entries(solutions)) {
        drafts[`${record.id}:${id}`] = files;
      }
      localStorage.setItem("codecraft.drafts.v1", JSON.stringify(drafts));
      localStorage.setItem("__codecraft_curriculum_seeded__", "1");
    },
    { allIds: ALL_IDS, solutions: SOLUTIONS },
  );

  for (const id of JS_IDS) {
    await page.goto(`/workspace/${id}`);
    try {
      await page.waitForSelector('textarea[aria-label="JavaScript editor"]', { timeout: 10000 });
    } catch {
      throw new Error(`The workspace did not render ${id}; all modules should be unlocked.`);
    }

    await page.getByRole("button", { name: /run tests/i }).first().click();
    try {
      await expect(page.getByText(/All assertions passed/)).toBeVisible({ timeout: 20000 });
    } catch {
      const body = await page.locator("body").innerText();
      throw new Error(`Reference solution for ${id} did not pass in the production build.\n${body}`);
    }
  }
});

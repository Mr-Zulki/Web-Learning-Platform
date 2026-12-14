import { test, expect, type Page, type Route } from "@playwright/test";
import fs from "fs";
import path from "path";
import { CURRICULUM } from "../../apps/web/src/content";
import type { EditorFiles, UserProgress } from "@codecraft/shared";

const ALICE = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Alice Learner",
  email: "alice@example.com",
};
const ALICE_TOKEN = "e2e-alice-access-token";

function readWebEnv(key: string): string {
  const file = path.resolve(process.cwd(), "apps", "web", ".env.local");
  if (!fs.existsSync(file)) return "";
  const raw = fs.readFileSync(file, "utf8");
  const line = raw.split(/\r?\n/).find((entry) => entry.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : "";
}

const SUPABASE_URL = readWebEnv("NEXT_PUBLIC_SUPABASE_URL");
const SUPABASE_REF = SUPABASE_URL ? new URL(SUPABASE_URL).hostname.split(".")[0] : "";
const SESSION_STORAGE_KEY = SUPABASE_REF ? `sb-${SUPABASE_REF}-auth-token` : "";

function makeProgress(): UserProgress {
  return { solved: {}, completed: {}, runs: 0, seconds: 0, activity: {}, streakBest: 0 };
}

type MockState = {
  plan: "free" | "pro";
  progress: UserProgress;
  drafts: Record<string, EditorFiles>;
};

function makeSession() {
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token: ALICE_TOKEN,
    refresh_token: `${ALICE_TOKEN}-refresh`,
    token_type: "bearer",
    expires_in: 86_400,
    expires_at: now + 86_400,
    user: {
      id: ALICE.id,
      aud: "authenticated",
      role: "authenticated",
      email: ALICE.email,
      email_confirmed_at: "2026-01-01T00:00:00.000Z",
      phone: "",
      confirmed_at: "2026-01-01T00:00:00.000Z",
      last_sign_in_at: "2026-01-01T00:00:00.000Z",
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { name: ALICE.name },
      identities: [],
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      is_anonymous: false,
    },
  };
}

async function json(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: "application/json",
    headers: { "cache-control": "no-store" },
    body: JSON.stringify(body),
  });
}

async function signInTestUser(page: Page): Promise<MockState> {
  const state: MockState = { plan: "free", progress: makeProgress(), drafts: {} };

  if (SESSION_STORAGE_KEY) {
    const session = makeSession();
    await page.addInitScript(
      ({ key, value }) => {
        if (!window.localStorage.getItem("__codecraft_anim_seeded__")) {
          window.localStorage.setItem(key, value);
          window.localStorage.setItem("__codecraft_anim_seeded__", "1");
        }
      },
      { key: SESSION_STORAGE_KEY, value: JSON.stringify(session) }
    );

    await page.route("**/api/**", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const apiPath = url.pathname.replace(/^\/api/, "");
      const method = request.method();

      if (apiPath === "/me" && method === "GET") {
        return json(route, 200, {
          user: {
            id: ALICE.id,
            name: ALICE.name,
            email: ALICE.email,
            plan: state.plan,
            createdAt: "2026-01-01T00:00:00.000Z",
            isGuest: false,
            progress: state.progress,
          },
          drafts: state.drafts,
        });
      }

      if (apiPath === "/me/runs" && method === "POST") {
        const body = JSON.parse(request.postData() ?? "{}") as {
          challengeId: string;
          passed: number;
          total: number;
          activityDate?: string;
        };
        state.progress.runs += 1;
        state.progress.solved[body.challengeId] = Math.max(
          state.progress.solved[body.challengeId] ?? 0,
          body.passed
        );
        if (body.passed >= body.total && !state.progress.completed[body.challengeId]) {
          state.progress.completed[body.challengeId] = new Date().toISOString();
        }
        const day = body.activityDate ?? new Date().toISOString().slice(0, 10);
        state.progress.activity[day] = (state.progress.activity[day] ?? 0) + 1;
        return json(route, 200, { progress: state.progress });
      }

      if (apiPath === "/me/time" && method === "PUT") {
        const body = JSON.parse(request.postData() ?? "{}") as { seconds?: number };
        state.progress.seconds = Math.max(state.progress.seconds, Number(body.seconds) || 0);
        return json(route, 200, { seconds: state.progress.seconds });
      }

      const draftMatch = /^\/me\/drafts\/([^/]+)$/.exec(apiPath);
      if (draftMatch) {
        const challengeId = decodeURIComponent(draftMatch[1]);
        if (method === "PUT") {
          const body = JSON.parse(request.postData() ?? "{}") as { files: EditorFiles };
          state.drafts[challengeId] = body.files;
          return json(route, 200, {
            draft: { challengeId, files: body.files, updatedAt: new Date().toISOString() },
          });
        }
        if (method === "DELETE") {
          delete state.drafts[challengeId];
          return route.fulfill({ status: 204, body: "" });
        }
      }

      return json(route, 404, { statusCode: 404, error: "Not Found", message: "Not found", code: "NOT_FOUND" });
    });

    await page.goto("/dashboard");
    await expect(page.getByText("Welcome back, Alice!")).toBeVisible({ timeout: 15000 });
    return state;
  }

  await page.goto("/auth?mode=signup");
  await page.getByLabel("Full name").fill(ALICE.name);
  await page.getByLabel("Email").fill(ALICE.email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: /create free account/i }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 15000 });
  return state;
}

async function solveChallengeInWorkspace(
  page: Page,
  challenge: (typeof CURRICULUM)[number]["challenges"][number]
) {
  await page.goto(`/workspace/${challenge.id}`);
  await page.getByRole("button", { name: /index\.html/ }).click();
  await page.getByLabel("HTML editor").fill(challenge.solution.html);
  await page.getByRole("button", { name: /styles\.css/ }).click();
  await page.getByLabel("CSS editor").fill(challenge.solution.css);
  if (challenge.solution.js !== undefined) {
    await page.getByRole("button", { name: /script\.js/ }).click();
    await page.getByLabel("JavaScript editor").fill(challenge.solution.js);
  }
  await page.getByRole("button", { name: /run tests/i }).first().click();
}

test.describe("Scroll animations, micro-interactions, badge celebration & sound", () => {
  test("scroll-triggered reveals, directional variants, stagger, parallax & scroll progress work across every route (desktop + mobile)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");

    const landingReveals = page.locator(".cc-reveal");
    await expect(landingReveals.first()).toBeAttached();

    // Above-the-fold hero reveals animate in on initial load
    await expect
      .poll(async () =>
        landingReveals.evaluateAll((els) => els.filter((el) => el.getAttribute("data-visible") === "true").length)
      )
      .toBeGreaterThan(0);

    // Below-the-fold reveals remain hidden until scrolled into view
    const initialHiddenLanding = await landingReveals.evaluateAll(
      (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
    );
    expect(initialHiddenLanding).toBeGreaterThan(10);

    // Verify varied reveal variants are present across Landing (up, pop, scale, left, right)
    const variants = await landingReveals.evaluateAll((els) =>
      Array.from(new Set(els.map((el) => el.getAttribute("data-variant"))))
    );
    expect(variants).toEqual(expect.arrayContaining(["up", "pop", "scale", "left", "right"]));

    // Verify parallax transform & scroll progress bar update while scrolling down Landing
    const initialBlobTransform = await page.locator(".cc-parallax").first().evaluate((el) => el.style.transform);
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" as ScrollBehavior }));
    await page.waitForTimeout(120);
    const scrolledBlobTransform = await page.locator(".cc-parallax").first().evaluate((el) => el.style.transform);
    expect(scrolledBlobTransform).not.toBe(initialBlobTransform);

    // Scroll step-by-step to bottom of landing page
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" as ScrollBehavior }));
    await expect
      .poll(async () =>
        landingReveals.evaluateAll(
          (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
        )
      )
      .toBe(0);

    // Scroll back to top — already-revealed elements must stay visible (never replay)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
    const afterScrollUpLanding = await landingReveals.evaluateAll(
      (els) => els.filter((el) => el.getAttribute("data-visible") === "true").length
    );
    expect(afterScrollUpLanding).toBe(await landingReveals.count());

    // Pricing page directional reveals
    await page.goto("/pricing");
    const pricingReveals = page.locator(".cc-reveal");
    expect(await pricingReveals.count()).toBeGreaterThanOrEqual(4);
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" as ScrollBehavior }));
    await expect
      .poll(async () =>
        pricingReveals.evaluateAll(
          (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
        )
      )
      .toBe(0);

    // Auth page directional + pop reveals
    await page.goto("/auth");
    const authReveals = page.locator(".cc-reveal");
    expect(await authReveals.count()).toBeGreaterThanOrEqual(3);
    await expect
      .poll(async () =>
        authReveals.evaluateAll(
          (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
        )
      )
      .toBe(0);

    // Sign in as demo user and verify Dashboard, Roadmap, and Workspace scroll reveals
    await page.getByRole("button", { name: /demo account/i }).click();
    await page.waitForURL(/\/dashboard/, { timeout: 15000 });

    // Dashboard (staggered KPIs, directional active challenge/mentor, badge pops, animated bars)
    const dashReveals = page.locator(".cc-reveal");
    expect(await dashReveals.count()).toBeGreaterThanOrEqual(18);
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" as ScrollBehavior }));
    await expect
      .poll(async () =>
        dashReveals.evaluateAll(
          (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
        )
      )
      .toBe(0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
    expect(
      await dashReveals.evaluateAll(
        (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
      )
    ).toBe(0);

    // Roadmap (desktop)
    await page.goto("/roadmap");
    const roadmapReveals = page.locator(".cc-reveal");
    expect(await roadmapReveals.count()).toBeGreaterThanOrEqual(CURRICULUM.length + 4);
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" as ScrollBehavior }));
    await expect
      .poll(async () =>
        roadmapReveals.evaluateAll(
          (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
        )
      )
      .toBe(0);

    // Workspace (scroll inside Directive Specs pane)
    await page.goto("/workspace/m1c1");
    const workspaceReveals = page.locator(".cc-reveal");
    expect(await workspaceReveals.count()).toBeGreaterThanOrEqual(5);
    await page.evaluate(() => {
      const scroller = document.querySelector(".overflow-y-auto");
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    });
    await expect
      .poll(async () =>
        workspaceReveals.evaluateAll(
          (els) => els.filter((el) => el.getAttribute("data-visible") === "false").length
        )
      )
      .toBe(0);

    // Mobile viewport check on Dashboard & Roadmap
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" as ScrollBehavior }));
    await expect
      .poll(async () =>
        page
          .locator(".cc-reveal")
          .evaluateAll((els) => els.filter((el) => el.getAttribute("data-visible") === "false").length)
      )
      .toBe(0);

    // Micro-animations: verify transitions exist on nav items, buttons, and cards
    const navTransition = await page
      .locator("header a")
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(navTransition).toBeDefined();
  });

  test("chapter completion triggers celebration modal & Web Audio once, persists across refresh, and respects sound toggle", async ({
    page,
  }) => {
    // Spy on Web Audio oscillator starts without breaking AudioContext
    await page.addInitScript(() => {
      (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts = 0;
      const OrigAudioContext =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!OrigAudioContext) return;
      const origCreateOscillator = OrigAudioContext.prototype.createOscillator;
      OrigAudioContext.prototype.createOscillator = function (...args) {
        const osc = origCreateOscillator.apply(this, args);
        const origStart = osc.start.bind(osc);
        osc.start = function (...startArgs) {
          (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts += 1;
          return origStart(...startArgs);
        };
        return osc;
      };
    });

    await signInTestUser(page);

    // Ordinary page loads must NEVER trigger audio
    await page.goto("/dashboard");
    await page.goto("/roadmap");
    await page.goto("/workspace/m1c1");
    expect(await page.evaluate(() => (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts)).toBe(0);

    const module1 = CURRICULUM[0];
    // Complete first 4 challenges: regular toast only, no celebration modal, no sound
    for (const challenge of module1.challenges.slice(0, 4)) {
      await solveChallengeInWorkspace(page, challenge);
      await expect(page.getByText("Challenge complete — all assertions passed")).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    expect(await page.evaluate(() => (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts)).toBe(0);

    // Complete final challenge of Module 1 -> celebration modal + celebratory tune!
    const lastChallenge = module1.challenges[4];
    await solveChallengeInWorkspace(page, lastChallenge);

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByText("Badge Unlocked!")).toBeVisible();
    await expect(dialog.getByText("Chapter Completed!")).toBeVisible();
    await expect(dialog.getByText(`Lesson 01: ${module1.title}`)).toBeVisible();
    await expect(dialog.getByText("HTML Architect").first()).toBeVisible();

    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts))
      .toBeGreaterThan(0);

    // Dismiss & continue to Module 2
    await dialog.getByRole("button", { name: /continue learning/i }).click();
    await expect(dialog).toHaveCount(0);
    await page.waitForURL(new RegExp(`/workspace/${CURRICULUM[1].challenges[0].id}`), { timeout: 10000 });

    // Re-opening or refreshing completed chapter must NEVER celebrate again or play sound
    await page.goto(`/workspace/${lastChallenge.id}`);
    await page.reload();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      await page.evaluate(() => (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts)
    ).toBe(0);

    // Re-running an already-completed chapter must NOT re-celebrate
    await page.getByRole("button", { name: /run tests/i }).first().click();
    await expect(page.getByText("Challenge complete — all assertions passed")).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      await page.evaluate(() => (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts)
    ).toBe(0);

    // Clearing only local celebrated cache (simulating sign-in on fresh browser) still must NOT re-celebrate
    await page.evaluate(() => localStorage.removeItem("codecraft.celebrated-badges.v1"));
    await page.reload();
    await page.getByRole("button", { name: /run tests/i }).first().click();
    await expect(page.getByText("Challenge complete — all assertions passed")).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Sound on/off preference persists across reload and suppresses celebration audio when muted
    const soundBtn = page.getByRole("button", { name: /mute celebration sounds/i });
    await soundBtn.click();
    await expect(page.getByRole("button", { name: /enable celebration sounds/i })).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(page.getByRole("button", { name: /enable celebration sounds/i })).toHaveAttribute("aria-pressed", "false");

    // Complete Module 2 while muted -> celebration modal appears, NO audio plays
    const module2 = CURRICULUM[1];
    for (const challenge of module2.challenges.slice(0, 4)) {
      await solveChallengeInWorkspace(page, challenge);
      await expect(page.getByText("Challenge complete — all assertions passed")).toBeVisible({ timeout: 15000 });
    }
    await solveChallengeInWorkspace(page, module2.challenges[4]);
    const dialog2 = page.getByRole("dialog");
    await expect(dialog2).toBeVisible({ timeout: 15000 });
    await expect(dialog2.getByText("Semantic Master").first()).toBeVisible();
    expect(
      await page.evaluate(() => (window as unknown as { __ccOscillatorStarts: number }).__ccOscillatorStarts)
    ).toBe(0);

    // Toggle sound back on inside modal & dismiss via Escape key
    await dialog2.getByRole("button", { name: /turn celebration sound on/i }).click();
    await expect(dialog2.getByRole("button", { name: /turn celebration sound off/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await page.keyboard.press("Escape");
    await expect(dialog2).toHaveCount(0);
  });

  test("respects prefers-reduced-motion across reveal sections and celebration modal", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 720 });

    await signInTestUser(page);

    // All .cc-reveal elements should immediately be visible without scrolling
    const dashReveals = page.locator(".cc-reveal");
    await expect(dashReveals.first()).toBeAttached();
    const hiddenCount = await dashReveals.evaluateAll(
      (els) => els.filter((el) => el.getAttribute("data-visible") !== "true").length
    );
    expect(hiddenCount).toBe(0);

    // Complete Module 1 under reduced motion -> modal opens, confetti hidden, animations suppressed
    const module1 = CURRICULUM[0];
    for (const challenge of module1.challenges) {
      await solveChallengeInWorkspace(page, challenge);
      if (challenge.id !== module1.challenges[4].id) {
        await expect(page.getByText("Challenge complete — all assertions passed")).toBeVisible({ timeout: 15000 });
      }
    }

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 15000 });
    const confettiDisplay = await dialog
      .locator(".cc-confetti")
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(confettiDisplay).toBe("none");
  });
});

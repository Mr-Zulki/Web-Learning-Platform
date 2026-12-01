import { test, expect, type Page, type Route } from "@playwright/test";
import fs from "fs";
import path from "path";
import { CURRICULUM } from "../../apps/web/src/content";
import type { EditorFiles, UserProgress } from "@codecraft/shared";

const ALICE = { id: "11111111-1111-4111-8111-111111111111", name: "Alice Learner", email: "alice@example.com" };
const BOB = { id: "22222222-2222-4222-8222-222222222222", name: "Bob Learner", email: "bob@example.com" };

const ALICE_TOKEN = "e2e-alice-access-token";
const BOB_TOKEN = "e2e-bob-access-token";

function readWebEnv(key: string): string {
  const file = path.resolve(process.cwd(), "apps", "web", ".env.local");
  const raw = fs.readFileSync(file, "utf8");
  const line = raw.split(/\r?\n/).find((entry) => entry.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : "";
}

const SUPABASE_URL = readWebEnv("NEXT_PUBLIC_SUPABASE_URL");
const SUPABASE_REF = new URL(SUPABASE_URL).hostname.split(".")[0];
const SESSION_STORAGE_KEY = `sb-${SUPABASE_REF}-auth-token`;

function makeProgress(): UserProgress {
  return { solved: {}, completed: {}, runs: 0, seconds: 0, activity: {}, streakBest: 0 };
}

type MockState = {
  plan: "free" | "pro";
  progress: UserProgress;
  drafts: Record<string, EditorFiles>;
};

function makeState(): MockState {
  return { plan: "free", progress: makeProgress(), drafts: {} };
}

function makeSession(token: string, user: typeof ALICE) {
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token: token,
    refresh_token: `${token}-refresh`,
    token_type: "bearer",
    expires_in: 86_400,
    expires_at: now + 86_400,
    user: {
      id: user.id,
      aud: "authenticated",
      role: "authenticated",
      email: user.email,
      email_confirmed_at: "2026-01-01T00:00:00.000Z",
      phone: "",
      confirmed_at: "2026-01-01T00:00:00.000Z",
      last_sign_in_at: "2026-01-01T00:00:00.000Z",
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { name: user.name },
      identities: [],
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      is_anonymous: false,
    },
  };
}

async function seedSession(page: Page, session: ReturnType<typeof makeSession>) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!window.localStorage.getItem("__codecraft_e2e_seeded__")) {
        window.localStorage.setItem(key, value);
        window.localStorage.setItem("__codecraft_e2e_seeded__", "1");
      }
    },
    { key: SESSION_STORAGE_KEY, value: JSON.stringify(session) }
  );
}

async function json(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: "application/json",
    headers: { "cache-control": "no-store" },
    body: JSON.stringify(body),
  });
}

type ApiHooks = {
  failDraftWrites?: () => boolean;
};

function userPayload(user: typeof ALICE, state: MockState) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    plan: state.plan,
    createdAt: "2026-01-01T00:00:00.000Z",
    isGuest: false,
    progress: state.progress,
  };
}

async function installApi(
  page: Page,
  states: { alice: MockState; bob: MockState },
  hooks: ApiHooks = {}
) {
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const apiPath = url.pathname.replace(/^\/api/, "");
    const method = request.method();
    const authorization = request.headers()["authorization"] ?? "";
    const token = authorization.replace(/^Bearer\s+/, "");

    const who = token === ALICE_TOKEN ? "alice" : token === BOB_TOKEN ? "bob" : null;
    if (!who) {
      return json(route, 401, {
        statusCode: 401,
        error: "Unauthorized",
        message: "Authentication required.",
        code: "UNAUTHORIZED",
      });
    }

    const state = states[who];
    const user = who === "alice" ? ALICE : BOB;

    if (apiPath === "/me" && method === "GET") {
      return json(route, 200, { user: userPayload(user, state), drafts: state.drafts });
    }

    if (apiPath === "/me" && method === "PATCH") {
      const body = JSON.parse(request.postData() ?? "{}") as { plan?: "free" | "pro" };
      state.plan = body.plan === "pro" ? "pro" : "free";
      return json(route, 200, { plan: state.plan });
    }

    if (apiPath === "/me/time" && method === "PUT") {
      const body = JSON.parse(request.postData() ?? "{}") as { seconds?: number };
      state.progress.seconds = Math.max(state.progress.seconds, Number(body.seconds) || 0);
      return json(route, 200, { seconds: state.progress.seconds });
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

    const draftMatch = /^\/me\/drafts\/([^/]+)$/.exec(apiPath);
    if (draftMatch) {
      const challengeId = decodeURIComponent(draftMatch[1]);

      if (method === "PUT") {
        if (hooks.failDraftWrites?.()) {
          return json(route, 500, {
            statusCode: 500,
            error: "Internal Server Error",
            message: "Temporary write failure.",
            code: "INTERNAL_SERVER_ERROR",
          });
        }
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

    return json(route, 404, {
      statusCode: 404,
      error: "Not Found",
      message: "Route not found.",
      code: "NOT_FOUND",
    });
  });
}

async function installAuth(page: Page, sessions: { alice: ReturnType<typeof makeSession>; bob: ReturnType<typeof makeSession> }) {
  await page.route("**/auth/v1/logout**", (route) => route.fulfill({ status: 204, body: "" }));

  await page.route("**/auth/v1/token**", async (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as {
      email?: string;
      password?: string;
    };
    const email = (body.email ?? "").toLowerCase();

    if (email === ALICE.email && body.password === "password123") {
      return json(route, 200, sessions.alice);
    }
    if (email === BOB.email && body.password === "password123") {
      return json(route, 200, sessions.bob);
    }

    return json(route, 400, {
      error: "invalid_grant",
      error_description: "Invalid login credentials",
      msg: "Invalid login credentials",
    });
  });
}

test("a draft saved through the API is restored after a full refresh", async ({ page }) => {
  const alice = makeState();
  const bob = makeState();
  const session = makeSession(ALICE_TOKEN, ALICE);

  await seedSession(page, session);
  await installApi(page, { alice, bob });

  await page.goto("/workspace/m1c1");
  await page.getByRole("button", { name: /index\.html/ }).click();
  const editor = page.getByLabel("HTML editor");
  await expect(editor).toBeVisible();

  const draft = '<h1 id="e2e-persisted">Hello API</h1>';
  await editor.fill(draft);

  // Autosave is debounced by 500 ms; wait until the API mock has the write.
  await expect.poll(() => alice.drafts.m1c1?.html).toBe(draft);

  await page.reload();
  await page.getByRole("button", { name: /index\.html/ }).click();
  await expect(page.getByLabel("HTML editor")).toHaveValue(draft);
});

test("logout and a second authenticated user cannot see the first user's data", async ({ page }) => {
  const alice = makeState();
  alice.drafts.m1c1 = { html: "<p>alice-private-draft</p>", css: "" };
  const bob = makeState();

  await seedSession(page, makeSession(ALICE_TOKEN, ALICE));
  await installApi(page, { alice, bob });
  await installAuth(page, {
    alice: makeSession(ALICE_TOKEN, ALICE),
    bob: makeSession(BOB_TOKEN, BOB),
  });

  await page.goto("/dashboard");
  await expect(page.getByText("Welcome back, Alice!")).toBeVisible();

  await page.getByRole("button", { name: /Alice Learner/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("http://127.0.0.1:5173/");

  await page.goto("/workspace/m1c1");
  await page.waitForURL(/\/auth/);

  await page.locator('input[type="email"]').fill(BOB.email);
  await page.locator('input[type="password"]').fill("password123");
  await page.locator('button[type="submit"]').click();

  await page.waitForURL(/\/workspace\/m1c1/);
  await expect(page.getByText("Welcome back, Bob!")).toHaveCount(0);

  await page.goto("/dashboard");
  await expect(page.getByText("Welcome back, Bob!")).toBeVisible();

  await page.goto("/workspace/m1c1");
  await page.getByRole("button", { name: /index\.html/ }).click();
  await expect(page.getByLabel("HTML editor")).not.toHaveValue("<p>alice-private-draft</p>");

  // Alice's data was never modified by Bob's session.
  expect(alice.drafts.m1c1.html).toBe("<p>alice-private-draft</p>");
  expect(bob.drafts.m1c1).toBeUndefined();
});

test("a failed draft save is retried after refresh instead of being lost", async ({ page }) => {
  const alice = makeState();
  const bob = makeState();
  let failures = 1;

  await seedSession(page, makeSession(ALICE_TOKEN, ALICE));
  await installApi(
    page,
    { alice, bob },
    {
      failDraftWrites: () => {
        if (failures <= 0) return false;
        failures -= 1;
        return true;
      },
    }
  );

  await page.goto("/workspace/m1c1");
  await page.getByRole("button", { name: /index\.html/ }).click();
  const editor = page.getByLabel("HTML editor");
  await expect(editor).toBeVisible();

  const draft = '<h1 id="e2e-retry">Never lose me</h1>';
  await editor.fill(draft);

  // The server rejected the write, so the API state is unchanged...
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("codecraft.sync-queue.v1") ?? ""))
    .toContain("draft");
  expect(alice.drafts.m1c1).toBeUndefined();

  // ...but the queued operation is replayed after a full reload.
  await page.reload();
  await page.getByRole("button", { name: /index\.html/ }).click();
  await expect(page.getByLabel("HTML editor")).toHaveValue(draft);
  await expect.poll(() => alice.drafts.m1c1?.html).toBe(draft);
});

test("challenge execution and grading still pass the reference solution", async ({ page }) => {
  const alice = makeState();
  const bob = makeState();
  const challenge = CURRICULUM[0].challenges[0];

  await seedSession(page, makeSession(ALICE_TOKEN, ALICE));
  await installApi(page, { alice, bob });

  await page.goto(`/workspace/${challenge.id}`);
  await page.getByRole("button", { name: /index\.html/ }).click();
  await page.getByLabel("HTML editor").fill(challenge.solution.html);
  await page.getByRole("button", { name: /styles\.css/ }).click();
  await page.getByLabel("CSS editor").fill(challenge.solution.css);
  await page.getByRole("button", { name: "Run Tests" }).first().click();

  await expect(page.getByText("Challenge complete — all assertions passed")).toBeVisible({
    timeout: 15000,
  });
});

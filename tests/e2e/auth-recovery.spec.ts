import { test, expect, type Page, type Route } from "@playwright/test";
import fs from "fs";
import path from "path";
import type { EditorFiles, UserProgress } from "@codecraft/shared";

const ALICE = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Alice Learner",
  email: "alice@example.com",
};
const ALICE_TOKEN = "e2e-alice-access-token";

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

async function json(route: Route, status: number, body: unknown) {
  await route.fulfill({
    status,
    contentType: "application/json",
    headers: { "cache-control": "no-store" },
    body: JSON.stringify(body),
  });
}

async function seedSession(page: Page, session: ReturnType<typeof makeSession>) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!window.localStorage.getItem("__codecraft_e2e_auth_seeded__")) {
        window.localStorage.setItem(key, value);
        window.localStorage.setItem("__codecraft_e2e_auth_seeded__", "1");
      }
    },
    { key: SESSION_STORAGE_KEY, value: JSON.stringify(session) }
  );
}

test("signup sends emailRedirectTo and shows confirmation instructions without error styling", async ({ page }) => {
  let capturedRedirectTo: string | null = null;

  await page.route("**/auth/v1/signup**", async (route) => {
    const url = new URL(route.request().url());
    capturedRedirectTo = url.searchParams.get("redirect_to");
    return json(route, 200, {
      user: {
        id: ALICE.id,
        aud: "authenticated",
        role: "authenticated",
        email: ALICE.email,
        identities: [{ id: "id-1", user_id: ALICE.id, identity_data: {}, provider: "email" }],
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      session: null,
    });
  });

  await page.goto("/auth?mode=signup");
  await page.getByPlaceholder("Ada Lovelace").fill(ALICE.name);
  await page.getByPlaceholder("you@company.com").fill(ALICE.email);
  await page.getByPlaceholder("••••••••").fill("password123");
  await page.getByRole("button", { name: /Create free account/ }).click();

  await expect(
    page.getByText("Check your email inbox and click the confirmation link to continue.")
  ).toBeVisible();
  expect(capturedRedirectTo).toBe("http://127.0.0.1:5173/auth");
});

test("email confirmation callback establishes session, shows success state, redirects to dashboard, and survives refresh", async ({ page }) => {
  const session = makeSession(ALICE_TOKEN, ALICE);

  await page.route("**/auth/v1/user**", async (route) => {
    return json(route, 200, session.user);
  });

  await page.route("**/api/me", async (route) => {
    const auth = route.request().headers()["authorization"] ?? "";
    expect(auth).toBe(`Bearer ${ALICE_TOKEN}`);
    return json(route, 200, {
      user: {
        id: ALICE.id,
        name: ALICE.name,
        email: ALICE.email,
        plan: "free",
        createdAt: "2026-01-01T00:00:00.000Z",
        isGuest: false,
        progress: makeProgress(),
      },
      drafts: {} as Record<string, EditorFiles>,
    });
  });

  await page.goto(
    `/#access_token=${ALICE_TOKEN}&refresh_token=${ALICE_TOKEN}-refresh&expires_in=86400&token_type=bearer&type=signup`
  );

  await page.waitForURL("http://127.0.0.1:5173/dashboard");
  await expect(page.getByText("Welcome back, Alice!")).toBeVisible();
  await expect(page.getByText("Email confirmed! You are now signed in.")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Welcome back, Alice!")).toBeVisible();
});

test("expired confirmation link redirects to /auth with a clear prompt", async ({ page }) => {
  await page.goto(
    "/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"
  );

  await page.waitForURL("http://127.0.0.1:5173/auth");
  await expect(
    page.getByText(/Your confirmation link has expired or was already used/i)
  ).toBeVisible();
});

test("dashboard shows a controlled recovery UI instead of a blank screen when /api/me returns 500, and recovers on retry", async ({ page }) => {
  const session = makeSession(ALICE_TOKEN, ALICE);
  let failApi = true;

  await seedSession(page, session);
  await page.route("**/api/me", async (route) => {
    if (failApi) {
      return json(route, 500, {
        statusCode: 500,
        error: "Internal Server Error",
        message: "An unexpected error occurred while processing the request.",
        code: "INTERNAL_SERVER_ERROR",
      });
    }
    return json(route, 200, {
      user: {
        id: ALICE.id,
        name: ALICE.name,
        email: ALICE.email,
        plan: "free",
        createdAt: "2026-01-01T00:00:00.000Z",
        isGuest: false,
        progress: makeProgress(),
      },
      drafts: {},
    });
  });

  await page.goto("/dashboard");
  const alert = page.getByRole("alert", { name: "Something went wrong on our side" });
  await expect(alert).toBeVisible({ timeout: 15000 });
  await expect(alert.getByText("500 • Server Error")).toBeVisible();
  await expect(alert.getByText("An unexpected error occurred while processing the request.")).toBeVisible();
  await expect(alert.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(alert.getByRole("button", { name: "Sign out" })).toBeVisible();

  failApi = false;
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Welcome back, Alice!")).toBeVisible();
});

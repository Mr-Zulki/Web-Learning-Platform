import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createEmptyUserProgress,
  type AiTutorRequest,
  type EditorFiles,
  type Plan,
  type RecordRunRequest,
  type User
} from "@codecraft/shared";
import { buildApp } from "../src/app.js";
import {
  buildSystemPrompt,
  createAiQuotaStore,
  createGroqProvider,
  GROQ_API_BASE_URL,
  type AiProvider
} from "../src/ai/index.js";
import { AuthError, type AuthService, type AuthenticatedUser } from "../src/auth/index.js";
import { DEFAULT_GROQ_MODEL, loadEnv } from "../src/config/env.js";
import { ApiError } from "../src/errors/index.js";
import type { LearningRepository, LearningSnapshot } from "../src/learning/index.js";

const FREE_USER_ID = "11111111-1111-4111-8111-111111111111";
const PRO_USER_ID = "22222222-2222-4222-8222-222222222222";
const TEST_SECRET_KEY = "gsk_test_super_secret_do_not_leak_123456";

function makeAuthUser(id: string, email: string): AuthenticatedUser {
  return {
    id,
    role: "authenticated",
    email,
    isAnonymous: false,
    sessionId: `session-${id}`,
    claims: { sub: id, role: "authenticated", user_metadata: { name: email.split("@")[0] } }
  };
}

const TEST_AUTH: AuthService = {
  isConfigured: true,
  jwksUrl: null,
  issuer: null,
  audience: "authenticated",
  async authenticate(header) {
    if (header === "Bearer free") return makeAuthUser(FREE_USER_ID, "free@example.com");
    if (header === "Bearer pro") return makeAuthUser(PRO_USER_ID, "pro@example.com");
    throw new AuthError("invalid_token", "Invalid token.");
  }
};

function makeRepository(): LearningRepository {
  const users = new Map<string, User>([
    [
      FREE_USER_ID,
      {
        id: FREE_USER_ID,
        name: "free",
        email: "free@example.com",
        plan: "free",
        createdAt: "2026-12-01T00:00:00.000Z",
        isGuest: false,
        progress: createEmptyUserProgress()
      }
    ],
    [
      PRO_USER_ID,
      {
        id: PRO_USER_ID,
        name: "pro",
        email: "pro@example.com",
        plan: "pro",
        createdAt: "2026-12-01T00:00:00.000Z",
        isGuest: false,
        progress: createEmptyUserProgress()
      }
    ]
  ]);
  const drafts = new Map<string, Record<string, EditorFiles>>();

  return {
    async getSnapshot(caller): Promise<LearningSnapshot> {
      const user = users.get(caller.id);
      if (!user) throw new Error("missing test user");
      return {
        user: structuredClone(user),
        drafts: structuredClone(drafts.get(caller.id) ?? {})
      };
    },
    async updatePlan(caller, plan: Plan) {
      const user = users.get(caller.id);
      if (!user) throw new Error("missing test user");
      user.plan = plan;
      return plan;
    },
    async recordRun(caller, _input: RecordRunRequest) {
      const user = users.get(caller.id);
      if (!user) throw new Error("missing test user");
      return structuredClone(user.progress);
    },
    async setTimeSpent(_caller, seconds: number) {
      return seconds;
    },
    async saveDraft(caller, challengeId, files) {
      const map = drafts.get(caller.id) ?? {};
      map[challengeId] = files;
      drafts.set(caller.id, map);
      return { challengeId, files, updatedAt: new Date().toISOString() };
    },
    async deleteDraft(caller, challengeId) {
      delete drafts.get(caller.id)?.[challengeId];
    }
  };
}

function makeSampleRequest(overrides: Partial<AiTutorRequest> = {}): AiTutorRequest {
  return {
    mode: "explain",
    message: "How does Flexbox center items?",
    context: {
      challengeId: "m7c1",
      challengeTitle: "Flexbox Alignment",
      objective: "Center the card inside the container.",
      html: "<div class=\"box\"><span>Hi</span></div>",
      css: ".box { display: flex; }"
    },
    ...overrides
  };
}

describe("Groq environment configuration", () => {
  it("defaults GROQ_MODEL to a supported fast model and leaves GROQ_API_KEY optional", () => {
    const config = loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" });
    assert.equal(config.GROQ_API_KEY, undefined);
    assert.equal(config.GROQ_MODEL, DEFAULT_GROQ_MODEL);
    assert.equal(config.GROQ_MODEL, "openai/gpt-oss-20b");
  });

  it("reads trimmed GROQ_API_KEY and custom GROQ_MODEL", () => {
    const config = loadEnv({
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      GROQ_API_KEY: `  ${TEST_SECRET_KEY}  `,
      GROQ_MODEL: "openai/gpt-oss-120b"
    });
    assert.equal(config.GROQ_API_KEY, TEST_SECRET_KEY);
    assert.equal(config.GROQ_MODEL, "openai/gpt-oss-120b");
  });

  it("rejects invalid GROQ_MODEL and excessive AI_TIMEOUT_MS", () => {
    assert.throws(
      () => loadEnv({ NODE_ENV: "test", GROQ_MODEL: "invalid model with spaces!" }),
      /Invalid GROQ_MODEL/
    );
    assert.throws(
      () => loadEnv({ NODE_ENV: "test", AI_TIMEOUT_MS: "999999" }),
      /Invalid AI_TIMEOUT_MS/
    );
  });

  it("reports aiTutor as configured in /health/config without leaking the key", async () => {
    const config = loadEnv({
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      DATABASE_URL: "postgresql://u:p@localhost:5432/db",
      SUPABASE_URL: "https://demo.supabase.co",
      GROQ_API_KEY: TEST_SECRET_KEY
    });
    const app = buildApp({
      config,
      auth: TEST_AUTH,
      health: {
        database: { async check() { return { ok: true as const, durationMs: 1 }; } },
        config
      },
      learning: makeRepository()
    });
    try {
      const health = await app.inject({ method: "GET", url: "/health/config" });
      assert.equal(health.statusCode, 200);
      assert.equal(health.json().checks.aiTutor, "configured");
      assert.ok(!health.payload.includes(TEST_SECRET_KEY));
      assert.ok(!health.payload.includes("gsk_"));

      const status = await app.inject({ method: "GET", url: "/ai/status" });
      assert.equal(status.statusCode, 200);
      assert.deepEqual(status.json(), {
        configured: true,
        provider: "groq",
        model: DEFAULT_GROQ_MODEL
      });
      assert.ok(!status.payload.includes(TEST_SECRET_KEY));
    } finally {
      await app.close();
    }
  });
});

describe("Groq-only provider", () => {
  it("fails honestly when GROQ_API_KEY is missing without faking responses", async () => {
    const provider = createGroqProvider({ apiKey: undefined });
    const status = provider.status();
    assert.equal(status.configured, false);
    assert.equal(status.provider, null);
    assert.equal(status.model, null);
    assert.match(status.reason ?? "", /GROQ_API_KEY/);

    await assert.rejects(
      () => provider.complete(makeSampleRequest()),
      (error: unknown) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.statusCode, 503);
        assert.equal(error.code, "ai_not_configured");
        return true;
      }
    );
  });

  it("calls Groq's official OpenAI-compatible Chat Completions endpoint with bounded tokens", async () => {
    let capturedUrl = "";
    let capturedAuth = "";
    let capturedBody: Record<string, unknown> = {};

    const provider = createGroqProvider({
      apiKey: TEST_SECRET_KEY,
      model: "openai/gpt-oss-20b",
      fetchImpl: async (input, init) => {
        capturedUrl = String(input);
        const headers = new Headers(init?.headers);
        capturedAuth = headers.get("authorization") ?? "";
        capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: { content: "Use `justify-content: center` and `align-items: center`." },
                finish_reason: "stop"
              }
            ]
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
    });

    const result = await provider.complete(makeSampleRequest());
    assert.equal(capturedUrl, `${GROQ_API_BASE_URL}/chat/completions`);
    assert.equal(capturedAuth, `Bearer ${TEST_SECRET_KEY}`);
    assert.equal(capturedBody.model, "openai/gpt-oss-20b");
    assert.equal(capturedBody.max_completion_tokens, 900);
    assert.equal(capturedBody.reasoning_effort, "low");
    assert.equal(result.provider, "groq");
    assert.equal(result.model, "openai/gpt-oss-20b");
    assert.match(result.reply, /justify-content/);
  });

  it("omits reasoning_effort for non-gpt-oss models and truncates oversized code context", async () => {
    let capturedBody: Record<string, unknown> = {};
    const hugeCode = "a".repeat(20_000);

    const provider = createGroqProvider({
      apiKey: TEST_SECRET_KEY,
      model: "custom-groq-model",
      fetchImpl: async (_input, init) => {
        capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
        return new Response(
          JSON.stringify({ choices: [{ message: { content: "Looks good!" } }] }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
    });

    await provider.complete(
      makeSampleRequest({
        context: { challengeTitle: "Big file", html: hugeCode, css: hugeCode }
      })
    );
    assert.equal("reasoning_effort" in capturedBody, false);
    const messages = capturedBody.messages as Array<{ role: string; content: string }>;
    assert.match(messages[0].content, /truncated/);
    assert.ok(messages[0].content.length < 12_000);
  });

  it("uses progressive hint stages based on prior assistant turns", () => {
    const level1 = buildSystemPrompt(makeSampleRequest({ mode: "hint", history: [] }));
    const level2 = buildSystemPrompt(
      makeSampleRequest({
        mode: "hint",
        history: [
          { role: "user", content: "Hint?" },
          { role: "assistant", content: "Think about the flex axes." }
        ]
      })
    );
    const level3 = buildSystemPrompt(
      makeSampleRequest({
        mode: "hint",
        history: [
          { role: "user", content: "Hint 1" },
          { role: "assistant", content: "Reply 1" },
          { role: "user", content: "Hint 2" },
          { role: "assistant", content: "Reply 2" }
        ]
      })
    );
    assert.match(level1, /Hint level 1/);
    assert.match(level2, /Hint level 2/);
    assert.match(level3, /Hint level 3/);
  });

  it("handles invalid Groq API key (401/403) without leaking the key", async () => {
    for (const status of [401, 403]) {
      const provider = createGroqProvider({
        apiKey: TEST_SECRET_KEY,
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              error: { message: `Invalid API Key: ${TEST_SECRET_KEY}`, type: "invalid_request_error" }
            }),
            { status, headers: { "content-type": "application/json" } }
          )
      });

      await assert.rejects(
        () => provider.complete(makeSampleRequest()),
        (error: unknown) => {
          assert.ok(error instanceof ApiError);
          assert.equal(error.statusCode, 503);
          assert.equal(error.code, "ai_invalid_key");
          assert.ok(!error.message.includes(TEST_SECRET_KEY));
          return true;
        }
      );
    }
  });

  it("handles Groq HTTP 429 burst and daily usage limits, propagates Retry-After, and refunds quota", async () => {
    const quotaStore = createAiQuotaStore({ now: () => new Date("2026-12-20T12:00:00.000Z") });
    const rateLimitedProvider: AiProvider = createGroqProvider({
      apiKey: TEST_SECRET_KEY,
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            error: { message: "Rate limit reached for tokens per minute (TPM)." }
          }),
          {
            status: 429,
            headers: { "content-type": "application/json", "retry-after": "12" }
          }
        )
    });

    const app = buildApp({
      config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent", AI_FREE_DAILY_LIMIT: "2" }),
      auth: TEST_AUTH,
      learning: makeRepository(),
      aiProvider: rateLimitedProvider,
      aiQuotaStore: quotaStore
    });
    try {
      const res = await app.inject({
        method: "POST",
        url: "/ai/chat",
        headers: { authorization: "Bearer free" },
        payload: { mode: "explain", message: "Explain grid" }
      });
      assert.equal(res.statusCode, 429);
      assert.equal(res.json().code, "AI_PROVIDER_RATE_LIMITED");
      assert.equal(res.headers["retry-after"], "12");
      assert.match(res.json().message, /12s/);
      assert.ok(!res.payload.includes(TEST_SECRET_KEY));
      assert.equal((await quotaStore.snapshot(FREE_USER_ID, 2)).remainingToday, 2);
    } finally {
      await app.close();
    }

    const dailyLimitProvider = createGroqProvider({
      apiKey: TEST_SECRET_KEY,
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            error: { message: "Rate limit reached for tokens per day (TPD)." }
          }),
          { status: 429, headers: { "content-type": "application/json" } }
        )
    });
    await assert.rejects(
      () => dailyLimitProvider.complete(makeSampleRequest()),
      (error: unknown) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.statusCode, 429);
        assert.equal(error.code, "AI_PROVIDER_RATE_LIMITED");
        assert.match(error.message, /daily usage limit/i);
        return true;
      }
    );
  });

  it("handles Groq timeout (AbortError) and refunds user quota", async () => {
    const quotaStore = createAiQuotaStore({ now: () => new Date("2026-12-20T12:00:00.000Z") });
    const timeoutProvider = createGroqProvider({
      apiKey: TEST_SECRET_KEY,
      timeoutMs: 25,
      fetchImpl: async (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const abortErr = new Error("aborted");
            abortErr.name = "AbortError";
            reject(abortErr);
          });
        })
    });

    const app = buildApp({
      config: loadEnv({ NODE_ENV: "test", LOG_LEVEL: "silent", AI_FREE_DAILY_LIMIT: "2" }),
      auth: TEST_AUTH,
      learning: makeRepository(),
      aiProvider: timeoutProvider,
      aiQuotaStore: quotaStore
    });
    try {
      const res = await app.inject({
        method: "POST",
        url: "/ai/chat",
        headers: { authorization: "Bearer free" },
        payload: { mode: "debug", message: "Why is this broken?" }
      });
      assert.equal(res.statusCode, 503);
      assert.equal(res.json().code, "ai_timeout");
      assert.equal((await quotaStore.snapshot(FREE_USER_ID, 2)).remainingToday, 2);
    } finally {
      await app.close();
    }
  });

  it("handles decommissioned models, provider 5xx errors, malformed JSON, and empty output", async () => {
    const cases: Array<{ name: string; fetchImpl: typeof fetch; expectedCode: string }> = [
      {
        name: "model_decommissioned",
        fetchImpl: async () =>
          new Response(
            JSON.stringify({ error: { code: "model_decommissioned", message: "deprecated" } }),
            { status: 400, headers: { "content-type": "application/json" } }
          ),
        expectedCode: "ai_model_unavailable"
      },
      {
        name: "provider_500",
        fetchImpl: async () => new Response("Internal error", { status: 500 }),
        expectedCode: "ai_provider_error"
      },
      {
        name: "network_error",
        fetchImpl: async () => {
          throw new TypeError("fetch failed");
        },
        expectedCode: "ai_provider_unavailable"
      },
      {
        name: "malformed_json",
        fetchImpl: async () => new Response("not-json", { status: 200 }),
        expectedCode: "ai_provider_error"
      },
      {
        name: "empty_completion_length",
        fetchImpl: async () =>
          new Response(
            JSON.stringify({ choices: [{ message: { content: "" }, finish_reason: "length" }] }),
            { status: 200, headers: { "content-type": "application/json" } }
          ),
        expectedCode: "ai_provider_error"
      }
    ];

    for (const tc of cases) {
      const provider = createGroqProvider({
        apiKey: TEST_SECRET_KEY,
        fetchImpl: tc.fetchImpl
      });
      await assert.rejects(
        () => provider.complete(makeSampleRequest()),
        (error: unknown) => {
          assert.ok(error instanceof ApiError, tc.name);
          assert.equal(error.statusCode, 503, tc.name);
          assert.equal(error.code, tc.expectedCode, tc.name);
          assert.ok(!error.message.includes(TEST_SECRET_KEY), tc.name);
          return true;
        }
      );
    }
  });
});

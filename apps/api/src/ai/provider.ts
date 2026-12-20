import type { AiStatusResponse, AiTutorMode, AiTutorRequest } from "@codecraft/shared";
import { DEFAULT_GROQ_MODEL, type EnvConfig } from "../config/env.js";
import { ApiError } from "../errors/index.js";

export interface AiCompletionResult {
  readonly reply: string;
  readonly provider: string;
  readonly model: string;
}

export interface AiProvider {
  status(): AiStatusResponse;
  complete(input: AiTutorRequest): Promise<AiCompletionResult>;
}

export interface GroqProviderOptions {
  readonly apiKey?: string;
  readonly model?: string;
  readonly timeoutMs?: number;
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
}

export const GROQ_PROVIDER_NAME = "groq";
export const GROQ_API_BASE_URL = "https://api.groq.com/openai/v1";

const MAX_CONTEXT_CODE_CHARS = 4_000;
const MAX_OBJECTIVE_CHARS = 1_000;
const MAX_ERROR_CHARS = 1_000;
const MAX_HISTORY_TURNS = 10;
const MAX_HISTORY_TURN_CHARS = 1_500;
const MAX_MESSAGE_CHARS = 4_000;
const DEFAULT_TIMEOUT_MS = 25_000;

/**
 * Completion token budgets tuned for Groq's free-tier TPM limits while giving
 * reasoning models like `openai/gpt-oss-20b` enough room to emit a complete answer.
 */
const MAX_COMPLETION_TOKENS: Record<AiTutorMode, number> = {
  explain: 900,
  hint: 650,
  debug: 900,
  review: 1_400
};

function truncate(value: string | undefined, max: number): string {
  if (!value) return "";
  return value.length > max ? `${value.slice(0, max)}\n/* ...truncated... */` : value;
}

const MODE_INSTRUCTIONS: Record<AiTutorMode, string> = {
  explain:
    "Give a clear, friendly, beginner-accessible explanation of the HTML, CSS, or JavaScript concept. Use short paragraphs and concise fenced markdown code blocks (`html`, `css`, or `js`) when helpful.",
  hint:
    "Use progressive hints instead of revealing the complete solution. Start with a gentle conceptual nudge on the first hint, point to the relevant selector/property/API on follow-up hints, and only give specific step clues if the learner is still stuck. Never paste the full final answer unless the learner asks after multiple tries.",
  debug:
    "Identify the likely syntax, logic, or assertion issue in the learner's current code. Explain why it happens clearly and show the minimal fix using a small fenced markdown code block.",
  review:
    "Perform a structured senior-engineer code review covering Correctness, Semantics & Accessibility, Readability, and Concrete Improvements. Use concise bullet points and fenced markdown code blocks for suggested edits."
};

function countPriorAssistantTurns(input: AiTutorRequest): number {
  return (input.history ?? []).filter((turn) => turn.role === "assistant").length;
}

export function buildSystemPrompt(input: AiTutorRequest): string {
  const sections = [
    "You are CodeCraft Buddy, a friendly, concise, accurate frontend engineering tutor helping learners master HTML, CSS, and JavaScript.",
    `Task mode: ${input.mode.toUpperCase()}. ${MODE_INSTRUCTIONS[input.mode]}`,
    "Format responses cleanly in Markdown with fenced code blocks that include language tags (`html`, `css`, `js`). Stay encouraging, direct, and never claim to execute code you did not run."
  ];

  if (input.mode === "hint") {
    const priorReplies = countPriorAssistantTurns(input);
    const hintStage =
      priorReplies === 0
        ? "Hint level 1 (gentle conceptual nudge — do NOT reveal code solution)."
        : priorReplies === 1
          ? "Hint level 2 (point to the specific area, tag, property, or API to inspect — still avoid the complete solution)."
          : "Hint level 3 (give a clear directional step or tiny illustrative snippet without dumping the entire finished file).";
    sections.push(`Progressive hint stage: ${hintStage}`);
  }

  const ctx = input.context;
  if (ctx) {
    const contextLines: string[] = [];
    if (ctx.challengeTitle) contextLines.push(`Lesson: ${truncate(ctx.challengeTitle, 200)}`);
    if (ctx.challengeId) contextLines.push(`Challenge ID: ${ctx.challengeId}`);
    if (ctx.objective) contextLines.push(`Objective: ${truncate(ctx.objective, MAX_OBJECTIVE_CHARS)}`);
    if (ctx.lastError) contextLines.push(`Last test failure: ${truncate(ctx.lastError, MAX_ERROR_CHARS)}`);
    if (ctx.html?.trim()) {
      contextLines.push(`Current HTML:\n\`\`\`html\n${truncate(ctx.html, MAX_CONTEXT_CODE_CHARS)}\n\`\`\``);
    }
    if (ctx.css?.trim()) {
      contextLines.push(`Current CSS:\n\`\`\`css\n${truncate(ctx.css, MAX_CONTEXT_CODE_CHARS)}\n\`\`\``);
    }
    if (ctx.js?.trim()) {
      contextLines.push(`Current JS:\n\`\`\`js\n${truncate(ctx.js, MAX_CONTEXT_CODE_CHARS)}\n\`\`\``);
    }
    if (contextLines.length > 0) {
      sections.push(`Active workspace context:\n${contextLines.join("\n\n")}`);
    }
  }

  return sections.join("\n\n");
}

function buildMessages(
  input: AiTutorRequest
): Array<{ role: "user" | "assistant"; content: string }> {
  const history = (input.history ?? []).slice(-MAX_HISTORY_TURNS).map((turn) => ({
    role: turn.role,
    content: truncate(turn.content, MAX_HISTORY_TURN_CHARS)
  }));
  return [...history, { role: "user" as const, content: truncate(input.message, MAX_MESSAGE_CHARS) }];
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function parseRetryAfterSeconds(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;

  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) {
    return Math.min(Math.ceil(numeric), 86_400);
  }

  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    const diffSeconds = Math.ceil((parsedDate - Date.now()) / 1000);
    if (diffSeconds > 0) return Math.min(diffSeconds, 86_400);
  }

  return undefined;
}

interface GroqErrorBody {
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
}

async function readGroqErrorMeta(response: Response): Promise<{ code?: string; message?: string }> {
  try {
    const text = await response.text();
    if (!text) return {};
    const parsed = JSON.parse(text) as GroqErrorBody;
    return {
      code: typeof parsed.error?.code === "string" ? parsed.error.code.toLowerCase() : undefined,
      message: typeof parsed.error?.message === "string" ? parsed.error.message.toLowerCase() : undefined
    };
  } catch {
    return {};
  }
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw ApiError.serviceUnavailable(
        "Groq took too long to respond. Please try again in a moment.",
        "ai_timeout"
      );
    }
    throw ApiError.serviceUnavailable(
      "Could not reach Groq right now. Please try again shortly.",
      "ai_provider_unavailable"
    );
  } finally {
    clearTimeout(timer);
  }
}

function buildGroqRequestBody(
  model: string,
  input: AiTutorRequest,
  systemPrompt: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model,
    max_completion_tokens: MAX_COMPLETION_TOKENS[input.mode],
    temperature: input.mode === "debug" || input.mode === "review" ? 0.2 : 0.4,
    messages: [{ role: "system", content: systemPrompt }, ...messages]
  };

  // GPT-OSS reasoning models accept `reasoning_effort`; keeping it low for chat
  // speeds up replies and reduces free-tier token-per-minute consumption.
  if (model.startsWith("openai/gpt-oss-")) {
    body.reasoning_effort = input.mode === "review" ? "medium" : "low";
  }

  return body;
}

/**
 * Groq-only OpenAI-compatible Chat Completions provider.
 *
 * All requests stay strictly on the Fastify API server and `GROQ_API_KEY` is
 * never returned to clients or included in thrown errors or logs.
 */
export function createGroqProvider(options: GroqProviderOptions = {}): AiProvider {
  const apiKey = options.apiKey?.trim() || undefined;
  const model = options.model?.trim() || DEFAULT_GROQ_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const baseUrl = normalizeBaseUrl(options.baseUrl ?? GROQ_API_BASE_URL);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  if (!apiKey) {
    return {
      status(): AiStatusResponse {
        return {
          configured: false,
          provider: null,
          model: null,
          reason:
            "AI Tutor isn't connected yet. Add GROQ_API_KEY on the API server to enable CodeCraft Buddy."
        };
      },
      async complete(): Promise<AiCompletionResult> {
        throw ApiError.serviceUnavailable(
          "AI Tutor is not configured on this server. Set GROQ_API_KEY on the API server to enable it.",
          "ai_not_configured"
        );
      }
    };
  }

  return {
    status(): AiStatusResponse {
      return {
        configured: true,
        provider: GROQ_PROVIDER_NAME,
        model
      };
    },

    async complete(input: AiTutorRequest): Promise<AiCompletionResult> {
      const systemPrompt = buildSystemPrompt(input);
      const messages = buildMessages(input);
      const requestBody = buildGroqRequestBody(model, input, systemPrompt, messages);

      const response = await fetchWithTimeout(
        fetchImpl,
        `${baseUrl}/chat/completions`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify(requestBody)
        },
        timeoutMs
      );

      if (!response.ok) {
        const meta = await readGroqErrorMeta(response);

        if (response.status === 429) {
          const retryAfterSeconds = parseRetryAfterSeconds(response.headers.get("retry-after"));
          const isDailyLimit =
            meta.message?.includes("tokens per day") || meta.message?.includes("requests per day");
          const waitHint = retryAfterSeconds
            ? ` Please wait about ${retryAfterSeconds}s and try again.`
            : " Please wait a moment and try again.";
          const message = isDailyLimit
            ? "Groq's free-tier daily usage limit has been reached. Please try again after the limit resets."
            : `Groq's free-tier rate limit was hit.${waitHint}`;
          throw new ApiError(
            429,
            "AI_PROVIDER_RATE_LIMITED",
            message,
            retryAfterSeconds ? { retryAfterSeconds } : undefined
          );
        }

        if (response.status === 401 || response.status === 403) {
          throw ApiError.serviceUnavailable(
            "The configured Groq API key was rejected. Please verify GROQ_API_KEY on the API server.",
            "ai_invalid_key"
          );
        }

        if (
          meta.code === "model_not_found" ||
          meta.code === "model_decommissioned" ||
          response.status === 404
        ) {
          throw ApiError.serviceUnavailable(
            "The configured Groq model is unavailable or unsupported. Please check GROQ_MODEL on the API server.",
            "ai_model_unavailable"
          );
        }

        throw ApiError.serviceUnavailable(
          "Groq couldn't complete that request right now. Please try again shortly.",
          "ai_provider_error"
        );
      }

      let data: {
        choices?: Array<{
          message?: { content?: string | null };
          finish_reason?: string | null;
        }>;
      };
      try {
        data = (await response.json()) as typeof data;
      } catch {
        throw ApiError.serviceUnavailable(
          "Groq returned an unreadable response. Please try again.",
          "ai_provider_error"
        );
      }

      const reply = (data.choices?.[0]?.message?.content ?? "").trim();
      if (!reply) {
        const truncated = data.choices?.[0]?.finish_reason === "length";
        throw ApiError.serviceUnavailable(
          truncated
            ? "The AI Tutor hit its response limit before finishing. Try asking a more specific question."
            : "Groq returned an empty response. Please try again.",
          "ai_provider_error"
        );
      }

      return { reply, provider: GROQ_PROVIDER_NAME, model };
    }
  };
}

export function createAiProviderFromConfig(config: EnvConfig): AiProvider {
  return createGroqProvider({
    apiKey: config.GROQ_API_KEY,
    model: config.GROQ_MODEL,
    timeoutMs: config.AI_TIMEOUT_MS,
    baseUrl: GROQ_API_BASE_URL
  });
}

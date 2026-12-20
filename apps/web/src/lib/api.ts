import type {
  AdvancedChallengesResponse,
  AiStatusResponse,
  AiTutorRequest,
  AiTutorResponse,
  DetailedAnalyticsResponse,
  EntitlementsResponse,
  MeResponse,
  PersonalizedRoadmapResponse,
  PremiumProjectsResponse,
  RecordRunRequest,
  RecordRunResponse,
  SaveDraftResponse,
  SetTimeSpentResponse,
  UpdatePlanResponse,
  UpdateProjectStepResponse
} from "@codecraft/shared";
import type { EditorFiles, Plan } from "./types";
import { supabase } from "./supabase";

/**
 * Thin typed client for the CodeCraft API.
 *
 * The access token always comes from the current Supabase session; no user id
 * is ever sent in a payload for authorization purposes. Requests default to
 * the same-origin `/api` prefix, which the dev server (and production reverse
 * proxy) forwards to the Fastify API.
 */

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() || "/api";

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly details: unknown;

  constructor(status: number, code: string | undefined, message: string, details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function currentAccessToken(): Promise<string> {
  if (!supabase) {
    throw new ApiRequestError(
      503,
      "AUTH_NOT_CONFIGURED",
      "Authentication is not configured."
    );
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) {
    throw new ApiRequestError(401, "UNAUTHORIZED", "Authentication is required.");
  }
  return data.session.access_token;
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshedAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const { data, error } = await supabase.auth.refreshSession();
    if (error || !data.session) return null;
    return data.session.access_token;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true
): Promise<T> {
  const token = await currentAccessToken();
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${token}`);
  if (init.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      credentials: "omit"
    });
  } catch {
    throw new ApiRequestError(
      0,
      "NETWORK_ERROR",
      "Could not reach the CodeCraft service."
    );
  }

  if (response.status === 401 && allowRefresh) {
    const nextToken = await refreshedAccessToken();
    if (nextToken) {
      return request<T>(path, init, false);
    }
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const payload = (body ?? {}) as { code?: string; message?: string; details?: unknown };
    const isMissingApiRoute = response.status === 404;
    throw new ApiRequestError(
      response.status,
      payload.code ?? (isMissingApiRoute ? "API_NOT_FOUND" : undefined),
      payload.message ??
        (isMissingApiRoute
          ? "The CodeCraft API was not found. Check the production VITE_API_URL and make sure the backend is deployed."
          : "The request could not be completed."),
      payload.details
    );
  }

  return body as T;
}

async function publicGet<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: "GET",
      cache: "no-store",
      credentials: "omit"
    });
  } catch {
    throw new ApiRequestError(
      0,
      "NETWORK_ERROR",
      "Could not reach the CodeCraft service."
    );
  }
  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  if (!response.ok) {
    const payload = (body ?? {}) as { code?: string; message?: string; details?: unknown };
    throw new ApiRequestError(
      response.status,
      payload.code,
      payload.message ?? "The request could not be completed.",
      payload.details
    );
  }
  return body as T;
}

export const api = {
  getMe(): Promise<MeResponse> {
    return request<MeResponse>("/me");
  },

  getEntitlements(): Promise<EntitlementsResponse> {
    return request<EntitlementsResponse>("/me/entitlements");
  },

  getDetailedAnalytics(): Promise<DetailedAnalyticsResponse> {
    return request<DetailedAnalyticsResponse>("/me/analytics/detailed");
  },

  getPersonalizedRoadmap(): Promise<PersonalizedRoadmapResponse> {
    return request<PersonalizedRoadmapResponse>("/me/roadmap/personalized");
  },

  getAdvancedChallenges(): Promise<AdvancedChallengesResponse> {
    return request<AdvancedChallengesResponse>("/me/challenges/advanced");
  },

  getPremiumProjects(): Promise<PremiumProjectsResponse> {
    return request<PremiumProjectsResponse>("/me/projects");
  },

  setProjectStep(
    projectId: string,
    stepId: string,
    completed: boolean
  ): Promise<UpdateProjectStepResponse> {
    return request<UpdateProjectStepResponse>(
      `/me/projects/${encodeURIComponent(projectId)}/steps/${encodeURIComponent(stepId)}`,
      { method: "PUT", body: JSON.stringify({ completed }) }
    );
  },

  getAiStatus(): Promise<AiStatusResponse> {
    return publicGet<AiStatusResponse>("/ai/status");
  },

  aiChat(input: AiTutorRequest): Promise<AiTutorResponse> {
    return request<AiTutorResponse>("/ai/chat", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  aiReview(input: AiTutorRequest): Promise<AiTutorResponse> {
    return request<AiTutorResponse>("/ai/review", {
      method: "POST",
      body: JSON.stringify({ ...input, mode: "review" })
    });
  },

  updatePlan(plan: Plan): Promise<UpdatePlanResponse> {
    return request<UpdatePlanResponse>("/me", {
      method: "PATCH",
      body: JSON.stringify({ plan })
    });
  },

  setTimeSpent(seconds: number): Promise<SetTimeSpentResponse> {
    return request<SetTimeSpentResponse>("/me/time", {
      method: "PUT",
      body: JSON.stringify({ seconds })
    });
  },

  recordRun(input: RecordRunRequest): Promise<RecordRunResponse> {
    return request<RecordRunResponse>("/me/runs", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  saveDraft(challengeId: string, files: EditorFiles): Promise<SaveDraftResponse> {
    return request<SaveDraftResponse>(
      `/me/drafts/${encodeURIComponent(challengeId)}`,
      { method: "PUT", body: JSON.stringify({ files }) }
    );
  },

  deleteDraft(challengeId: string): Promise<void> {
    return request<void>(`/me/drafts/${encodeURIComponent(challengeId)}`, {
      method: "DELETE"
    });
  }
};

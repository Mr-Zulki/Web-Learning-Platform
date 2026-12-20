import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiError } from "../errors/index.js";

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly limit: number;
  readonly remaining: number;
  readonly resetAtMs: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiterOptions {
  readonly max: number;
  readonly windowMs: number;
  /** Cap tracked keys so spoofed clients cannot exhaust memory. */
  readonly maxKeys?: number;
  readonly now?: () => number;
}

interface Bucket {
  count: number;
  resetAtMs: number;
}

export interface RateLimiter {
  consume(key: string): RateLimitResult;
  size(): number;
  clear(): void;
}

/**
 * Bounded fixed-window in-memory rate limiter.
 *
 * Suitable for single-instance API servers, tests, and best-effort per-instance
 * throttling in serverless deployments. Multi-instance deployments that require
 * strict global enforcement should swap in a shared store (e.g., Redis/Upstash
 * or Postgres).
 */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const max = Math.max(1, Math.trunc(options.max));
  const windowMs = Math.max(1_000, Math.trunc(options.windowMs));
  const maxKeys = Math.max(100, Math.trunc(options.maxKeys ?? 10_000));
  const now = options.now ?? (() => Date.now());
  const buckets = new Map<string, Bucket>();

  const prune = (timestamp: number) => {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAtMs <= timestamp) {
        buckets.delete(key);
      }
    }
    if (buckets.size >= maxKeys) {
      const overflow = buckets.size - maxKeys + 1;
      let removed = 0;
      for (const key of buckets.keys()) {
        buckets.delete(key);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  };

  return {
    consume(key: string): RateLimitResult {
      const timestamp = now();
      const existing = buckets.get(key);

      if (!existing || existing.resetAtMs <= timestamp) {
        if (buckets.size >= maxKeys) {
          prune(timestamp);
        }
        const resetAtMs = timestamp + windowMs;
        buckets.set(key, { count: 1, resetAtMs });
        return {
          allowed: true,
          limit: max,
          remaining: Math.max(0, max - 1),
          resetAtMs,
          retryAfterSeconds: Math.ceil(windowMs / 1000)
        };
      }

      if (existing.count >= max) {
        const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAtMs - timestamp) / 1000));
        return {
          allowed: false,
          limit: max,
          remaining: 0,
          resetAtMs: existing.resetAtMs,
          retryAfterSeconds
        };
      }

      existing.count += 1;
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAtMs - timestamp) / 1000));
      return {
        allowed: true,
        limit: max,
        remaining: Math.max(0, max - existing.count),
        resetAtMs: existing.resetAtMs,
        retryAfterSeconds
      };
    },

    size(): number {
      return buckets.size;
    },

    clear(): void {
      buckets.clear();
    }
  };
}

export function applyRateLimitHeaders(reply: FastifyReply, result: RateLimitResult): void {
  reply.header("X-RateLimit-Limit", String(result.limit));
  reply.header("X-RateLimit-Remaining", String(result.remaining));
  reply.header("X-RateLimit-Reset", String(Math.ceil(result.resetAtMs / 1000)));
  if (!result.allowed) {
    reply.header("Retry-After", String(result.retryAfterSeconds));
  }
}

export function createRateLimitPreHandler(
  limiter: RateLimiter,
  keyFn: (request: FastifyRequest) => string,
  message = "Too many requests. Please slow down and try again shortly."
) {
  return async function rateLimitPreHandler(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const result = limiter.consume(keyFn(request));
    applyRateLimitHeaders(reply, result);
    if (!result.allowed) {
      throw ApiError.tooManyRequests(message);
    }
  };
}

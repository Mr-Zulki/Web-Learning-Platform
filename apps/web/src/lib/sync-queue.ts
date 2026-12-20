import type { RecordRunRequest } from "@codecraft/shared";
import type { EditorFiles, Plan } from "./types";

/**
 * Durable write-ahead retry buffer for learning-data mutations.
 *
 * This is deliberately NOT a source of truth. The API/database remain
 * authoritative; the queue only keeps idempotent operations that have not been
 * acknowledged yet, so a failed save is retried after a refresh or reconnect
 * instead of being silently dropped.
 *
 * Every operation is idempotent:
 * - runs carry a client-generated `runId` that the API deduplicates;
 * - time is an absolute total, never a delta;
 * - drafts are full replacements;
 * - plan changes are absolute.
 */

export type SyncOp =
  | { opId: string; userId: string; kind: "run"; input: RecordRunRequest; attempts?: number }
  | { opId: string; userId: string; kind: "time"; seconds: number; attempts?: number }
  | {
      opId: string;
      userId: string;
      kind: "draft";
      challengeId: string;
      files: EditorFiles;
      attempts?: number;
    }
  | { opId: string; userId: string; kind: "draft-reset"; challengeId: string; attempts?: number }
  | { opId: string; userId: string; kind: "plan"; plan: Plan; attempts?: number };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type NewSyncOp = DistributiveOmit<SyncOp, "opId" | "attempts">;

const QUEUE_KEY = "codecraft.sync-queue.v1";
/** Bounded retries for a missing API route (likely an undeployed backend). */
export const MAX_ROUTE_MISSING_ATTEMPTS = 20;

function createOpId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function isSyncOp(value: unknown): value is SyncOp {
  if (!value || typeof value !== "object") return false;
  const op = value as Partial<SyncOp>;
  return (
    typeof op.opId === "string" &&
    typeof op.userId === "string" &&
    typeof op.kind === "string" &&
    ["run", "time", "draft", "draft-reset", "plan"].includes(op.kind) &&
    (op.attempts === undefined || typeof op.attempts === "number")
  );
}

function readQueue(): SyncOp[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isSyncOp) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: SyncOp[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    if (queue.length === 0) {
      localStorage.removeItem(QUEUE_KEY);
    } else {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    }
  } catch {
    // Storage is full or unavailable. The in-memory optimistic state remains;
    // the operation will be retried while this tab stays open.
  }
}

function coalesce(queue: SyncOp[], next: SyncOp): SyncOp[] {
  if (next.kind === "run") return [...queue, next];

  return [
    ...queue.filter((op) => {
      if (op.userId !== next.userId) return true;
      if (next.kind === "time") return op.kind !== "time";
      if (next.kind === "plan") return op.kind !== "plan";
      // A draft replacement and a draft reset for the same challenge are the
      // same write stream: the newest operation wins.
      if (next.kind === "draft" || next.kind === "draft-reset") {
        return !(
          (op.kind === "draft" || op.kind === "draft-reset") &&
          op.challengeId === next.challengeId
        );
      }
      return true;
    }),
    next
  ];
}

export function enqueueSync(op: NewSyncOp): void {
  const next = { ...op, opId: createOpId() } as SyncOp;
  writeQueue(coalesce(readQueue(), next));
}

function removeOp(opId: string): void {
  writeQueue(readQueue().filter((op) => op.opId !== opId));
}

export function listSyncOps(userId: string): SyncOp[] {
  return readQueue().filter((op) => op.userId === userId);
}

export function isPermanentFailure(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: unknown }).status;
  if (typeof status !== "number") return false;
  // 401 is recoverable after a token refresh; 408, 429, and 5xx are transient.
  // 404 is handled separately with a bounded retry budget because it usually
  // means the API route is missing or not deployed yet.
  return (
    status >= 400 &&
    status < 500 &&
    status !== 401 &&
    status !== 404 &&
    status !== 408 &&
    status !== 429
  );
}

export function isRouteMissingFailure(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  return (error as { status?: unknown }).status === 404;
}

function recordFailedAttempt(opId: string): number {
  const queue = readQueue();
  const target = queue.find((op) => op.opId === opId);
  if (!target) return 1;
  const attempts = (target.attempts ?? 0) + 1;
  target.attempts = attempts;
  writeQueue(queue);
  return attempts;
}

/**
 * Send queued operations sequentially for one user.
 *
 * Successful or permanently-invalid operations are removed. A transient
 * failure stops the flush so the remaining operations survive a refresh and
 * are retried on the next reconnect/visibility change. Repeated 404 responses
 * (a missing API route) are retried up to MAX_ROUTE_MISSING_ATTEMPTS and then
 * dropped so a bad deployment cannot retry forever.
 */
export async function flushSyncQueue(
  userId: string,
  send: (op: SyncOp) => Promise<void>
): Promise<void> {
  // Tracks operations already handled in this call so a failure to persist a
  // removal cannot make the outer loop resend the same operation forever.
  const handled = new Set<string>();

  for (;;) {
    const pending = listSyncOps(userId).filter((op) => !handled.has(op.opId));
    if (pending.length === 0) return;

    let progressed = false;
    for (const op of pending) {
      handled.add(op.opId);
      try {
        await send(op);
        removeOp(op.opId);
        progressed = true;
      } catch (error) {
        if (isPermanentFailure(error)) {
          removeOp(op.opId);
          progressed = true;
          console.warn("CodeCraft dropped an invalid queued sync operation.", error);
          continue;
        }
        if (isRouteMissingFailure(error)) {
          const attempts = recordFailedAttempt(op.opId);
          if (attempts >= MAX_ROUTE_MISSING_ATTEMPTS) {
            removeOp(op.opId);
            progressed = true;
            console.warn(
              "CodeCraft dropped a queued sync operation after repeated 404 responses.",
              error
            );
            continue;
          }
        }
        return;
      }
    }

    if (!progressed) return;
  }
}

import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  enqueueSync,
  flushSyncQueue,
  isPermanentFailure,
  isRouteMissingFailure,
  listSyncOps,
  MAX_ROUTE_MISSING_ATTEMPTS,
  type SyncOp
} from "../src/lib/sync-queue";

const USER_ID = "user-a";

class MemoryStorage {
  private map = new Map<string, string>();
  failWrites = false;

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    if (this.failWrites) throw new Error("Storage write failed.");
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error("Storage write failed.");
    this.map.set(key, value);
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  Object.defineProperty(globalThis, "localStorage", {
    value: storage,
    configurable: true
  });
});

afterEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    value: undefined,
    configurable: true
  });
});

function statusError(status: number): Error & { status: number } {
  const error = new Error(`HTTP ${status}`) as Error & { status: number };
  error.status = status;
  return error;
}

function networkError(): Error {
  return new Error("Failed to fetch");
}

function queueDraft(): void {
  enqueueSync({
    userId: USER_ID,
    kind: "draft",
    challengeId: "m1c1",
    files: { html: "<p>queued</p>", css: "" }
  });
}

describe("Sync queue retry classification", () => {
  it("treats only non-auth, non-route, non-rate-limit 4xx failures as permanent", () => {
    for (const status of [400, 403, 405, 409, 410, 422]) {
      assert.equal(isPermanentFailure(statusError(status)), true, `expected ${status} permanent`);
    }
    for (const status of [401, 404, 408, 429, 500, 502, 503]) {
      assert.equal(isPermanentFailure(statusError(status)), false, `expected ${status} retryable`);
    }
    assert.equal(isPermanentFailure(networkError()), false);
    assert.equal(isPermanentFailure(statusError(0)), false);
    assert.equal(isRouteMissingFailure(statusError(404)), true);
    assert.equal(isRouteMissingFailure(statusError(500)), false);
  });

  it("drops permanently invalid operations immediately instead of retrying", async () => {
    queueDraft();
    let calls = 0;

    await flushSyncQueue(USER_ID, async () => {
      calls += 1;
      throw statusError(422);
    });

    assert.equal(calls, 1);
    assert.equal(listSyncOps(USER_ID).length, 0);
  });

  it("keeps 401, 408, 429, 500, and network failures queued for retry", async () => {
    queueDraft();
    let calls = 0;

    for (const error of [
      statusError(401),
      statusError(408),
      statusError(429),
      statusError(500),
      networkError()
    ]) {
      await flushSyncQueue(USER_ID, async () => {
        calls += 1;
        throw error;
      });
      assert.equal(listSyncOps(USER_ID).length, 1);
    }

    assert.equal(calls, 5);

    await flushSyncQueue(USER_ID, async () => undefined);
    assert.equal(listSyncOps(USER_ID).length, 0);
  });

  it("retries a 404 route-missing failure and removes the op after the bound", async () => {
    queueDraft();
    let calls = 0;
    const fail = async (_op: SyncOp) => {
      calls += 1;
      throw statusError(404);
    };

    await flushSyncQueue(USER_ID, fail);
    assert.equal(listSyncOps(USER_ID).length, 1);
    assert.equal(listSyncOps(USER_ID)[0].attempts, 1);

    for (let attempt = 2; attempt < MAX_ROUTE_MISSING_ATTEMPTS; attempt += 1) {
      await flushSyncQueue(USER_ID, fail);
      assert.equal(listSyncOps(USER_ID).length, 1);
    }

    await flushSyncQueue(USER_ID, fail);
    assert.equal(calls, MAX_ROUTE_MISSING_ATTEMPTS);
    assert.equal(listSyncOps(USER_ID).length, 0);
  });

  it("retries a 404 route-missing failure successfully after refresh", async () => {
    queueDraft();
    let calls = 0;

    await flushSyncQueue(USER_ID, async () => {
      calls += 1;
      throw statusError(404);
    });
    assert.equal(listSyncOps(USER_ID).length, 1);

    await flushSyncQueue(USER_ID, async () => {
      calls += 1;
    });
    assert.equal(calls, 2);
    assert.equal(listSyncOps(USER_ID).length, 0);
  });

  it("does not loop forever if a successful op cannot be removed from storage", async () => {
    queueDraft();
    storage.failWrites = true;
    let calls = 0;

    await flushSyncQueue(USER_ID, async () => {
      calls += 1;
    });

    assert.equal(calls, 1);
  });
});

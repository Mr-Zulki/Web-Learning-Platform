/**
 * CodeCraft authenticated load test.
 *
 * Simulates 100 concurrent virtual users: 80 reading GET /me (plus periodic
 * /health probes) and 20 performing authenticated writes (draft save + run
 * recording). Every request carries a real RS256 bearer token signed by the
 * local JWKS issuer; auth is never bypassed.
 *
 * Usage (from the repository root):
 *   k6 run -e BASE_URL=http://127.0.0.1:4101 \
 *          -e TOKENS_FILE=load-tests/.perf/tokens.json \
 *          load-tests/k6-authenticated.js
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:4101";
const TOKENS_FILE = __ENV.TOKENS_FILE || "load-tests/.perf/tokens.json";
const READ_VUS = Number(__ENV.READ_VUS || 80);
const WRITE_VUS = Number(__ENV.WRITE_VUS || 20);
const DURATION = __ENV.DURATION || "60s";
const CHALLENGE_ID = __ENV.CHALLENGE_ID || "m1c1";

const users = JSON.parse(open(TOKENS_FILE));

const readLatency = new Trend("read_latency", true);
const writeLatency = new Trend("write_latency", true);
const serverErrors = new Counter("server_errors");
const isolationFailures = new Counter("isolation_failures");

export const options = {
  scenarios: {
    reads: {
      executor: "constant-vus",
      vus: READ_VUS,
      duration: DURATION,
      exec: "readFlow",
      gracefulStop: "5s",
    },
    writes: {
      executor: "constant-vus",
      vus: WRITE_VUS,
      duration: DURATION,
      exec: "writeFlow",
      gracefulStop: "10s",
    },
  },
  thresholds: {
    read_latency: ["p(95)<300"],
    "http_req_duration{name:GET /me}": ["p(95)<300"],
    http_req_failed: ["rate<0.01"],
    server_errors: ["count==0"],
    isolation_failures: ["count==0"],
  },
};

function userForVu() {
  return users[(__VU - 1) % users.length];
}

function authHeaders(user) {
  return {
    Authorization: `Bearer ${user.token}`,
    "Content-Type": "application/json",
  };
}

function noteError(response) {
  if (response.status >= 500) serverErrors.add(1);
}

/** RFC 4122 v4 id; run ids must be unique UUIDs. */
function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16);
    const digit = char === "x" ? value : (value & 0x3) | 0x8;
    return digit.toString(16);
  });
}

export function setup() {
  const health = http.get(`${BASE_URL}/health`, { tags: { name: "GET /health" } });
  if (health.status !== 200) {
    throw new Error(`API is not healthy: ${health.status} ${health.body}`);
  }
  const first = users[0];
  const me = http.get(`${BASE_URL}/me`, {
    headers: authHeaders(first),
    tags: { name: "GET /me" },
  });
  if (me.status !== 200) {
    throw new Error(`Authenticated GET /me failed: ${me.status} ${me.body}`);
  }
  return { users: users.length };
}

export function readFlow() {
  const user = userForVu();

  const response = http.get(`${BASE_URL}/me`, {
    headers: authHeaders(user),
    tags: { name: "GET /me" },
  });
  readLatency.add(response.timings.duration);
  noteError(response);

  let body = null;
  try {
    body = response.json();
  } catch {
    body = null;
  }

  const ownData = Boolean(body && body.user && body.user.id === user.id);
  if (body && body.user && body.user.id !== user.id) isolationFailures.add(1);

  check(response, {
    "GET /me returns 200": (result) => result.status === 200,
    "GET /me returns only the caller's data": () => ownData,
  });

  if (__ITER % 5 === 0) {
    const health = http.get(`${BASE_URL}/health`, { tags: { name: "GET /health" } });
    readLatency.add(health.timings.duration);
    noteError(health);
    check(health, { "GET /health returns 200": (result) => result.status === 200 });
  }

  sleep(0.2 + Math.random() * 0.4);
}

export function writeFlow() {
  const user = userForVu();

  const draft = http.put(
    `${BASE_URL}/me/drafts/${CHALLENGE_ID}`,
    JSON.stringify({
      files: {
        html: "<main><h1>Load test</h1></main>",
        css: "main { color: #233A87; }",
      },
    }),
    { headers: authHeaders(user), tags: { name: "PUT /me/drafts/:id" } },
  );
  writeLatency.add(draft.timings.duration);
  noteError(draft);
  check(draft, { "draft save returns 200": (result) => result.status === 200 });

  const total = 4;
  const run = http.post(
    `${BASE_URL}/me/runs`,
    JSON.stringify({
      runId: uuid(),
      challengeId: CHALLENGE_ID,
      passed: total,
      total,
      durationMs: 120,
    }),
    { headers: authHeaders(user), tags: { name: "POST /me/runs" } },
  );
  writeLatency.add(run.timings.duration);
  noteError(run);
  check(run, { "run record returns 200": (result) => result.status === 200 });

  sleep(0.3 + Math.random() * 0.5);
}

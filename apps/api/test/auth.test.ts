import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { randomUUID } from "node:crypto";
import {
  SignJWT,
  exportJWK,
  generateKeyPair,
  type JWK,
  type KeyObject
} from "jose";
import { buildApp, createAuthServiceFromConfig } from "../src/app.js";
import { createAuthService, type AuthConfig } from "../src/auth/index.js";
import { loadEnv } from "../src/config/env.js";

const ISSUER = "https://test-project.supabase.co/auth/v1";
const AUDIENCE = "authenticated";
const JWKS_PATH = "/auth/v1/.well-known/jwks.json";

/** Health probes are stubbed so the auth suite never touches PostgreSQL. */
const healthyDatabase = { check: async () => ({ ok: true, durationMs: 1 }) } as const;

interface JwksServer {
  readonly url: string;
  setKeys(next: JWK[]): void;
  hits(): number;
  resetHits(): void;
  close(): Promise<void>;
}

async function startJwksServer(initialKeys: JWK[]): Promise<JwksServer> {
  let keys = initialKeys;
  let hits = 0;

  const server: Server = createServer((request, response) => {
    if (request.url === JWKS_PATH) {
      hits += 1;
      response.writeHead(200, {
        "content-type": "application/json",
        "cache-control": "public, max-age=0"
      });
      response.end(JSON.stringify({ keys }));
      return;
    }

    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "not found" }));
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const port = typeof address === "object" && address !== null ? address.port : 0;

  return {
    url: `http://127.0.0.1:${port}${JWKS_PATH}`,
    setKeys(next: JWK[]) {
      keys = next;
    },
    hits() {
      return hits;
    },
    resetHits() {
      hits = 0;
    },
    async close() {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  };
}

interface SignOptions {
  sub?: string;
  kid?: string;
  issuer?: string;
  audience?: string;
  claims?: Record<string, unknown>;
  issuedAt?: number;
  expiresAt?: number | string;
}

function signToken(privateKey: KeyObject, options: SignOptions = {}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ role: "authenticated", ...options.claims })
    .setProtectedHeader({ alg: "ES256", kid: options.kid ?? "test-key-1" })
    .setSubject(options.sub ?? randomUUID())
    .setIssuer(options.issuer ?? ISSUER)
    .setAudience(options.audience ?? AUDIENCE)
    .setIssuedAt(options.issuedAt ?? now)
    .setExpirationTime(options.expiresAt ?? now + 3600)
    .sign(privateKey);
}

function base64Url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

describe("Supabase JWT authentication middleware", () => {
  let jwks: JwksServer;
  let signingKey: KeyObject;
  let secondSigningKey: KeyObject;
  let attackerKey: KeyObject;
  let jwkA: JWK;
  let jwkB: JWK;

  before(async () => {
    const first = await generateKeyPair("ES256", { extractable: true });
    const second = await generateKeyPair("ES256", { extractable: true });
    const attacker = await generateKeyPair("ES256", { extractable: true });

    signingKey = first.privateKey;
    secondSigningKey = second.privateKey;
    attackerKey = attacker.privateKey;

    jwkA = { ...(await exportJWK(first.publicKey)), kid: "test-key-1", alg: "ES256", use: "sig" };
    jwkB = { ...(await exportJWK(second.publicKey)), kid: "test-key-2", alg: "ES256", use: "sig" };

    jwks = await startJwksServer([jwkA]);
  });

  after(async () => {
    await jwks.close();
  });

  async function makeApp(authOptions: Partial<AuthConfig> = {}) {
    const auth = createAuthService({
      jwksUrl: jwks.url,
      issuer: ISSUER,
      audience: AUDIENCE,
      jwksCooldownMs: 0,
      jwksCacheMaxAgeMs: 0,
      ...authOptions
    });

    const app = buildApp({ logger: false, config: loadEnv({}), auth, health: { database: healthyDatabase } });
    app.get("/protected/whoami", { preHandler: app.authenticate }, async (request) => ({
      id: request.auth?.id ?? null,
      role: request.auth?.role ?? null,
      isAnonymous: request.auth?.isAnonymous ?? null,
      email: request.auth?.email ?? null,
      sessionId: request.auth?.sessionId ?? null
    }));
    await app.ready();
    return app;
  }

  // Keep the published key set at the pre-rotation state before every test.
  beforeEach(() => {
    jwks.setKeys([jwkA]);
  });

  it("keeps the health endpoint public", async () => {
    const app = await makeApp();
    try {
      const response = await app.inject({ method: "GET", url: "/health" });
      assert.equal(response.statusCode, 200);
      const body = response.json();
      assert.equal(body.status, "ok");
      assert.equal(body.database, "up");
      assert.ok(!Number.isNaN(Date.parse(body.timestamp)), "expected an ISO timestamp");
    } finally {
      await app.close();
    }
  });

  it("accepts a valid token and attaches the verified identity", async () => {
    const app = await makeApp();
    const sub = randomUUID();
    try {
      const token = await signToken(signingKey, {
        sub,
        claims: { email: "learner@example.com", session_id: "session-1" }
      });
      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${token}` }
      });

      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), {
        id: sub,
        role: "authenticated",
        isAnonymous: false,
        email: "learner@example.com",
        sessionId: "session-1"
      });
    } finally {
      await app.close();
    }
  });

  it("accepts a valid anonymous user token instead of rejecting the anonymous claim", async () => {
    const app = await makeApp();
    const sub = randomUUID();
    try {
      const token = await signToken(signingKey, {
        sub,
        claims: { is_anonymous: true, session_id: "anon-session" }
      });
      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${token}` }
      });

      assert.equal(response.statusCode, 200);
      const body = response.json();
      assert.equal(body.id, sub);
      assert.equal(body.isAnonymous, true);
      assert.equal(body.email, null);
    } finally {
      await app.close();
    }
  });

  it("rejects a missing token with 401", async () => {
    const app = await makeApp();
    try {
      const response = await app.inject({ method: "GET", url: "/protected/whoami" });
      assert.equal(response.statusCode, 401);
      assert.equal(response.json().code, "missing_token");
      assert.match(String(response.headers["www-authenticate"]), /^Bearer/);
    } finally {
      await app.close();
    }
  });

  it("rejects malformed tokens and non-Bearer schemes with 401", async () => {
    const app = await makeApp();
    const validToken = await signToken(signingKey);
    const cases = [
      "not-a-jwt",
      "Bearer",
      "Bearer abc.def",
      "Bearer abc.def.ghi.jkl",
      `Basic ${Buffer.from("user:pass").toString("base64")}`,
      `${validToken}`
    ];
    try {
      for (const authorization of cases) {
        const response = await app.inject({
          method: "GET",
          url: "/protected/whoami",
          headers: { authorization }
        });
        assert.equal(response.statusCode, 401, `expected 401 for header: ${authorization}`);
        assert.equal(response.json().statusCode, 401);
      }
    } finally {
      await app.close();
    }
  });

  it("rejects a token with an invalid signature", async () => {
    const app = await makeApp();
    const validToken = await signToken(signingKey);
    try {
      // Same kid as the published key, but signed by a key the project never published.
      const forgedToken = await signToken(attackerKey, { kid: "test-key-1" });

      for (const token of [forgedToken, tamperPayload(validToken)]) {
        const response = await app.inject({
          method: "GET",
          url: "/protected/whoami",
          headers: { authorization: `Bearer ${token}` }
        });
        assert.equal(response.statusCode, 401);
        assert.equal(response.json().code, "invalid_token");
      }
    } finally {
      await app.close();
    }
  });

  it("rejects an expired token with 401", async () => {
    const app = await makeApp();
    const now = Math.floor(Date.now() / 1000);
    try {
      const token = await signToken(signingKey, {
        issuedAt: now - 7200,
        expiresAt: now - 3600
      });
      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${token}` }
      });

      assert.equal(response.statusCode, 401);
      assert.equal(response.json().code, "expired_token");
    } finally {
      await app.close();
    }
  });

  it("rejects tokens with the wrong issuer or audience", async () => {
    const app = await makeApp();
    try {
      const wrongIssuer = await signToken(signingKey, { issuer: "https://evil.example.com/auth/v1" });
      const wrongAudience = await signToken(signingKey, { audience: "another-project" });

      for (const [token, code] of [
        [wrongIssuer, "invalid_issuer"],
        [wrongAudience, "invalid_audience"]
      ] as const) {
        const response = await app.inject({
          method: "GET",
          url: "/protected/whoami",
          headers: { authorization: `Bearer ${token}` }
        });
        assert.equal(response.statusCode, 401);
        assert.equal(response.json().code, code);
      }
    } finally {
      await app.close();
    }
  });

  it("rejects symmetric HS256 tokens and unsigned tokens", async () => {
    const app = await makeApp();
    const now = Math.floor(Date.now() / 1000);
    try {
      const hs256 = await new SignJWT({ role: "authenticated" })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(randomUUID())
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setIssuedAt(now)
        .setExpirationTime(now + 3600)
        .sign(new TextEncoder().encode("shared-jwt-secret"));

      const payload = base64Url({
        sub: randomUUID(),
        role: "authenticated",
        iss: ISSUER,
        aud: AUDIENCE,
        iat: now,
        exp: now + 3600
      });
      const unsigned = `${base64Url({ alg: "none", typ: "JWT" })}.${payload}.`;

      for (const token of [hs256, unsigned]) {
        const response = await app.inject({
          method: "GET",
          url: "/protected/whoami",
          headers: { authorization: `Bearer ${token}` }
        });
        assert.equal(response.statusCode, 401);
        assert.equal(response.json().code, "invalid_token");
      }
    } finally {
      await app.close();
    }
  });

  it("rejects tokens whose role is not an authenticated user role", async () => {
    const app = await makeApp();
    try {
      const token = await signToken(signingKey, { claims: { role: "service_role" } });
      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${token}` }
      });
      assert.equal(response.statusCode, 401);
      assert.equal(response.json().code, "invalid_role");
    } finally {
      await app.close();
    }
  });

  it("rejects a token with no subject or no expiry", async () => {
    const app = await makeApp();
    const now = Math.floor(Date.now() / 1000);
    try {
      const noExpiry = await new SignJWT({ role: "authenticated" })
        .setProtectedHeader({ alg: "ES256", kid: "test-key-1" })
        .setSubject(randomUUID())
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setIssuedAt(now)
        .sign(signingKey);

      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${noExpiry}` }
      });
      assert.equal(response.statusCode, 401);
      assert.ok(["invalid_claims", "expired_token"].includes(response.json().code));
    } finally {
      await app.close();
    }
  });

  it("never leaks the token or verifier internals in the error response", async () => {
    const app = await makeApp();
    try {
      const token = await signToken(attackerKey, { kid: "test-key-1" });
      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${token}` }
      });

      assert.equal(response.statusCode, 401);
      assert.ok(!response.payload.includes(token));
      assert.ok(!response.payload.includes("at jwtVerify"));
      const body = response.json();
      assert.deepEqual(Object.keys(body).sort(), ["code", "error", "message", "statusCode"]);
    } finally {
      await app.close();
    }
  });

  it("caches the JWKS document across requests", async () => {
    const app = await makeApp({ jwksCacheMaxAgeMs: 60_000 });
    jwks.resetHits();
    try {
      const first = await signToken(signingKey);
      const second = await signToken(signingKey);
      for (const token of [first, second]) {
        const response = await app.inject({
          method: "GET",
          url: "/protected/whoami",
          headers: { authorization: `Bearer ${token}` }
        });
        assert.equal(response.statusCode, 200);
      }
      assert.equal(jwks.hits(), 1);
    } finally {
      await app.close();
    }
  });

  it("handles signing-key rotation", async () => {
    const app = await makeApp();
    jwks.setKeys([jwkA]);
    try {
      const oldToken = await signToken(signingKey, { kid: "test-key-1" });
      const oldResponse = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${oldToken}` }
      });
      assert.equal(oldResponse.statusCode, 200);

      // Rotate: publish the new key alongside the old one.
      jwks.setKeys([jwkA, jwkB]);
      const rotatedToken = await signToken(secondSigningKey, { kid: "test-key-2" });
      const rotatedResponse = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${rotatedToken}` }
      });
      assert.equal(rotatedResponse.statusCode, 200);

      // Retire the old key: tokens signed with it must stop verifying.
      jwks.setKeys([jwkB]);
      const retiredResponse = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${oldToken}` }
      });
      assert.equal(retiredResponse.statusCode, 401);
      assert.equal(retiredResponse.json().code, "invalid_token");
    } finally {
      await app.close();
    }
  });

  it("rejects a token whose signing key is not published in the JWKS", async () => {
    const app = await makeApp();
    try {
      const token = await signToken(secondSigningKey, { kid: "unknown-key" });
      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: `Bearer ${token}` }
      });
      assert.equal(response.statusCode, 401);
      assert.equal(response.json().code, "invalid_token");
    } finally {
      await app.close();
    }
  });

  it("fails closed with 503 when Supabase auth is not configured", async () => {
    const app = buildApp({ logger: false, config: loadEnv({}) });
    app.get("/protected/whoami", { preHandler: app.authenticate }, async () => ({ ok: true }));
    await app.ready();
    try {
      const response = await app.inject({
        method: "GET",
        url: "/protected/whoami",
        headers: { authorization: "Bearer whatever" }
      });
      assert.equal(response.statusCode, 503);
      assert.equal(response.json().code, "auth_not_configured");
    } finally {
      await app.close();
    }
  });
});

function tamperPayload(token: string): string {
  const [header, payload, signature] = token.split(".");
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<
    string,
    unknown
  >;
  decoded.sub = randomUUID();
  return `${header}.${Buffer.from(JSON.stringify(decoded)).toString("base64url")}.${signature}`;
}

describe("Supabase auth configuration", () => {
  it("derives the JWKS URL and issuer from the project URL", () => {
    const config = loadEnv({ SUPABASE_URL: "https://demo.supabase.co" });
    assert.equal(config.SUPABASE_URL, "https://demo.supabase.co");

    const service = createAuthServiceFromConfig(config);
    assert.equal(service.isConfigured, true);
    assert.equal(service.jwksUrl, "https://demo.supabase.co/auth/v1/.well-known/jwks.json");
    assert.equal(service.issuer, "https://demo.supabase.co/auth/v1");
    assert.equal(service.audience, "authenticated");
  });

  it("accepts NEXT_PUBLIC_SUPABASE_URL as the project URL fallback", () => {
    const config = loadEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://fallback.supabase.co" });
    const service = createAuthServiceFromConfig(config);
    assert.equal(service.issuer, "https://fallback.supabase.co/auth/v1");
  });

  it("honors explicit JWKS URL, issuer, and audience overrides", () => {
    const config = loadEnv({
      SUPABASE_URL: "https://demo.supabase.co",
      SUPABASE_JWKS_URL: "https://cdn.example.com/keys.json",
      SUPABASE_JWT_ISSUER: "https://demo.supabase.co/auth/v1",
      SUPABASE_JWT_AUDIENCE: "authenticated"
    });
    const service = createAuthServiceFromConfig(config);
    assert.equal(service.jwksUrl, "https://cdn.example.com/keys.json");
    assert.equal(service.issuer, "https://demo.supabase.co/auth/v1");
  });

  it("rejects an invalid project URL configuration", () => {
    assert.throws(() => loadEnv({ SUPABASE_URL: "not-a-url" }), /Invalid SUPABASE_URL/);
    assert.throws(
      () => loadEnv({ SUPABASE_URL: "ftp://demo.supabase.co" }),
      /Invalid SUPABASE_URL/
    );
  });

  it("is not configured when no Supabase URL is present", () => {
    const service = createAuthServiceFromConfig(loadEnv({}));
    assert.equal(service.isConfigured, false);
    assert.equal(service.jwksUrl, null);
  });

  it("rejects a JWKS URL supplied without an issuer", () => {
    assert.throws(
      () => createAuthService({ jwksUrl: "https://demo.supabase.co/jwks.json" }),
      /both a JWKS URL and an issuer/
    );
  });
});

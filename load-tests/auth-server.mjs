/**
 * Local JWKS + token issuer for load tests.
 *
 * The production API only accepts RS256/ES256 tokens verified against a JWKS
 * endpoint. This script generates a disposable RSA keypair, serves its public
 * JWKS, and writes a token per simulated user so k6 can exercise the real
 * authentication path without weakening or bypassing it.
 *
 * It never touches Supabase or production data.
 */
import http from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { SignJWT, exportJWK, generateKeyPair } from "jose";

const PORT = Number(process.env.PERF_AUTH_PORT ?? 4100);
const USER_COUNT = Number(process.env.PERF_USER_COUNT ?? 100);
const OUT_DIR = path.resolve(process.env.PERF_OUT_DIR ?? "load-tests/.perf");
const ISSUER = `http://127.0.0.1:${PORT}`;

const { publicKey, privateKey } = await generateKeyPair("RS256");
const publicJwk = await exportJWK(publicKey);
publicJwk.kid = "perf-key";
publicJwk.alg = "RS256";
publicJwk.use = "sig";

const users = Array.from({ length: USER_COUNT }, (_, index) => ({
  id: randomUUID(),
  email: `perf-${index + 1}@codecraft.test`,
}));

const tokens = [];
for (const user of users) {
  const token = await new SignJWT({
    role: "authenticated",
    email: user.email,
    is_anonymous: false,
    session_id: `perf-session-${user.id}`,
    user_metadata: { name: `Perf User ${user.email}` },
  })
    .setProtectedHeader({ alg: "RS256", kid: "perf-key" })
    .setSubject(user.id)
    .setIssuer(ISSUER)
    .setAudience("authenticated")
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(privateKey);

  tokens.push({ id: user.id, email: user.email, token });
}

await mkdir(OUT_DIR, { recursive: true });
await writeFile(path.join(OUT_DIR, "users.json"), JSON.stringify(users, null, 2));
await writeFile(path.join(OUT_DIR, "tokens.json"), JSON.stringify(tokens));

const server = http.createServer((request, response) => {
  if (request.method === "GET" && request.url === "/.well-known/jwks.json") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ keys: [publicJwk] }));
    return;
  }
  if (request.method === "GET" && request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }
  response.writeHead(404).end();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[perf-auth] JWKS on ${ISSUER}/.well-known/jwks.json`);
  console.log(`[perf-auth] wrote ${tokens.length} tokens to ${OUT_DIR}`);
});

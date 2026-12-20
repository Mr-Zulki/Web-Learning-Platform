import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateFrontendConfig } from "../src/lib/config";

const VALID_URL = "https://demo.supabase.co";
const VALID_KEY = "sb_publishable_demo_key";

function jwtWithRole(role: string): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ role })}.signature`;
}

describe("Frontend configuration validation", () => {
  it("accepts a complete VITE configuration in production", () => {
    const result = validateFrontendConfig(
      { VITE_SUPABASE_URL: VALID_URL, VITE_SUPABASE_PUBLISHABLE_KEY: VALID_KEY },
      { production: true }
    );
    assert.equal(result.ok, true);
    assert.equal(result.issues.length, 0);
    assert.equal(result.supabaseUrl, VALID_URL);
    assert.equal(result.publishableKey, VALID_KEY);
  });

  it("accepts the NEXT_PUBLIC fallback names", () => {
    const result = validateFrontendConfig(
      {
        NEXT_PUBLIC_SUPABASE_URL: VALID_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: VALID_KEY
      },
      { production: true }
    );
    assert.equal(result.ok, true);
  });

  it("allows missing variables only outside production", () => {
    const development = validateFrontendConfig({}, { production: false });
    assert.equal(development.ok, false);
    assert.match(development.issues.join(" "), /VITE_SUPABASE_URL/);
    assert.match(development.issues.join(" "), /VITE_SUPABASE_PUBLISHABLE_KEY/);

    const production = validateFrontendConfig({}, { production: true });
    assert.equal(production.ok, false);
    assert.equal(production.supabaseUrl, "");
    assert.equal(production.publishableKey, "");
  });

  it("rejects malformed, insecure, and secret configurations without echoing values", () => {
    const notAUrl = validateFrontendConfig(
      { VITE_SUPABASE_URL: "not-a-url", VITE_SUPABASE_PUBLISHABLE_KEY: VALID_KEY },
      { production: true }
    );
    assert.equal(notAUrl.ok, false);
    assert.match(notAUrl.issues.join(" "), /absolute http\(s\) URL/);
    assert.ok(!notAUrl.issues.join(" ").includes("not-a-url"));

    const httpUrl = validateFrontendConfig(
      { VITE_SUPABASE_URL: "http://demo.supabase.co", VITE_SUPABASE_PUBLISHABLE_KEY: VALID_KEY },
      { production: true }
    );
    assert.equal(httpUrl.ok, false);
    assert.match(httpUrl.issues.join(" "), /https in production/);

    const secretKey = "sb_secret_do_not_leak";
    const secret = validateFrontendConfig(
      { VITE_SUPABASE_URL: VALID_URL, VITE_SUPABASE_PUBLISHABLE_KEY: secretKey },
      { production: true }
    );
    assert.equal(secret.ok, false);
    assert.match(secret.issues.join(" "), /publishable \(anon\) key/);
    assert.ok(!secret.issues.join(" ").includes(secretKey));

    const serviceRole = jwtWithRole("service_role");
    const service = validateFrontendConfig(
      { VITE_SUPABASE_URL: VALID_URL, VITE_SUPABASE_PUBLISHABLE_KEY: serviceRole },
      { production: true }
    );
    assert.equal(service.ok, false);
    assert.match(service.issues.join(" "), /publishable \(anon\) key/);
    assert.ok(!service.issues.join(" ").includes(serviceRole));
  });

  it("accepts a legacy anon JWT as the publishable key", () => {
    const result = validateFrontendConfig(
      { VITE_SUPABASE_URL: VALID_URL, VITE_SUPABASE_PUBLISHABLE_KEY: jwtWithRole("anon") },
      { production: true }
    );
    assert.equal(result.ok, true);
  });
});

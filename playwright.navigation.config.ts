import { defineConfig } from "@playwright/test";

/**
 * Link and navigation audit suite.
 *
 * Runs against the development server. Unauthenticated pages are checked as a
 * visitor; protected pages are checked for the redirect to /auth and the login
 * form itself, because this suite must not depend on credentials or a preview
 * deployment.
 */
export default defineConfig({
  testDir: "./tests/navigation",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.NAV_BASE_URL ?? "http://127.0.0.1:5173",
    browserName: "chromium",
    headless: true,
    locale: "en-US",
    timezoneId: "UTC",
    trace: "off",
    video: "off",
    screenshot: "off",
  },
  webServer: {
    command: "npm run dev -w @codecraft/web",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
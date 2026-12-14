import { defineConfig, devices } from "@playwright/test";

/**
 * Curriculum integrity suite: static curriculum invariants plus
 * running every reference solution and starter in the sandbox runner.
 */
export default defineConfig({
  testDir: "./tests/curriculum",
  timeout: 300000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5173",
    browserName: "chromium",
    headless: true,
    locale: "en-US",
    timezoneId: "UTC",
    deviceScaleFactor: 1,
    trace: "off",
    video: "off",
    screenshot: "off",
  },
  webServer: {
    command: "npm run dev -w @codecraft/web",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: true,
    timeout: 30000,
  },
});

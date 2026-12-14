import { defineConfig } from "@playwright/test";
import base from "./playwright.curriculum.config";

/**
 * Production curriculum suite: runs the same spec against the built app served
 * by `vite preview`. The webServer command is cross-platform, unlike a shell
 * background job, so `npm run test:curriculum:prod` works on Windows too.
 */
export default defineConfig({
  ...base,
  use: {
    ...base.use,
    baseURL: "http://127.0.0.1:4173",
  },
  webServer: {
    command: "npm run preview -w @codecraft/web -- --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
    timeout: 60000,
  },
});

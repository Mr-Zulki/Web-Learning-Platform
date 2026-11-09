import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";
import { setupPageEnvironment, waitForFontsAndRendering } from "../fixtures/browser-setup";

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
] as const;

const ROUTES = [
  // Public routes
  { name: "landing", path: "/", authenticated: false },
  { name: "auth", path: "/auth", authenticated: false },
  { name: "pricing", path: "/pricing", authenticated: false },
  // Protected routes
  { name: "dashboard", path: "/dashboard", authenticated: true },
  { name: "roadmap", path: "/roadmap", authenticated: true },
  { name: "workspace", path: "/workspace", authenticated: true },
  { name: "workspace-challenge", path: "/workspace/m1c1", authenticated: true },
] as const;

const BASELINE_DIR = path.resolve(process.cwd(), "tests", "visual-baseline");

test.beforeAll(async () => {
  if (!fs.existsSync(BASELINE_DIR)) {
    fs.mkdirSync(BASELINE_DIR, { recursive: true });
  }
});

for (const vp of VIEWPORTS) {
  test.describe(`Viewport: ${vp.name} (${vp.width}x${vp.height})`, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
    });

    for (const route of ROUTES) {
      test(`capture ${route.name} (${route.path})`, async ({ page }) => {
        // Setup clock, auth fixtures and animation override
        await setupPageEnvironment(page, route.authenticated);

        // Navigate to the target route
        await page.goto(route.path);

        // Ensure fonts, styles, images and layout are completely stable
        await waitForFontsAndRendering(page);

        // Write screenshot to baseline directory
        const screenshotName = `${route.name}-${vp.name}.png`;
        const outputPath = path.join(BASELINE_DIR, screenshotName);

        await page.screenshot({
          path: outputPath,
          fullPage: true,
          animations: "disabled",
        });

        // Verify the file was created and is non-empty
        expect(fs.existsSync(outputPath)).toBeTruthy();
        const stat = fs.statSync(outputPath);
        expect(stat.size).toBeGreaterThan(1000);
      });
    }
  });
}

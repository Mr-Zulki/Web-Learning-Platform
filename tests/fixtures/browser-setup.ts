import type { Page } from "@playwright/test";
import { DB_KEY, FIXED_DATE, FIXED_TIMESTAMP, SARAH_DEMO_DATABASE, UNAUTHENTICATED_DATABASE } from "./sarah-demo";

export const DISABLE_ANIMATIONS_CSS = `
  *, *::before, *::after {
    -webkit-transition: none !important;
    -moz-transition: none !important;
    -o-transition: none !important;
    -ms-transition: none !important;
    transition: none !important;
    -webkit-animation: none !important;
    -moz-animation: none !important;
    -o-animation: none !important;
    -ms-animation: none !important;
    animation: none !important;
    animation-duration: 0s !important;
    animation-delay: 0s !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
  }
`;

const fontCache = new Map<string, { body: Buffer; headers: Record<string, string>; status: number }>();

export async function setupPageEnvironment(page: Page, authenticated = false) {
  // 1. Freeze browser clock to deterministic timestamp
  await page.clock.setFixedTime(FIXED_DATE);

  // 2. Intercept and cache external fonts for deterministic, zero-latency rendering
  await page.route(/fonts\.(googleapis|gstatic)\.com/, async (route) => {
    const url = route.request().url();
    const cached = fontCache.get(url);
    if (cached) {
      return route.fulfill({
        status: cached.status,
        headers: cached.headers,
        body: cached.body,
      });
    }
    const response = await route.fetch();
    const body = await response.body();
    const headers = response.headers();
    const status = response.status();
    fontCache.set(url, { body, headers, status });
    return route.fulfill({ status, headers, body });
  });

  // 3. Set localStorage fixture before any application scripts evaluate
  const dbData = authenticated ? SARAH_DEMO_DATABASE : UNAUTHENTICATED_DATABASE;
  await page.addInitScript(
    ({ key, data, css }) => {
      try {
        window.localStorage.clear();
        window.localStorage.setItem(key, JSON.stringify(data));
      } catch (err) {
        console.error("Failed to seed localStorage fixture:", err);
      }

      // Pre-inject animation disabling styles as early as possible
      const style = document.createElement("style");
      style.id = "__playwright_disable_animations__";
      style.textContent = css;
      const attach = () => {
        if (document.head) {
          document.head.appendChild(style);
        } else {
          document.addEventListener("DOMContentLoaded", () => {
            if (document.head && !document.getElementById("__playwright_disable_animations__")) {
              document.head.appendChild(style);
            }
          });
        }
      };
      attach();
    },
    { key: DB_KEY, data: dbData, css: DISABLE_ANIMATIONS_CSS }
  );
}

export async function waitForFontsAndRendering(page: Page) {
  // 1. Wait for network to be idle
  await page.waitForLoadState("networkidle");

  // 2. Wait for document.fonts.ready and explicitly load all core fonts
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Explicitly request required font faces
    await Promise.all([
      document.fonts.load('600 16px "Plus Jakarta Sans"'),
      document.fonts.load('700 16px "Plus Jakarta Sans"'),
      document.fonts.load('800 16px "Plus Jakarta Sans"'),
      document.fonts.load('400 16px "Inter"'),
      document.fonts.load('500 16px "Inter"'),
      document.fonts.load('600 16px "Inter"'),
      document.fonts.load('400 16px "JetBrains Mono"'),
      document.fonts.load('500 16px "JetBrains Mono"'),
      document.fonts.load('600 16px "JetBrains Mono"'),
      document.fonts.load('400 24px "Material Symbols Outlined"'),
    ]);
    await document.fonts.ready;
  });

  const fontVerification = await page.evaluate(() => {
    return {
      plusJakarta:
        document.fonts.check('600 16px "Plus Jakarta Sans"') &&
        document.fonts.check('700 16px "Plus Jakarta Sans"') &&
        document.fonts.check('800 16px "Plus Jakarta Sans"'),
      inter:
        document.fonts.check('400 16px "Inter"') &&
        document.fonts.check('500 16px "Inter"') &&
        document.fonts.check('600 16px "Inter"'),
      jetbrainsMono:
        document.fonts.check('400 16px "JetBrains Mono"') &&
        document.fonts.check('500 16px "JetBrains Mono"') &&
        document.fonts.check('600 16px "JetBrains Mono"'),
    };
  });

  if (!fontVerification.plusJakarta || !fontVerification.inter || !fontVerification.jetbrainsMono) {
    console.warn("Font loading check result:", fontVerification);
  }

  // 3. Inject animation disabling stylesheet into document
  await page.addStyleTag({ content: DISABLE_ANIMATIONS_CSS });

  // 4. Wait for all images to complete loading
  await page.evaluate(() => {
    return Promise.all(
      Array.from(document.images).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      })
    );
  });

  // 5. Allow any debounced workspace updates (e.g. LivePreview 320ms timer) to flush
  await page.waitForTimeout(400);

  // 6. If any preview iframes exist (e.g. on /workspace), wait for them to load and disable animations inside them too
  await page.evaluate((css) => {
    const iframes = Array.from(document.querySelectorAll("iframe"));
    return Promise.all(
      iframes.map((iframe) => {
        try {
          const doc = iframe.contentDocument;
          if (doc && doc.head) {
            const innerStyle = doc.createElement("style");
            innerStyle.textContent = css;
            doc.head.appendChild(innerStyle);
          }
        } catch {
          // Ignore cross-origin issues if any
        }
        if (iframe.contentDocument && iframe.contentDocument.readyState === "complete") {
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          iframe.addEventListener("load", resolve, { once: true });
          setTimeout(resolve, 350);
        });
      })
    );
  }, DISABLE_ANIMATIONS_CSS);

  // 7. Settle rendering tick
  await page.waitForTimeout(300);
}

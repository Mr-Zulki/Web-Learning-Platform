import { expect, test, type Page } from "@playwright/test";

const PUBLIC_ROUTES = ["/", "/auth", "/pricing"];
const AUTHENTICATED_ROUTES = ["/", "/pricing", "/dashboard", "/roadmap", "/workspace"];

// Routes that require an authenticated user.
const PROTECTED_ROUTES = new Set(["/roadmap", "/dashboard", "/workspace"]);
const VALID_ROUTE_PREFIXES = ["/", "/auth", "/pricing", "/dashboard", "/roadmap", "/workspace"];

function pathOf(url: string): string {
  const scheme = url.indexOf("://");
  if (scheme === -1) return url;
  const hostEnd = url.indexOf("/", scheme + 3);
  const path = hostEnd === -1 ? "/" : url.slice(hostEnd);
  return path.split(/[?#]/)[0];
}

function isKnownInternalPath(href: string): boolean {
  const clean = href.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  if (VALID_ROUTE_PREFIXES.includes(clean)) return true;
  if (/^\/workspace\/[^/]+$/.test(clean)) return true;
  return false;
}

interface InteractiveItem {
  label: string;
  href: string | null;
  role: string;
  tag: string;
  target: string | null;
  rel: string | null;
  visible: boolean;
  disabled: boolean;
  hasPointerCursor: boolean;
}

function collectInteractive(page: Page): Promise<InteractiveItem[]> {
  return page.evaluate(() => {
    const out: InteractiveItem[] = [];
    const seen = new Set<Element>();
    for (const el of Array.from(
      document.querySelectorAll("a, button, [role='link'], [role='button']"),
    )) {
      if (seen.has(el)) continue;
      seen.add(el);
      const htmlEl = el as HTMLElement;
      const rect = htmlEl.getBoundingClientRect();
      const style = window.getComputedStyle(htmlEl);
      out.push({
        label: (el.textContent ?? el.getAttribute("aria-label") ?? "").replace(/\s+/g, " ").trim().slice(0, 80),
        href: el.getAttribute("href"),
        role: el.getAttribute("role") ?? el.tagName.toLowerCase(),
        tag: el.tagName.toLowerCase(),
        target: el.getAttribute("target"),
        rel: el.getAttribute("rel"),
        visible: rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none",
        disabled: (el as HTMLButtonElement).disabled === true || el.getAttribute("aria-disabled") === "true",
        hasPointerCursor: style.cursor === "pointer",
      });
    }
    return out;
  });
}

async function auditCurrentPageLinks(page: Page, routeLabel: string): Promise<{ count: number; links: number; buttons: number; failures: string[] }> {
  await page.locator("a, button").first().waitFor({ state: "visible", timeout: 10_000 });
  const failures: string[] = [];
  const interactive = await collectInteractive(page);
  let links = 0;
  let buttons = 0;

  for (const item of interactive) {
    if (item.tag === "button" || item.role === "button") {
      buttons += 1;
      continue;
    }
    links += 1;
    const href = item.href;
    if (href === null) {
      failures.push(`${routeLabel} ${item.tag}: missing href — "${item.label}"`);
      continue;
    }
    if (href.trim() === "" || href.trim() === "#") {
      failures.push(`${routeLabel} ${item.tag}: placeholder href "${href}" — "${item.label}"`);
      continue;
    }
    if (href.startsWith("#")) {
      const targetId = href.slice(1);
      const exists = await page.evaluate((id) => Boolean(document.getElementById(id)), targetId);
      if (!exists) {
        failures.push(`${routeLabel} ${item.tag}: broken in-page anchor "${href}" — "${item.label}"`);
      }
      continue;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith("//")) {
      if (item.target === "_blank" && (!item.rel || !/(noopener|noreferrer)/i.test(item.rel))) {
        failures.push(`${routeLabel} external link missing rel protection — "${item.label}" (${href})`);
      }
      continue;
    }
    if (href.startsWith("/") && !isKnownInternalPath(href)) {
      failures.push(`${routeLabel} ${item.tag}: unknown internal route "${href}" — "${item.label}"`);
    }
  }

  return { count: interactive.length, links, buttons, failures };
}

async function signInAsDemo(page: Page) {
  await page.goto("/auth");
  await page.waitForLoadState("load");
  const demoBtn = page.getByRole("button", { name: /explore the demo account/i });
  await expect(demoBtn).toBeVisible();
  await demoBtn.click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("public route navigation", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} renders and has no empty, placeholder, or broken links`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("load");
      const { count, links, buttons, failures } = await auditCurrentPageLinks(page, route);
      console.log(`[audit] ${route}: ${count} interactive (${links} links, ${buttons} buttons), ${failures.length} failures`);
      expect(count).toBeGreaterThan(0);
      expect(failures).toEqual([]);
    });
  }
});

test("landing IDE teaser tabs, Run Tests, and Continue actions work", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("load");

  const cssTab = page.getByRole("button", { name: "style.css" });
  const htmlTab = page.getByRole("button", { name: "index.html" });
  await cssTab.click();
  await expect(cssTab).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(".promo-card")).toBeVisible();
  await htmlTab.click();
  await expect(htmlTab).toHaveAttribute("aria-pressed", "true");

  const runBtn = page.getByRole("button", { name: /run tests/i });
  await runBtn.click();
  await expect(page.getByText(/Run #1/)).toBeVisible({ timeout: 5000 });

  await page.getByRole("link", { name: "Open interactive workspace" }).click();
  await expect(page).toHaveURL(/\/auth\?mode=signup/);
});

test("header logo and primary navigation reach real routes", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("load");

  // Logo back to home.
  const headerLinks = page.locator("header a");
  expect(await headerLinks.count()).toBeGreaterThan(0);
  await headerLinks.first().click();
  await expect(page).toHaveURL(/\/$/);

  // Header links point at real routes.
  const hrefs = await page.locator("header a").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  expect(hrefs).toContain("/roadmap");
  expect(hrefs).toContain("/workspace");
  expect(hrefs).toContain("/dashboard");

  // Pricing link (footer) reaches the pricing route.
  await page.locator('footer a[href="/pricing"]').first().click();
  await expect(page).toHaveURL(/\/pricing$/);

  // Sign-in from the pricing page.
  await page.getByRole("link", { name: /sign in/i }).first().click();
  await expect(page).toHaveURL(/\/auth$/);

  // Desktop brand logo on /auth returns home.
  await page.locator('a[aria-label="CodeCraft home"]').first().click();
  await expect(page).toHaveURL(/\/$/);
});

test("protected route links exist and send anonymous visitors to sign-in", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("load");
  const hrefs = await page.locator("a").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  for (const route of PROTECTED_ROUTES) {
    expect(hrefs).toContain(route);
  }

  await page.getByRole("link", { name: /roadmap/i }).first().click();
  await expect(page).toHaveURL(/\/auth$/);
});

test("footer links reach real routes", async ({ page }) => {
  const failures: string[] = [];
  const pages = ["/", "/pricing"];

  for (const start of pages) {
    await page.goto(start);
    await page.waitForLoadState("load");
    await page.waitForTimeout(200);

    const items = await page.evaluate(() => {
      const footer = document.querySelector("footer");
      if (!footer) return null;
      return Array.from(footer.querySelectorAll("a[href]")).map((anchor) => ({
        label: (anchor.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40),
        href: anchor.getAttribute("href") ?? "",
      }));
    });
    expect(items).not.toBeNull();
    if (!items) continue;

    for (const item of items) {
      if (item.href === "#" || item.href === "") {
        failures.push(`${start} footer ${item.label}: empty or placeholder href`);
        continue;
      }
      if (!item.href.startsWith("/")) continue;

      await page.goto(start);
      await page.waitForLoadState("load");
      await page.waitForTimeout(200);
      const anchor = page.locator(`footer a[href="${item.href}"]`).first();
      await anchor.click();
      await page.waitForTimeout(300);
      const actual = pathOf(page.url());
      if (PROTECTED_ROUTES.has(item.href)) {
        if (actual !== "/auth" && actual !== item.href) {
          failures.push(`${start} footer ${item.label} (${item.href}) unexpected landing: ${actual}`);
        }
      } else if (actual !== item.href) {
        failures.push(`${start} footer ${item.label} (${item.href}) landed on ${actual}`);
      }
    }
  }

  expect(failures).toEqual([]);
});

test("mobile menu opens and offers working navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("load");

  const menu = page.getByRole("button", { name: /open navigation menu/i });
  await expect(menu).toBeVisible();
  await menu.click();

  const mobileNav = page.locator("#mobile-nav");
  await expect(mobileNav).toBeVisible();
  for (const route of ["/", "/roadmap", "/workspace", "/dashboard", "/pricing", "/auth"]) {
    await expect(mobileNav.locator(`a[href="${route}"]`)).toBeVisible();
  }

  // Navigating to a public route works and closes the menu.
  await mobileNav.locator('a[href="/pricing"]').click();
  await expect(page).toHaveURL(/\/pricing$/);
  await expect(mobileNav).toBeHidden();

  // Navigating to a protected route redirects anonymous visitors to /auth.
  await page.getByRole("button", { name: /open navigation menu/i }).click();
  await mobileNav.locator('a[href="/roadmap"]').click();
  await expect(page).toHaveURL(/\/auth$/);
});

test("authenticated routes have valid links and interactive controls", async ({ page }) => {
  await signInAsDemo(page);
  let totalChecked = 0;

  for (const route of AUTHENTICATED_ROUTES) {
    await page.goto(route);
    await page.waitForLoadState("load");
    await page.waitForTimeout(250);
    const { count, links, buttons, failures } = await auditCurrentPageLinks(page, `auth:${route}`);
    console.log(`[audit] auth:${route}: ${count} interactive (${links} links, ${buttons} buttons), ${failures.length} failures`);
    totalChecked += count;
    expect(failures).toEqual([]);
  }

  expect(totalChecked).toBeGreaterThan(0);

  // Roadmap Fast Track Docs are honestly marked unavailable, not fake links.
  await page.goto("/roadmap");
  await expect(page.locator('a:has-text("HTML5 Standard Elements Cheat Sheet")')).toHaveCount(0);
  await expect(page.getByText("Coming soon").first()).toBeVisible();

  // Pricing plan toggle works honestly in local demo preview without fake payments.
  await page.goto("/pricing");
  const switchBtn = page.getByRole("button", { name: /switch to starter|preview pro/i });
  await expect(switchBtn).toBeVisible();
  await switchBtn.click();
  await expect(page.getByText(/Local demo preview set to Starter|Local demo preview set to Pro/i)).toBeVisible();

  // Workspace tabs and solution toggle work.
  await page.goto("/workspace");
  await page.waitForLoadState("load");
  const showSolution = page.getByRole("button", { name: /show solution/i });
  await showSolution.click();
  await expect(page.getByRole("button", { name: /hide solution/i })).toBeVisible();
  await page.getByRole("button", { name: /hide solution/i }).click();

  // Header account menu opens and navigates, then signs out.
  await page.getByRole("button", { name: /Sarah M\./i }).click();
  await expect(page.getByRole("link", { name: /plans & billing/i })).toBeVisible();
  await page.getByRole("button", { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("pricing upgrade is honest about disabled billing", async ({ page }) => {
  await page.goto("/pricing");
  await page.waitForLoadState("load");

  const disclosure = page.getByText(/billing is not enabled yet/i).first();
  await expect(disclosure).toBeVisible();

  const ctaLinks = page.locator('main a[href="/auth?mode=signup"]');
  expect(await ctaLinks.count()).toBeGreaterThan(0);
});

test("unknown routes render the 404 error page with safe navigation", async ({ page }) => {
  const responses: number[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "document") responses.push(response.status());
  });

  await page.goto("/this-route-does-not-exist");
  await page.waitForLoadState("load");
  await expect(page.getByRole("heading", { name: /couldn't find that page/i })).toBeVisible();
  expect(responses.length).toBeGreaterThan(0);
  expect(responses[0]).toBe(200);

  await page.getByRole("link", { name: /^Home$/i }).first().click();
  await expect(page).toHaveURL(/\/$/);
});

test("status error pages render cleanly with valid navigation links", async ({ page }) => {
  for (const status of [401, 403, 404, 429, 500]) {
    await page.goto(`/${status}`);
    await page.waitForLoadState("load");
    await expect(page.getByRole("alert")).toBeVisible();
    const { failures } = await auditCurrentPageLinks(page, `/${status}`);
    expect(failures).toEqual([]);
  }
});

test("floating AI tutor opens on authenticated routes and shows honest unavailable state", async ({ page }) => {
  await signInAsDemo(page);
  const launcher = page.getByRole("button", { name: /open ai tutor/i });
  await expect(launcher).toBeVisible();
  await launcher.click();

  const dialog = page.getByRole("dialog", { name: /codecraft ai tutor/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/groq ai isn't connected yet|ai tutor unavailable/i)).toBeVisible();
  await expect(dialog.getByRole("button", { name: /check again/i })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

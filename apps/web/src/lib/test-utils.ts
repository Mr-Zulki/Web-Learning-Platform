import type { Assertion, TestContext } from "./types";

export type SandboxEnv = {
  logs: string[];
  errors: string[];
  storage: Record<string, string>;
};

/**
 * The complete assertion runtime.
 *
 * The whole function is serialized with `Function.prototype.toString()` and
 * executed inside the sandboxed runner iframe, so it must stay self-contained:
 * it may only reference its own nested helpers and standard browser globals.
 * Do not reference module-level bindings from here — bundler minification would
 * rename them and the serialized copy would break.
 */
export function createAssertionRuntime() {
  function collectRules(doc: Document): CSSStyleRule[] {
    const out: CSSStyleRule[] = [];

    // Duck-typed instead of `instanceof`: rules come from the sandboxed iframe's
    // realm, where the parent window's CSSStyleRule constructor does not match.
    const isStyleRule = (rule: CSSRule): rule is CSSStyleRule =>
      "selectorText" in rule && "style" in rule;

    const walk = (rules: CSSRuleList) => {
      for (let index = 0; index < rules.length; index += 1) {
        const rule = rules[index];
        if (isStyleRule(rule)) out.push(rule);
        const nested = (rule as CSSRule & { cssRules?: CSSRuleList }).cssRules;
        if (nested) walk(nested);
      }
    };

    for (let index = 0; index < doc.styleSheets.length; index += 1) {
      try {
        walk(doc.styleSheets[index].cssRules);
      } catch {
        // Cross-origin stylesheet — ignore.
      }
    }
    return out;
  }

  function hasRule(doc: Document, selector: string, prop?: string): boolean {
    const needle = selector.replace(/\s+/g, " ").trim().toLowerCase();
    return collectRules(doc).some((rule) => {
      const matchesSelector = rule.selectorText.toLowerCase().includes(needle);
      if (!matchesSelector) return false;
      return prop ? rule.style.getPropertyValue(prop).trim().length > 0 : rule.style.length > 0;
    });
  }

  function hasAtRule(doc: Document, atRuleName: string): boolean {
    const needle = atRuleName.toLowerCase();
    const check = (rules: CSSRuleList): boolean => {
      for (let index = 0; index < rules.length; index += 1) {
        const rule = rules[index];
        if (rule.constructor.name.toLowerCase().includes(needle)) return true;
        const nested = (rule as CSSRule & { cssRules?: CSSRuleList }).cssRules;
        if (nested && check(nested)) return true;
      }
      return false;
    };

    for (let index = 0; index < doc.styleSheets.length; index += 1) {
      try {
        if (check(doc.styleSheets[index].cssRules)) return true;
      } catch {
        // Cross-origin stylesheet — ignore.
      }
    }
    return false;
  }

  function toPx(value: string): number {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function sameColor(actual: string, hex: string): boolean {
    const numbers = actual.match(/[\d.]+/g);
    if (!numbers || numbers.length < 3) return false;
    const [r, g, b] = numbers.slice(0, 3).map(Number);
    const h = hex.replace("#", "").trim();
    if (h.length !== 6) return false;
    const target = [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
    return (
      Math.abs(r - target[0]) < 4 && Math.abs(g - target[1]) < 4 && Math.abs(b - target[2]) < 4
    );
  }

  function near(a: number, b: number, tolerance?: number): boolean {
    const limit = tolerance === undefined ? 1 : tolerance;
    return Math.abs(a - b) <= limit;
  }

  function makeContext(doc: Document, html: string, css: string, js: string, env: SandboxEnv): TestContext {
    return {
      doc,
      html,
      css,
      js,
      logs: env.logs,
      errors: env.errors,
      storage: env.storage,
      style: (selector, prop) => {
        const el = doc.querySelector(selector);
        if (!el) return "";
        return String(getComputedStyle(el).getPropertyValue(prop) || "").trim();
      },
      px: (selector, prop) =>
        toPx(String(getComputedStyle(doc.querySelector(selector) ?? doc.body).getPropertyValue(prop))),
      hasRule: (selector, prop) => hasRule(doc, selector, prop),
      count: (selector) => doc.querySelectorAll(selector).length,
      query: (selector) => doc.querySelector(selector),
      text: (selector) => String(doc.querySelector(selector)?.textContent ?? "").trim(),
      click: (selector) => {
        const el = doc.querySelector(selector);
        if (!el) return false;
        (el as HTMLElement).click();
        return true;
      },
      input: (selector, value) => {
        const el = doc.querySelector(selector) as
          | HTMLInputElement
          | HTMLTextAreaElement
          | HTMLSelectElement
          | null;
        if (!el) return false;
        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      },
      submit: (selector) => {
        const el = doc.querySelector(selector);
        if (!el) return false;
        el.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        return true;
      },
      sameColor: (actual, hex) => sameColor(actual, hex),
      near: (a, b, tolerance) => near(a, b, tolerance),
      hasAtRule: (atRuleName) => hasAtRule(doc, atRuleName),
    };
  }

  return { collectRules, hasRule, hasAtRule, toPx, sameColor, makeContext };
}

const runtime = createAssertionRuntime();

export const collectRules = runtime.collectRules;
export const hasRule = runtime.hasRule;
export const hasAtRule = runtime.hasAtRule;
export const toPx = runtime.toPx;
export const sameColor = runtime.sameColor;
/**
 * Convenience wrapper for tests and tooling that do not run inside the
 * sandboxed frame. The sandbox harness calls the runtime's `makeContext`
 * directly with its captured environment.
 */
export const makeContext = (
  doc: Document,
  html: string,
  css: string,
  js = "",
  env: SandboxEnv = { logs: [], errors: [], storage: {} },
): TestContext => runtime.makeContext(doc, html, css, js, env);

/**
 * Declares an assertion.
 *
 * `check` is serialized with `toString()` and evaluated inside the sandboxed
 * iframe, so it may only reference its `ctx` parameter and standard globals
 * (`Math`, `Number`, `Array`, …) — never module-level values, because
 * minification renames those.
 */
export const test = (id: string, label: string, check: Assertion["check"]): Assertion => ({
  id,
  label,
  check,
});

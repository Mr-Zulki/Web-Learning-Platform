import type { Assertion, TestContext } from "./types";

/** All CSSStyleRules reachable from a document, including nested @media blocks. */
export function collectRules(doc: Document): CSSStyleRule[] {
  const out: CSSStyleRule[] = [];

  // Duck-typed instead of `instanceof`: rules come from the sandboxed iframe's
  // realm, where the parent window's CSSStyleRule constructor does not match.
  const isStyleRule = (rule: CSSRule): rule is CSSStyleRule =>
    "selectorText" in rule && "style" in rule;

  const walk = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (isStyleRule(rule)) out.push(rule);
      const nested = (rule as CSSRule & { cssRules?: CSSRuleList }).cssRules;
      if (nested) walk(nested);
    }
  };

  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      walk(sheet.cssRules);
    } catch {
      // Cross-origin stylesheet — ignore.
    }
  }
  return out;
}

export function hasRule(doc: Document, selector: string, prop?: string): boolean {
  const needle = selector.replace(/\s+/g, " ").trim().toLowerCase();
  return collectRules(doc).some((rule) => {
    const matchesSelector = rule.selectorText.toLowerCase().includes(needle);
    if (!matchesSelector) return false;
    return prop ? rule.style.getPropertyValue(prop).trim().length > 0 : rule.style.length > 0;
  });
}

export function hasAtRule(doc: Document, atRuleName: string): boolean {
  const check = (rules: CSSRuleList): boolean =>
    Array.from(rules).some((rule) => {
      if (rule.constructor.name.toLowerCase().includes(atRuleName.toLowerCase())) return true;
      const nested = (rule as CSSRule & { cssRules?: CSSRuleList }).cssRules;
      return nested ? check(nested) : false;
    });

  return Array.from(doc.styleSheets).some((sheet) => {
    try {
      return check(sheet.cssRules);
    } catch {
      return false;
    }
  });
}

export function toPx(value: string): number {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function sameColor(actual: string, hex: string): boolean {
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

export function makeContext(doc: Document, html: string, css: string): TestContext {
  return {
    doc,
    html,
    css,
    style: (selector, prop) => {
      const el = doc.querySelector(selector);
      if (!el) return "";
      return String(getComputedStyle(el).getPropertyValue(prop) ?? "").trim();
    },
    px: (selector, prop) => toPx(String(getComputedStyle(doc.querySelector(selector) ?? doc.body).getPropertyValue(prop))),
    hasRule: (selector, prop) => hasRule(doc, selector, prop),
    count: (selector) => doc.querySelectorAll(selector).length,
    query: (selector) => doc.querySelector(selector),
  };
}

/** Asserts that an element exists before reading its computed style. */
export function styled(selector: string, prop: string, predicate: (value: string) => boolean): (ctx: TestContext) => boolean {
  return (ctx) => {
    if (!ctx.query(selector)) return false;
    return predicate(ctx.style(selector, prop));
  };
}

export const has = (selector: string) => (ctx: TestContext) => ctx.count(selector) > 0;

export const test = (id: string, label: string, check: Assertion["check"]): Assertion => ({
  id,
  label,
  check,
});

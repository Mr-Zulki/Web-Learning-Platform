import type { Assertion, TestResult } from "./types";
import { makeContext } from "./test-utils";

/** Wraps user HTML + CSS into a complete document, preserving a full user document when present. */
export function buildDocument(html: string, css: string): string {
  const styleTag = `<style id="codecraft-user-css">\n${css}\n</style>`;
  const looksLikeDocument = /<html[\s>]/i.test(html);

  if (looksLikeDocument) {
    if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${styleTag}\n</head>`);
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (match) => `${match}\n${styleTag}`);
    return html.replace(/<html[^>]*>/i, (match) => `${match}\n<head>${styleTag}</head>`);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${styleTag}
</head>
<body>
${html}
</body>
</html>`;
}

type RunResult = { results: TestResult[]; ms: number };

/**
 * Mounts the user's document in an offscreen iframe and evaluates every assertion
 * against the real rendered DOM, then removes the frame.
 */
export async function runAssertions(
  html: string,
  css: string,
  assertions: Assertion[],
): Promise<RunResult> {
  const started = performance.now();
  const frame = document.createElement("iframe");
  frame.setAttribute("title", "CodeCraft test runner");
  frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText =
    "position:fixed;left:-12000px;top:0;width:1024px;height:768px;border:0;opacity:0;pointer-events:none;";
  document.body.appendChild(frame);

  try {
    const doc = frame.contentDocument;
    if (!doc) {
      return {
        ms: Math.round(performance.now() - started),
        results: assertions.map((assertion) => ({
          id: assertion.id,
          label: assertion.label,
          passed: false,
          error: "Preview document unavailable",
        })),
      };
    }

    // Parse the candidate document synchronously. Waiting on iframe `load` or timers
    // is unreliable in background tabs (throttling), and this keeps runs instant.
    doc.open();
    doc.write(buildDocument(html, css));
    doc.close();

    // Force layout so computed styles and geometry are resolved.
    void doc.documentElement.getBoundingClientRect();
    void doc.body?.offsetHeight;

    const ctx = makeContext(doc, html, css);
    const results = assertions.map<TestResult>((assertion) => {
      try {
        return { id: assertion.id, label: assertion.label, passed: Boolean(assertion.check(ctx)) };
      } catch (error) {
        return {
          id: assertion.id,
          label: assertion.label,
          passed: false,
          error: error instanceof Error ? error.message : "Assertion threw",
        };
      }
    });

    return { ms: Math.max(1, Math.round(performance.now() - started)), results };
  } finally {
    frame.remove();
  }
}

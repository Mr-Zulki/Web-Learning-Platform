import type { Assertion, TestResult } from "./types";
import { createAssertionRuntime } from "./test-utils";
import { buildSandboxPrelude, sandboxScriptTag } from "./sandbox";

/** Wraps user HTML + CSS + JS into a complete document, preserving a full user document when present. */
export function buildDocument(html: string, css: string, js = ""): string {
  const styleTag = `<style id="codecraft-user-css">\n${css}\n</style>`;
  const scripts = `${buildSandboxPrelude()}\n${js.trim() ? sandboxScriptTag(js) : ""}`;
  const injectScripts = (source: string) => {
    if (/<\/body>/i.test(source)) return source.replace(/<\/body>/i, `${scripts}\n</body>`);
    if (/<\/html>/i.test(source)) return source.replace(/<\/html>/i, `${scripts}\n</html>`);
    return source + scripts;
  };
  const looksLikeDocument = /<html[\s>]/i.test(html);

  if (looksLikeDocument) {
    if (/<\/head>/i.test(html)) return injectScripts(html.replace(/<\/head>/i, `${styleTag}\n</head>`));
    if (/<head[^>]*>/i.test(html)) {
      return injectScripts(html.replace(/<head[^>]*>/i, (match) => `${match}\n${styleTag}`));
    }
    return injectScripts(html.replace(/<html[^>]*>/i, (match) => `${match}\n<head>${styleTag}</head>`));
  }

  return injectScripts(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${styleTag}
</head>
<body>
${html}
</body>
</html>`);
}

const PARENT_SOURCE = "codecraft-parent";
const SANDBOX_SOURCE = "codecraft-sandbox";
const READY_TIMEOUT_MS = 5000;

type SandboxRequest = {
  source: typeof PARENT_SOURCE;
  type: "run";
  nonce: string;
  html: string;
  css: string;
  js: string;
  assertions: { id: string; label: string; source: string }[];
};

type SandboxReady = {
  source: typeof SANDBOX_SOURCE;
  type: "ready";
};

type SandboxResults = {
  source: typeof SANDBOX_SOURCE;
  type: "results";
  nonce: string;
  results: unknown;
};

type RunResult = { results: TestResult[]; ms: number };

function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Harness injected into the sandboxed document. It listens for a validated run
 * request, waits for the learner's asynchronous work to settle, evaluates the
 * serialized assertions against its own DOM, and posts the results back. It runs
 * with the learner code in an opaque origin, so it can never touch the parent
 * document.
 */
function buildHarness(parentOrigin: string): string {
  const runtimeSource = createAssertionRuntime.toString();

  return `<script>
(function () {
  "use strict";
  var runtime = (${runtimeSource})();
  var makeContext = runtime.makeContext;
  var PARENT = window.parent;
  var PARENT_ORIGIN = ${JSON.stringify(parentOrigin)};
  var SOURCE = ${JSON.stringify(SANDBOX_SOURCE)};

  var self = document.currentScript;
  if (self && self.parentNode) self.parentNode.removeChild(self);

  function post(message) {
    window.parent.postMessage(message, PARENT_ORIGIN);
  }

  function messageOf(error) {
    return error && error.message ? String(error.message) : String(error);
  }

  // Give learner promises, timers and DOM updates a chance to finish before
  // assertions read the document. Two macrotasks cover chained microtasks.
  function settle() {
    return new Promise(function (resolve) {
      setTimeout(function () {
        setTimeout(resolve, 80);
      }, 0);
    });
  }

  function onMessage(event) {
    if (event.source !== PARENT) return;
    if (event.origin !== PARENT_ORIGIN) return;

    var data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.source !== ${JSON.stringify(PARENT_SOURCE)} || data.type !== "run") return;
    if (typeof data.nonce !== "string" || data.nonce.length === 0) return;
    if (!Array.isArray(data.assertions)) return;

    var assertions = [];
    for (var index = 0; index < data.assertions.length; index += 1) {
      var item = data.assertions[index];
      if (!item || typeof item !== "object") return;
      if (typeof item.id !== "string" || typeof item.label !== "string" || typeof item.source !== "string") {
        return;
      }
      assertions.push(item);
    }

    window.removeEventListener("message", onMessage, false);

    settle().then(function () {
      // Force layout so computed styles and geometry are resolved.
      void document.documentElement.getBoundingClientRect();
      if (document.body) void document.body.offsetHeight;

      var ctx;
      var contextError = "Sandbox context unavailable";
      try {
        ctx = makeContext(
          document,
          typeof data.html === "string" ? data.html : "",
          typeof data.css === "string" ? data.css : "",
          typeof data.js === "string" ? data.js : "",
          window.__codecraft || { logs: [], errors: [], storage: {} }
        );
      } catch (error) {
        ctx = null;
        contextError = contextError + ": " + messageOf(error);
      }

      var results = [];
      var position = 0;

      function evaluateNext() {
        if (position >= assertions.length) {
          post({ source: SOURCE, type: "results", nonce: data.nonce, results: results });
          return;
        }

        var assertion = assertions[position];
        position += 1;

        function fail(error) {
          results.push({ id: assertion.id, passed: false, error: messageOf(error) });
          evaluateNext();
        }

        try {
          if (!ctx) throw new Error(contextError);
          // Serialized app-authored assertion; learner code is never evaluated here.
          var evaluate = new Function("ctx", "return (" + assertion.source + ")(ctx);");
          Promise.resolve(evaluate(ctx)).then(function (passed) {
            results.push({ id: assertion.id, passed: Boolean(passed) });
            evaluateNext();
          }, fail);
        } catch (error) {
          fail(error);
        }
      }

      evaluateNext();
    });
  }

  window.addEventListener("message", onMessage, false);
  window.parent.postMessage({ source: SOURCE, type: "ready" }, "*");
})();
</script>`;
}

function injectHarness(documentSource: string, parentOrigin: string): string {
  const harness = buildHarness(parentOrigin);
  if (/<\/body>/i.test(documentSource)) {
    return documentSource.replace(/<\/body>/i, `${harness}</body>`);
  }
  if (/<\/html>/i.test(documentSource)) {
    return documentSource.replace(/<\/html>/i, `${harness}</html>`);
  }
  return documentSource + harness;
}

/** Validates the untrusted response shape and maps it back onto the declared assertions. */
function validateResults(raw: unknown, assertions: Assertion[]): TestResult[] | null {
  if (!Array.isArray(raw) || raw.length !== assertions.length) return null;

  const results: TestResult[] = [];
  for (let index = 0; index < assertions.length; index += 1) {
    const item = raw[index] as { id?: unknown; passed?: unknown; error?: unknown } | null;
    if (!item || typeof item !== "object") return null;
    if (item.id !== assertions[index].id) return null;
    if (typeof item.passed !== "boolean") return null;
    if (item.error !== undefined && typeof item.error !== "string") return null;

    const result: TestResult = {
      id: assertions[index].id,
      label: assertions[index].label,
      passed: item.passed,
    };
    if (typeof item.error === "string" && item.error.length > 0) result.error = item.error;
    results.push(result);
  }
  return results;
}

/**
 * Mounts the user's document in an offscreen, opaque-origin iframe and asks the
 * in-frame harness to evaluate every assertion, then removes the frame.
 */
export async function runAssertions(
  html: string,
  css: string,
  js: string | undefined,
  assertions: Assertion[],
): Promise<RunResult> {
  const source = js ?? "";
  const started = performance.now();
  const frame = document.createElement("iframe");
  frame.setAttribute("title", "CodeCraft test runner");
  // `allow-scripts` only: no same-origin access, popups, top navigation or forms.
  frame.setAttribute("sandbox", "allow-scripts");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText =
    "position:fixed;left:-12000px;top:0;width:1024px;height:768px;border:0;opacity:0;pointer-events:none;";
  document.body.appendChild(frame);

  const nonce = createNonce();
  const parentOrigin = window.location.origin;

  return new Promise<RunResult>((resolve) => {
    let settled = false;
    let requestSent = false;

    const finish = (results: TestResult[]) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      frame.remove();
      resolve({ ms: Math.max(1, Math.round(performance.now() - started)), results });
    };

    const failAll = (message: string) => {
      finish(
        assertions.map((assertion) => ({
          id: assertion.id,
          label: assertion.label,
          passed: false,
          error: message,
        })),
      );
    };

    const send = () => {
      if (requestSent || settled) return;
      const target = frame.contentWindow;
      if (!target) {
        failAll("Sandbox unavailable");
        return;
      }
      requestSent = true;
      const request: SandboxRequest = {
        source: PARENT_SOURCE,
        type: "run",
        nonce,
        html,
        css,
        js: source,
        assertions: assertions.map((assertion) => ({
          id: assertion.id,
          label: assertion.label,
          source: assertion.check.toString(),
        })),
      };
      // The sandbox has an opaque origin, so a concrete target origin is impossible.
      target.postMessage(request, "*");
    };

    const onMessage = (event: MessageEvent) => {
      // Only messages from our frame, and only from its opaque origin.
      if (event.source !== frame.contentWindow) return;
      if (event.origin !== "null") return;

      const data = event.data as SandboxReady | SandboxResults | null;
      if (!data || typeof data !== "object") return;
      if (data.source !== SANDBOX_SOURCE) return;

      if (data.type === "ready") {
        send();
        return;
      }
      if (data.type !== "results") return;
      if (data.nonce !== nonce) return;

      const results = validateResults(data.results, assertions);
      if (!results) return;
      finish(results);
    };

    const timer = window.setTimeout(() => failAll("Sandbox timed out"), READY_TIMEOUT_MS);
    window.addEventListener("message", onMessage);

    // Fallback in case the ready handshake is swallowed: send once the frame loads.
    frame.addEventListener("load", send, { once: true });
    frame.srcdoc = injectHarness(buildDocument(html, css, source), parentOrigin);
  });
}

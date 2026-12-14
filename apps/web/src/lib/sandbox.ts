/**
 * Runtime shims injected into the sandboxed document before learner scripts.
 *
 * A sandboxed iframe has an opaque origin, so real `localStorage` throws and
 * network access is unreliable. These shims provide a small, deterministic
 * environment that the JavaScript lessons can exercise:
 *
 * - console output is captured for assertions (`ctx.logs`),
 * - uncaught errors and unhandled rejections are captured (`ctx.errors`),
 * - `localStorage` is an in-memory store (`ctx.storage`),
 * - `fetch` answers the documented CodeCraft fixture URLs offline and returns a
 *   real `Response`, so `.ok`, `.status`, `.json()` and `.text()` all work.
 *
 * Everything here is app-authored; learner code is never evaluated in the
 * parent document.
 */

const LESSON_FIXTURES: Record<string, { status: number; body: unknown }> = {
  "https://api.codecraft.dev/lessons": {
    status: 200,
    body: [
      { id: 1, title: "HTML Foundations", minutes: 12, level: "beginner" },
      { id: 2, title: "CSS Layout", minutes: 20, level: "intermediate" },
      { id: 3, title: "JavaScript Basics", minutes: 18, level: "beginner" },
      { id: 4, title: "Async Patterns", minutes: 24, level: "advanced" },
    ],
  },
  "https://api.codecraft.dev/profile": {
    status: 200,
    body: { name: "Ada Lovelace", plan: "pro", completed: 40, streak: 7 },
  },
};

/** Wraps learner source in a script tag that cannot close the tag early. */
export function sandboxScriptTag(source: string): string {
  return `<script>\n${source.replace(/<\/script/gi, "<\\/script")}\n</script>`;
}

/**
 * Builds the prelude script. It must run before the learner's script so it can
 * capture errors and console calls from the first statement.
 */
export function buildSandboxPrelude(): string {
  return `<script>
(function () {
  "use strict";

  var logs = [];
  var errors = [];
  var storageData = Object.create(null);
  var FIXTURES = ${JSON.stringify(LESSON_FIXTURES)};

  function describe(value) {
    if (typeof value === "string") return value;
    if (value instanceof Error) return value.name + ": " + value.message;
    if (value === undefined) return "undefined";
    try {
      var json = JSON.stringify(value);
      return json === undefined ? String(value) : json;
    } catch (error) {
      return String(value);
    }
  }

  function capture(level) {
    return function () {
      var parts = [];
      for (var index = 0; index < arguments.length; index += 1) {
        parts.push(describe(arguments[index]));
      }
      logs.push(parts.join(" "));
    };
  }

  var levels = ["log", "info", "warn", "error", "debug"];
  var consoleShim = {};
  for (var levelIndex = 0; levelIndex < levels.length; levelIndex += 1) {
    consoleShim[levels[levelIndex]] = capture(levels[levelIndex]);
  }
  try {
    window.console = consoleShim;
  } catch (error) {
    for (var keyIndex = 0; keyIndex < levels.length; keyIndex += 1) {
      window.console[levels[keyIndex]] = capture(levels[keyIndex]);
    }
  }

  window.addEventListener("error", function (event) {
    errors.push(String(event.message || "Script error"));
  });
  window.addEventListener("unhandledrejection", function (event) {
    errors.push("Unhandled rejection: " + describe(event.reason));
  });

  function createStorage() {
    return {
      getItem: function (key) {
        var name = String(key);
        return Object.prototype.hasOwnProperty.call(storageData, name) ? storageData[name] : null;
      },
      setItem: function (key, value) {
        storageData[String(key)] = String(value);
      },
      removeItem: function (key) {
        delete storageData[String(key)];
      },
      clear: function () {
        var keys = Object.keys(storageData);
        for (var index = 0; index < keys.length; index += 1) delete storageData[keys[index]];
      },
      key: function (index) {
        return Object.keys(storageData)[index] === undefined ? null : Object.keys(storageData)[index];
      },
      get length() {
        return Object.keys(storageData).length;
      },
    };
  }

  var memoryStorage = createStorage();
  ["localStorage", "sessionStorage"].forEach(function (name) {
    try {
      Object.defineProperty(window, name, { configurable: true, get: function () { return memoryStorage; } });
    } catch (error) {
      try {
        window[name] = memoryStorage;
      } catch (ignored) {
        // Storage stays unavailable; assertions report the failure.
      }
    }
  });

  var nativeFetch = typeof window.fetch === "function" ? window.fetch.bind(window) : null;

  function jsonResponse(status, body) {
    return new Response(JSON.stringify(body), {
      status: status,
      headers: { "Content-Type": "application/json" },
    });
  }

  window.fetch = function (input) {
    var url = typeof input === "string" ? input : input && input.url ? String(input.url) : "";
    var normalized = url.split("#")[0].split("?")[0];
    var fixture = FIXTURES[normalized];
    if (fixture) return Promise.resolve(jsonResponse(fixture.status, fixture.body));
    if (normalized.indexOf("https://api.codecraft.dev/") === 0) {
      return Promise.resolve(jsonResponse(404, { error: "Not found" }));
    }
    return nativeFetch
      ? nativeFetch.apply(window, arguments)
      : Promise.reject(new TypeError("Failed to fetch"));
  };

  window.__codecraft = { logs: logs, errors: errors, storage: storageData };
})();
</script>`;
}

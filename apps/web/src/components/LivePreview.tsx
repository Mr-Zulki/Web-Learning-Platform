import { useEffect, useMemo, useState } from "react";
import { buildDocument } from "../lib/runner";
import type { TestResult } from "../lib/types";
import { Icon } from "./ui";

export type Viewport = "desktop" | "tablet" | "mobile";

const VIEWPORT_WIDTH: Record<Viewport, number | null> = {
  desktop: null,
  tablet: 768,
  mobile: 390,
};

export function LivePreview({
  html,
  css,
  js,
  viewport,
  onViewportChange,
  className = "",
}: {
  html: string;
  css: string;
  js?: string;
  viewport: Viewport;
  onViewportChange: (viewport: Viewport) => void;
  className?: string;
}) {
  const [reloadKey, setReloadKey] = useState(0);
  const [debounced, setDebounced] = useState({ html, css, js });

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced({ html, css, js }), 320);
    return () => window.clearTimeout(timer);
  }, [html, css, js]);

  const documentSource = useMemo(
    () => buildDocument(debounced.html, debounced.css, debounced.js),
    [debounced],
  );
  const width = VIEWPORT_WIDTH[viewport];

  return (
    <section className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm ${className}`}>
      <div className="flex items-center justify-between gap-space-sm bg-surface-container-low px-space-md py-space-sm">
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="rounded p-1 text-on-surface-variant transition-all duration-150 hover:bg-surface-variant active:scale-95"
          title="Reload preview"
        >
          <Icon name="refresh" className="text-[16px]" />
        </button>
        <div className="flex max-w-[220px] flex-1 items-center gap-1.5 rounded bg-surface-container-lowest px-space-sm py-1 font-label-code-sm text-[11px] text-outline shadow-sm">
          <Icon name="lock" className="text-[14px] text-primary" />
          <span className="truncate">localhost:3000/preview</span>
        </div>
        <div className="flex items-center rounded-lg bg-surface-container p-0.5">
          {(
            [
              { id: "desktop", icon: "desktop_windows", label: "Desktop" },
              { id: "tablet", icon: "tablet", label: "Tablet" },
              { id: "mobile", icon: "smartphone", label: "Mobile" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onViewportChange(item.id)}
              title={`${item.label} view`}
              aria-label={`${item.label} view`}
              aria-pressed={viewport === item.id}
              className={`rounded p-1 transition-all duration-150 active:scale-95 ${
                viewport === item.id
                  ? "bg-surface-container-lowest text-primary shadow-sm"
                  : "text-outline hover:text-on-surface"
              }`}
            >
              <Icon name={item.icon} className="text-[16px]" />
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 justify-center overflow-auto bg-surface-container-low/40 p-space-md">
        <iframe
          key={reloadKey}
          title="Live preview"
          srcDoc={documentSource}
          sandbox="allow-scripts"
          className="h-full min-h-[220px] rounded-lg bg-white shadow-md transition-[width] duration-300"
          style={{ width: width ? `${width}px` : "100%", maxWidth: "100%" }}
        />
      </div>

      <div className="flex items-center justify-between px-space-md py-1.5 font-label-code-sm text-[11px] text-outline">
        <span className="flex items-center gap-1.5">
          <Icon name="tune" className="text-[13px]" />
          Viewport: {width ?? "fluid"}px · {viewport}
        </span>
        <span>{js !== undefined ? "HTML5 · CSS3 · JS" : "HTML5 · CSS3"}</span>
      </div>
    </section>
  );
}

export function TestConsole({
  results,
  ms,
  running,
}: {
  results: TestResult[];
  ms: number | null;
  running: boolean;
}) {
  const passed = results.filter((result) => result.passed).length;
  const allPassed = results.length > 0 && passed === results.length;

  return (
    <div className="rounded-xl bg-surface-container-high p-space-sm">
      <div className="mb-1 flex items-center justify-between font-label-code-sm">
        <div className="flex items-center gap-space-xs">
          <Icon name="terminal" className="text-[16px] text-secondary" />
          <span className="font-semibold text-primary">Test Output Console</span>
        </div>
        <span className="text-[11px] text-outline">
          Runner: CodeCraft DOM Test Engine
        </span>
      </div>

      <div className="max-h-28 space-y-1 overflow-y-auto scrollbar-thin">
        {running && (
          <div className="flex items-center justify-between rounded bg-surface-container-lowest px-space-sm py-1.5 font-label-code-sm text-[12px] text-on-surface-variant">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-secondary" />
              Mounting sandbox and evaluating assertions…
            </span>
          </div>
        )}

        {!running && results.length === 0 && (
          <div className="flex items-center justify-between rounded bg-surface-container-lowest px-space-sm py-1.5 font-label-code-sm text-[12px] text-outline">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-outline-variant" />
              Press Run Tests (⌘ + Enter) to validate your code.
            </span>
          </div>
        )}

        {!running &&
          results.map((result) => (
            <div
              key={result.id}
              className="flex items-center justify-between rounded bg-surface-container-lowest px-space-sm py-1.5 font-label-code-sm text-[12px] transition-colors duration-150"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${result.passed ? "bg-emerald-500" : "bg-error"}`}
                />
                <span className={`truncate ${result.passed ? "text-on-surface-variant" : "text-error"}`}>
                  [{result.passed ? "PASS" : "FAIL"}] {result.label}
                </span>
              </span>
              <span className="shrink-0 pl-2 text-[11px] text-outline">
                {result.passed ? `${ms ?? 0}ms` : result.error ?? "assertion failed"}
              </span>
            </div>
          ))}
      </div>

      {results.length > 0 && !running && (
        <div className="mt-1.5 flex items-center justify-between rounded bg-surface-container-lowest/70 px-space-sm py-1.5 font-label-code-sm text-[11px]">
          <span className={allPassed ? "font-semibold text-emerald-600" : "font-semibold text-primary"}>
            {allPassed ? "All assertions passed — challenge complete!" : `${passed} of ${results.length} assertions passing`}
          </span>
          <span className="text-outline">{ms ?? 0}ms</span>
        </div>
      )}
    </div>
  );
}

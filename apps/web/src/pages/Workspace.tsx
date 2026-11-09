import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CURRICULUM, findChallenge } from "../content";
import { useStore } from "../lib/store";
import {
  isChallengeMastered,
  isModuleUnlocked,
  moduleProgress,
  moduleTotals,
} from "../lib/stats";
import { runAssertions } from "../lib/runner";
import type { EditorFiles, TestResult } from "../lib/types";
import { CodeEditor } from "../components/CodeEditor";
import { LivePreview, TestConsole } from "../components/LivePreview";
import type { Viewport } from "../components/LivePreview";
import { Icon, Pill, ProgressBar, RichText, StatusDot } from "../components/ui";
import { SiteHeader } from "../components/Chrome";

type MobilePane = "instructions" | "editor" | "preview";

export function Workspace() {
  const { challengeId } = useParams();
  const navigate = useNavigate();
  const { user, getDraft, saveDraft, resetDraft, recordRun, addSeconds } = useStore();

  const entry = useMemo(() => {
    if (challengeId) {
      const found = findChallenge(challengeId);
      if (found) return found;
    }
    for (const module of CURRICULUM) {
      if (!isModuleUnlocked(user?.progress, module)) continue;
      for (const [index, challenge] of module.challenges.entries()) {
        if (!isChallengeMastered(user?.progress, challenge)) return { module, challenge, index };
      }
    }
    const first = CURRICULUM[0];
    return { module: first, challenge: first.challenges[0], index: 0 };
  }, [challengeId, user?.progress]);

  const { module, challenge, index } = entry;
  const unlocked = isModuleUnlocked(user?.progress, module);

  const [files, setFiles] = useState<EditorFiles>(() => getDraft(challenge.id) ?? challenge.starter);
  const [results, setResults] = useState<TestResult[]>([]);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [mobilePane, setMobilePane] = useState<MobilePane>("editor");
  const [showSolution, setShowSolution] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const secondsRef = useRef(0);

  useEffect(() => {
    setFiles(getDraft(challenge.id) ?? challenge.starter);
    setResults([]);
    setElapsed(null);
    setShowSolution(false);
    setRunning(false);
    setMobilePane("editor");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.id]);

  useEffect(() => {
    if (!unlocked) navigate("/roadmap", { replace: true });
  }, [unlocked, navigate]);

  // Persist the working buffer shortly after typing stops.
  useEffect(() => {
    const timer = window.setTimeout(() => saveDraft(challenge.id, files), 500);
    return () => window.clearTimeout(timer);
  }, [files, challenge.id, saveDraft]);

  // Workspace time tracking, flushed every 15 seconds and on unmount.
  useEffect(() => {
    const interval = window.setInterval(() => {
      secondsRef.current += 1;
    }, 1000);
    const flush = window.setInterval(() => {
      if (secondsRef.current >= 10) {
        addSeconds(secondsRef.current);
        secondsRef.current = 0;
      }
    }, 15000);
    return () => {
      window.clearInterval(interval);
      window.clearInterval(flush);
      if (secondsRef.current > 0) addSeconds(secondsRef.current);
      secondsRef.current = 0;
    };
  }, [addSeconds]);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    const outcome = await runAssertions(files.html, files.css, challenge.assertions);
    const passed = outcome.results.filter((result) => result.passed).length;
    setResults(outcome.results);
    setElapsed(outcome.ms);
    setRunning(false);
    recordRun(challenge.id, passed, challenge.assertions.length);
    if (passed === challenge.assertions.length) {
      setShowToast(true);
      window.setTimeout(() => setShowToast(false), 4200);
    }
  }, [challenge.assertions, challenge.id, files.css, files.html, recordRun, running]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        void run();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run]);

  const reset = () => {
    resetDraft(challenge.id);
    setFiles(challenge.starter);
    setResults([]);
    setElapsed(null);
  };

  const nextChallenge = useMemo(() => {
    const flat = CURRICULUM.flatMap((item) => item.challenges.map((entryChallenge) => ({ module: item, challenge: entryChallenge })));
    const position = flat.findIndex((item) => item.challenge.id === challenge.id);
    return flat[position + 1] ?? null;
  }, [challenge.id]);

  const passedCount = results.filter((result) => result.passed).length;
  const allPassed = results.length > 0 && passedCount === challenge.assertions.length;
  const totals = moduleTotals(module);
  const progress = moduleProgress(user?.progress, module);
  const overall = CURRICULUM.findIndex((item) => item.id === module.id);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader variant="compact" />

      <div className="flex flex-wrap items-center justify-between gap-space-md bg-surface-container-lowest px-space-md py-space-sm shadow-sm">
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-space-xs text-body-sm text-on-surface-variant">
            <Link to="/roadmap" className="transition-colors hover:text-primary">
              Roadmap
            </Link>
            <Icon name="chevron_right" className="text-[16px] text-outline" />
            <span className="font-jakarta text-body-md font-semibold text-on-surface">
              Lesson {`0${module.order}`}: {module.title}
            </span>
          </div>
          <div className="hidden h-4 w-px bg-surface-variant sm:block" />
          <div className="hidden items-center gap-1 rounded-full bg-primary-fixed px-3 py-1 font-label-pill text-label-pill font-semibold uppercase text-on-primary-fixed lg:flex">
            <Icon name="flag" className="text-[14px]" />
            Challenge {index + 1} of {module.challenges.length}
          </div>
        </div>

        <div className="flex flex-1 items-center justify-between gap-space-md lg:flex-none">
          <div className="hidden w-56 items-center gap-space-sm xl:flex">
            <ProgressBar value={progress.percent} tone="gradient" />
            <span className="font-label-code-sm text-label-code-sm font-semibold text-on-surface-variant">
              {progress.percent}%
            </span>
          </div>
          <div className="flex items-center gap-space-sm">
            <button
              type="button"
              onClick={reset}
              className="flex items-center gap-1 rounded-lg bg-surface-container px-3 py-1.5 font-jakarta text-body-sm text-on-surface-variant shadow-sm transition-colors hover:bg-surface-container-high"
            >
              <Icon name="restart_alt" className="text-[16px]" />
              <span className="hidden sm:inline">Reset Code</span>
            </button>
            <button
              type="button"
              onClick={() => void run()}
              disabled={running}
              className="primary-cta flex items-center gap-1 rounded-lg px-4 py-1.5 font-jakarta text-body-sm font-semibold text-on-primary transition-all disabled:cursor-wait disabled:opacity-80"
            >
              <Icon name={running ? "hourglass_top" : "play_arrow"} className="text-[18px]" />
              {running ? "Running" : "Run Tests"}
            </button>
            <button
              type="button"
              onClick={() => navigate(nextChallenge ? `/workspace/${nextChallenge.challenge.id}` : "/dashboard")}
              className="flex items-center gap-1 rounded-lg bg-primary-fixed px-3 py-1.5 font-jakarta text-body-sm text-on-primary-fixed transition-colors hover:bg-secondary-fixed"
            >
              <span className="hidden sm:inline">{allPassed ? "Next Challenge" : "Skip"}</span>
              <Icon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-1 bg-surface-container-low px-space-md pt-space-sm lg:hidden">
        {(
          [
            { id: "instructions", label: "Instructions", icon: "assignment" },
            { id: "editor", label: "Editor", icon: "code" },
            { id: "preview", label: "Preview", icon: "desktop_windows" },
          ] as const
        ).map((pane) => (
          <button
            key={pane.id}
            type="button"
            onClick={() => setMobilePane(pane.id)}
            className={`flex flex-1 items-center justify-center gap-1 rounded-t-lg px-2 py-2 font-jakarta text-body-sm ${
              mobilePane === pane.id
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            <Icon name={pane.icon} className="text-[16px]" />
            {pane.label}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-space-md bg-surface-container-low p-space-md lg:grid-cols-12">
        {/* Directive specs */}
        <section
          className={`min-h-0 flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm lg:col-span-4 lg:flex lg:max-h-[calc(100vh-158px)] ${
            mobilePane === "instructions" ? "flex" : "hidden"
          }`}
        >
          <div className="flex items-center justify-between bg-surface-container-low px-space-lg py-space-md">
            <div className="flex items-center gap-space-sm">
              <div className="rounded-md bg-primary-container p-1 text-on-primary">
                <Icon name="assignment" className="text-[16px]" />
              </div>
              <span className="font-jakarta text-title-md font-bold tracking-tight text-primary">
                Directive Specs
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Pill tone="neutral" className="bg-surface-variant">
                {module.level}
              </Pill>
              <Pill tone="secondary">
                Step {index + 1}/{module.challenges.length}
              </Pill>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-space-lg overflow-y-auto px-space-lg py-space-lg scrollbar-thin">
            <div className="space-y-space-md rounded-xl border border-surface-variant/50 bg-surface-container-low p-space-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                  <Icon name="target" className="text-[20px] text-secondary" />
                  <h2 className="font-jakarta text-title-md font-semibold text-on-surface">Challenge Objective</h2>
                </div>
                <span className="rounded-full bg-secondary-container px-space-sm py-0.5 font-label-pill text-label-pill font-semibold uppercase text-on-secondary-container">
                  Active
                </span>
              </div>
              <p className="text-body-md leading-6 text-on-surface">{challenge.objective}</p>
              <div className="space-y-space-sm text-body-sm text-on-surface-variant">
                {challenge.bullets.map((bullet) => (
                  <div key={bullet} className="flex items-start gap-space-sm">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" />
                    <span>
                      <RichText text={bullet} />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-space-sm">
              <div className="flex items-center gap-space-xs">
                <Icon name="menu_book" className="text-[16px] text-primary" />
                <h3 className="font-jakarta text-body-md font-semibold text-on-surface">Syntax Quick-Sheet</h3>
              </div>
              <div className="grid grid-cols-1 gap-space-sm">
                {challenge.syntax.map((card) => (
                  <div key={card.code} className="rounded-lg border border-surface-variant/40 bg-surface-container-low p-space-md">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <code className="truncate font-label-code-sm font-bold text-primary">{card.code}</code>
                      <span className="shrink-0 font-label-pill text-label-pill uppercase text-outline">{card.kind}</span>
                    </div>
                    <p className="text-body-sm leading-5 text-on-surface-variant">{card.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-space-sm pt-space-xs">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label-pill text-label-pill font-semibold uppercase text-outline">
                  Live Unit Assertions
                </span>
                <span className="font-label-code-sm text-label-code-sm font-semibold text-primary">
                  {results.length > 0 ? `${passedCount} of ${challenge.assertions.length} Passed` : `${challenge.assertions.length} checks`}
                </span>
              </div>
              <div className="space-y-space-sm">
                {challenge.assertions.map((assertion, assertionIndex) => {
                  const result = results[assertionIndex];
                  const isRunning = running && !result;
                  const state = result ? (result.passed ? "passed" : "failed") : isRunning ? "running" : "pending";
                  return (
                    <div
                      key={assertion.id}
                      className={`flex items-center justify-between rounded-lg border p-space-sm px-space-md shadow-sm ${
                        state === "passed"
                          ? "border-surface-variant/40 bg-surface-container-lowest"
                          : state === "running"
                            ? "border-secondary/40 bg-primary-fixed/40"
                            : state === "failed"
                              ? "border-error/30 bg-error-container/40"
                              : "border-surface-variant/40 bg-surface-container-lowest"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-space-sm">
                        {state === "passed" ? (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
                            <Icon name="check" className="text-[14px]" />
                          </div>
                        ) : state === "running" ? (
                          <div className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                            <span className="absolute h-4 w-4 animate-ping rounded-full bg-secondary opacity-70" />
                            <span className="h-3 w-3 rounded-full bg-secondary" />
                          </div>
                        ) : state === "failed" ? (
                          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-error/10 text-error">
                            <Icon name="close" className="text-[14px]" />
                          </div>
                        ) : (
                          <div className="h-5 w-5 shrink-0 rounded-full border-2 border-dashed border-outline-variant" />
                        )}
                        <span className={`truncate text-body-sm ${state === "failed" ? "text-error" : "text-on-surface"}`}>
                          {assertion.label}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 pl-2 font-label-pill text-[10px] font-semibold uppercase ${
                          state === "passed"
                            ? "text-secondary"
                            : state === "failed"
                              ? "text-error"
                              : state === "running"
                                ? "text-primary"
                                : "text-outline"
                        }`}
                      >
                        {state === "passed" ? "Passed" : state === "failed" ? "Failed" : state === "running" ? "Running" : "Pending"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {showSolution && (
              <div className="space-y-space-sm rounded-lg border border-secondary/30 bg-secondary-fixed/30 p-space-md">
                <div className="flex items-center justify-between">
                  <span className="font-jakarta text-body-sm font-bold text-primary">Reference solution</span>
                  <Pill tone="secondary">CSS</Pill>
                </div>
                <pre className="max-h-52 overflow-auto whitespace-pre rounded-lg bg-editor-base p-space-md font-label-code-sm text-[11.5px] leading-6 text-[#c5c5d3] scrollbar-thin">
                  {challenge.solution.css.trim()}
                </pre>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-surface-container-high px-space-lg py-space-sm">
            <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
              <Icon name="schedule" className="text-[18px] text-outline" />
              <span>{module.minutes} min module</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSolution((value) => !value)}
              className="flex items-center gap-1 font-jakarta text-body-sm font-semibold text-primary transition-colors hover:text-secondary"
            >
              <Icon name={showSolution ? "visibility_off" : "visibility"} className="text-[16px]" />
              {showSolution ? "Hide solution" : "Show solution"}
            </button>
          </div>
        </section>

        {/* Editor */}
        <div
          className={`min-h-0 flex-col lg:col-span-4 lg:flex lg:max-h-[calc(100vh-158px)] ${
            mobilePane === "editor" ? "flex" : "hidden"
          }`}
        >
          <CodeEditor files={files} onChange={setFiles} onRun={() => void run()} running={running} />
        </div>

        {/* Preview + console */}
        <div
          className={`min-h-0 flex-col gap-space-md lg:col-span-4 lg:flex lg:max-h-[calc(100vh-158px)] ${
            mobilePane === "preview" ? "flex" : "hidden"
          }`}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-space-md">
            <LivePreview
              html={files.html}
              css={files.css}
              viewport={viewport}
              onViewportChange={setViewport}
              className="min-h-[300px]"
            />
            <TestConsole results={results} ms={elapsed} running={running} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-space-sm border-t border-surface-container-high bg-surface-container-lowest px-margin py-space-sm">
        <div className="flex items-center gap-space-md text-body-sm text-on-surface-variant">
          <span className="flex items-center gap-1.5">
            <StatusDot tone="success" />
            Lesson {module.order} of 5
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <Icon name="verified" className="text-[16px] text-secondary" />
            {progress.mastered}/{totals.challenges} challenges verified
          </span>
          <span className="hidden items-center gap-1.5 md:flex">
            <Icon name="bolt" className="text-[16px] text-amber-500" />
            {module.xp} XP available
          </span>
        </div>
        <div className="flex items-center gap-space-xs">
          {CURRICULUM.map((item, itemIndex) => (
            <span
              key={item.id}
              className={`h-1.5 rounded-full transition-all ${
                itemIndex <= overall ? "w-8 bg-primary" : "w-4 bg-surface-container-high"
              }`}
            />
          ))}
        </div>
      </div>

      {showToast && (
        <div className="fixed bottom-6 left-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 animate-fade-up">
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-space-md py-space-sm shadow-modal ring-1 ring-emerald-500/30">
            <div className="flex items-center gap-2">
              <Icon name="check_circle" filled className="text-[20px] text-emerald-600" />
              <div>
                <p className="font-jakarta text-body-sm font-semibold text-emerald-900">
                  Challenge complete — all assertions passed
                </p>
                <p className="text-body-sm text-emerald-800/80">Progress saved. Keep the streak alive.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowToast(false)}
              className="rounded p-1 text-emerald-800 hover:bg-emerald-500/10"
              aria-label="Dismiss"
            >
              <Icon name="close" className="text-[16px]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

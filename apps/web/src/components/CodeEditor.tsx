import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { highlight } from "../lib/highlight";
import { useStore } from "../lib/store";
import type { EditorFiles } from "../lib/types";
import { Icon, Kbd } from "./ui";

type Tab = "html" | "css" | "js";

const TAB_LANGUAGE: Record<Tab, string> = {
  html: "HTML5",
  css: "CSS3",
  js: "JavaScript (ES2022)",
};

const TAB_LABEL: Record<Tab, string> = {
  html: "HTML editor",
  css: "CSS editor",
  js: "JavaScript editor",
};

export function CodeEditor({
  files,
  onChange,
  onRun,
  running,
}: {
  files: EditorFiles;
  onChange: (files: EditorFiles) => void;
  onRun: () => void;
  running: boolean;
}) {
  const { cloudSync } = useStore();
  const [tab, setTab] = useState<Tab>(() => (files.js !== undefined ? "js" : "css"));
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [scrollTop, setScrollTop] = useState(0);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);

  const activeTab: Tab = tab === "js" && files.js === undefined ? "css" : tab;
  const code = files[activeTab] ?? "";
  const lines = useMemo(() => code.split("\n"), [code]);
  const highlighted = useMemo(() => highlight(code, activeTab), [code, activeTab]);

  const updateCursor = () => {
    const el = textareaRef.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const rows = before.split("\n");
    setCursor({ line: rows.length, column: (rows[rows.length - 1]?.length ?? 0) + 1 });
  };

  const syncScroll = () => {
    const el = textareaRef.current;
    if (!el) return;
    if (preRef.current) {
      preRef.current.scrollTop = el.scrollTop;
      preRef.current.scrollLeft = el.scrollLeft;
    }
    setScrollTop(el.scrollTop);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      onRun();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      onChange({ ...files, [activeTab]: next });
      requestAnimationFrame(() => {
        el.selectionStart = start + 2;
        el.selectionEnd = start + 2;
      });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  const tabButton = (id: Tab, label: string, icon: string, iconClass: string) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`flex items-center gap-1 rounded px-3 py-1 font-label-code-sm text-body-sm transition-all duration-150 active:scale-[0.97] ${
        activeTab === id ? "bg-editor-surface text-white shadow-sm" : "text-[#8F9DBA] hover:bg-white/5 hover:text-white"
      }`}
    >
      <Icon name={icon} className={`text-[14px] ${iconClass}`} />
      {label}
      {activeTab === id && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-sky-400" />}
    </button>
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-editor-base shadow-md">
      <div className="flex select-none items-center justify-between bg-editor-chrome px-space-md py-space-sm">
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]/80" />
          </div>
          <div className="flex items-center gap-1">
            {tabButton("html", "index.html", "html", "text-orange-400")}
            {tabButton("css", "styles.css", "css", "text-sky-400")}
            {files.js !== undefined && tabButton("js", "script.js", "code", "text-amber-300")}
          </div>
        </div>
        <div className="flex items-center gap-1 text-[#8F9DBA]">
          <button
            type="button"
            onClick={copy}
            className="rounded p-1 transition-all duration-150 hover:bg-white/10 hover:text-white active:scale-95"
            title="Copy contents"
          >
            <Icon name={copied ? "check" : "content_copy"} className={`text-[16px] ${copied ? "text-emerald-400" : ""}`} />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 select-text">
        <div className="w-10 shrink-0 overflow-hidden py-4 pr-3 text-right font-label-code-sm text-[13px] leading-7 text-[#4A5578]">
          <div style={{ transform: `translateY(-${scrollTop}px)` }}>
            {lines.map((_, index) => (
              <div key={index}>{index + 1}</div>
            ))}
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre py-4 pr-space-md font-label-code-sm text-[13px] leading-7 text-[#c5c5d3]"
          >
            <code dangerouslySetInnerHTML={{ __html: `${highlighted}\n` }} />
          </pre>
          <textarea
            ref={textareaRef}
            value={code}
            onChange={(event) => onChange({ ...files, [activeTab]: event.target.value })}
            onKeyDown={handleKeyDown}
            onKeyUp={updateCursor}
            onClick={updateCursor}
            onScroll={syncScroll}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            aria-label={TAB_LABEL[activeTab]}
            className="code-textarea absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent py-4 pr-space-md font-label-code-sm text-[13px] leading-7 text-transparent caret-sky-300 outline-none"
          />
        </div>
      </div>

      <div className="flex select-none items-center justify-between bg-[#0B0E19] px-space-md py-1.5 font-label-code-sm text-[11px] text-[#7E8B9F]">
        <div className="flex items-center gap-space-md">
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live Sync
          </span>
          <span className="hidden sm:inline">Spaces: 2</span>
          <span className="hidden sm:inline">UTF-8</span>
        </div>
        <div className="flex items-center gap-space-sm">
          <span>{TAB_LANGUAGE[activeTab]}</span>
          <span className="text-[#64748B]">
            Ln {cursor.line}, Col {cursor.column}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/5 bg-editor-surface px-space-md py-2">
        <span className="font-label-code-sm text-[11px] text-[#8F9DBA]">
          {running
            ? "Running assertions…"
            : cloudSync
              ? "Auto-saves to your account"
              : "Auto-saves to this browser"}
        </span>
        <button
          type="button"
          onClick={onRun}
          disabled={running}
          className="run-cta flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-jakarta text-body-sm font-semibold text-white transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
        >
          <Icon name={running ? "hourglass_top" : "play_arrow"} className="text-[16px]" />
          {running ? "Running" : "Run Tests"}
          <span className="ml-0.5 hidden md:inline">
            <Kbd>⌘↵</Kbd>
          </span>
        </button>
      </div>
    </section>
  );
}

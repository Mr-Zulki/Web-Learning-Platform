import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import type {
  AiQuotaSnapshot,
  AiStatusResponse,
  AiTutorMessage,
  AiTutorMode,
  EntitlementsResponse,
} from "@codecraft/shared";
import { api, ApiRequestError } from "../lib/api";
import { useAiTutorContext } from "../lib/ai-context";
import { useStore } from "../lib/store";
import { AiMessageContent, copyText } from "./AiMessageContent";
import { Icon } from "./ui";

const WELCOME_MESSAGE = "Hey! I'm your CodeCraft buddy. What are we learning today?";

interface ModeOption {
  id: AiTutorMode;
  label: string;
  quickLabel: string;
  icon: string;
  proOnly?: boolean;
  placeholder: string;
  quickPrompt: string;
}

const MODE_OPTIONS: ModeOption[] = [
  {
    id: "explain",
    label: "Explain",
    quickLabel: "Explain",
    icon: "menu_book",
    placeholder: "Ask me to explain any HTML, CSS, or JS concept…",
    quickPrompt: "Explain the concept for this lesson in a simple, beginner-friendly way.",
  },
  {
    id: "hint",
    label: "Hint",
    quickLabel: "Give me a Hint",
    icon: "lightbulb",
    placeholder: "Stuck? Ask for a gentle hint without spoilers…",
    quickPrompt: "Give me a helpful first hint without revealing the complete solution.",
  },
  {
    id: "debug",
    label: "Debug",
    quickLabel: "Debug My Code",
    icon: "bug_report",
    placeholder: "Describe the bug or failing check…",
    quickPrompt: "Look at my current code and help me spot what might be wrong.",
  },
  {
    id: "review",
    label: "Review",
    quickLabel: "Review My Code",
    icon: "rate_review",
    proOnly: true,
    placeholder: "Ask for a full code review of your solution…",
    quickPrompt: "Please review my current code for correctness, accessibility, and readability.",
  },
];

interface ChatEntry extends AiTutorMessage {
  id: string;
  mode?: AiTutorMode;
  timestamp: string;
  meta?: string;
}

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function BuddyMascot({
  className = "h-7 w-7",
  sleeping = false,
  animate = true,
}: {
  className?: string;
  sleeping?: boolean;
  animate?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Antenna */}
      <line x1="24" y1="6" x2="24" y2="12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
      <circle cx="24" cy="5.5" r="2.8" fill={sleeping ? "#cbd5e1" : "#88a9ff"} />

      {/* Ears / side pods */}
      <rect x="4" y="21" width="4.5" height="10" rx="2.25" fill="currentColor" opacity="0.85" />
      <rect x="39.5" y="21" width="4.5" height="10" rx="2.25" fill="currentColor" opacity="0.85" />

      {/* Head shell */}
      <rect
        x="8"
        y="12"
        width="32"
        height="27"
        rx="11"
        fill="currentColor"
      />

      {/* Visor */}
      <rect
        x="12.5"
        y="17.5"
        width="23"
        height="14"
        rx="6"
        fill="#131722"
      />

      {/* Eyes */}
      {sleeping ? (
        <>
          <path d="M17.5 24.5 Q20 26.5 22.5 24.5" stroke="#93c5fd" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M25.5 24.5 Q28 26.5 30.5 24.5" stroke="#93c5fd" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <g className={animate ? "cc-buddy-blink" : undefined}>
          <circle cx="19.5" cy="24" r="2.6" fill="#93c5fd" />
          <circle cx="28.5" cy="24" r="2.6" fill="#93c5fd" />
          <circle cx="20.4" cy="23.1" r="0.9" fill="#ffffff" />
          <circle cx="29.4" cy="23.1" r="0.9" fill="#ffffff" />
        </g>
      )}

      {/* Subtle smile */}
      <path
        d={sleeping ? "M21.5 34.5 L26.5 34.5" : "M20 34 Q24 36.8 28 34"}
        stroke="#131722"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function AiTutor() {
  const { signedIn, user, cloudSync } = useStore();
  const { tutorContext, openRequest, clearOpenRequest } = useAiTutorContext();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AiTutorMode>("explain");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(null);
  const [quota, setQuota] = useState<AiQuotaSnapshot | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<{
    message: string;
    code?: string;
    status?: number;
  } | null>(null);
  const [lastPayload, setLastPayload] = useState<{
    message: string;
    mode: AiTutorMode;
  } | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loadAvailability = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      if (!cloudSync) {
        setAiStatus({
          configured: false,
          provider: null,
          model: null,
          reason:
            "AI Tutor needs a cloud-authenticated session and GROQ_API_KEY configured on the API server.",
        });
        setEntitlements(null);
        setQuota(null);
        return;
      }

      const [statusResult, entResult] = await Promise.allSettled([
        api.getAiStatus(),
        api.getEntitlements(),
      ]);

      if (statusResult.status === "fulfilled") {
        setAiStatus(statusResult.value);
      } else {
        setAiStatus(null);
        setStatusError(
          statusResult.reason instanceof ApiRequestError
            ? statusResult.reason.message
            : "Could not check AI Tutor availability."
        );
      }

      if (entResult.status === "fulfilled") {
        setEntitlements(entResult.value);
        setQuota(entResult.value.aiQuota);
      }
    } finally {
      setStatusLoading(false);
    }
  }, [cloudSync]);

  useEffect(() => {
    if (!open || !signedIn) return;
    void loadAvailability();
  }, [open, signedIn, loadAvailability]);

  useEffect(() => {
    if (!openRequest || !signedIn) return;
    setOpen(true);
    if (openRequest.mode) {
      setMode(openRequest.mode);
      setSendError(null);
    }
    clearOpenRequest();
  }, [openRequest, signedIn, clearOpenRequest]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending, sendError]);

  const contextSummary = useMemo(() => {
    if (!tutorContext) return null;
    const langs: string[] = [];
    if (tutorContext.html?.trim()) langs.push("HTML");
    if (tutorContext.css?.trim()) langs.push("CSS");
    if (tutorContext.js?.trim()) langs.push("JS");
    return {
      title: tutorContext.challengeTitle ?? tutorContext.challengeId ?? "Active lesson",
      langs,
      hasError: Boolean(tutorContext.lastError),
    };
  }, [tutorContext]);

  if (!signedIn || !user) return null;

  const isPro = (entitlements?.plan ?? user.plan) === "pro";
  const activeMode = MODE_OPTIONS.find((item) => item.id === mode) ?? MODE_OPTIONS[0];
  const unavailable = !statusLoading && !statusError && aiStatus?.configured === false;
  const ready = !statusLoading && !statusError && aiStatus?.configured === true;

  const sendMessage = async (text: string, targetMode: AiTutorMode) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSendError(null);
    setLastPayload({ message: trimmed, mode: targetMode });

    const history = messages.slice(-10).map((entry) => ({
      role: entry.role,
      content: entry.content,
    }));

    const userEntry: ChatEntry = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      mode: targetMode,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userEntry]);
    setInput("");
    setSending(true);

    try {
      const payload = {
        mode: targetMode,
        message: trimmed,
        history,
        context: tutorContext ?? undefined,
      };
      const response =
        targetMode === "review" ? await api.aiReview(payload) : await api.aiChat(payload);

      setQuota(response.quota);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: response.reply,
          mode: response.mode,
          timestamp: new Date().toISOString(),
          meta: `${response.provider} · ${response.model}`,
        },
      ]);
      setLastPayload(null);
    } catch (error) {
      setMessages((prev) => prev.filter((item) => item.id !== userEntry.id));
      setInput(trimmed);
      if (error instanceof ApiRequestError) {
        setSendError({
          message: error.message,
          code: error.code,
          status: error.status,
        });
      } else {
        setSendError({
          message: "Could not reach CodeCraft Buddy. Please try again.",
        });
      }
    } finally {
      setSending(false);
    }
  };

  const handleQuickAction = (option: ModeOption) => {
    setMode(option.id);
    setSendError(null);

    if (option.proOnly && !isPro) {
      setSendError({
        status: 403,
        code: "PLAN_UPGRADE_REQUIRED",
        message: "Review My Code is a Pro feature. Upgrade to unlock full AI code reviews!",
      });
      return;
    }

    if (unavailable) {
      return;
    }

    const prompt = input.trim() || option.quickPrompt;
    void sendMessage(prompt, option.id);
  };

  const handleCopyResponse = async (entry: ChatEntry) => {
    const ok = await copyText(entry.content);
    if (!ok) return;
    setCopiedId(entry.id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === entry.id ? null : current));
    }, 1800);
  };

  const handleClearChat = () => {
    setMessages([]);
    setSendError(null);
    setLastPayload(null);
    textareaRef.current?.focus();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input, mode);
  };

  const onRetry = () => {
    if (lastPayload) {
      void sendMessage(lastPayload.message, lastPayload.mode);
    } else {
      void loadAvailability();
    }
  };

  const statusDotClass = statusError
    ? "bg-amber-400"
    : ready
      ? "bg-emerald-400"
      : "bg-slate-300 dark:bg-slate-500";

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-40 flex flex-col items-end sm:bottom-6 sm:right-6">
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="CodeCraft AI Tutor"
          className="cc-panel-in pointer-events-auto fixed inset-x-3 bottom-20 flex h-[min(76dvh,590px)] flex-col overflow-hidden rounded-3xl border border-outline-variant/60 bg-gradient-to-b from-white via-[#fcf9ff] to-[#f4effc] shadow-modal backdrop-blur-xl dark:border-[#252d4a] dark:from-[#1b2236] dark:via-[#151a2b] dark:to-[#131722] sm:static sm:inset-auto sm:mb-3 sm:h-[min(74vh,600px)] sm:w-[min(92vw,410px)]"
        >
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-[#233a87] via-[#3d52a0] to-[#5a79d1] px-4 py-3 text-white shadow-sm">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
                <BuddyMascot className="h-7 w-7 text-white" sleeping={unavailable} animate={ready} />
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#3d52a0] ${statusDotClass}`}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-jakarta text-body-sm font-bold leading-tight">
                    CodeCraft Buddy
                  </p>
                  {ready && (
                    <span
                      title={aiStatus?.model ?? "Groq"}
                      className="rounded-full bg-white/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wide text-white/90"
                    >
                      Groq
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-white/80">
                  {ready
                    ? "Ready to help you learn"
                    : statusLoading
                      ? "Connecting…"
                      : "Waiting for setup"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {quota && (
                <span
                  title="Daily AI requests remaining (resets at midnight UTC)"
                  className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-white ring-1 ring-white/15"
                >
                  {quota.remainingToday}/{quota.dailyLimit}
                </span>
              )}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  aria-label="Clear chat"
                  title="Clear chat"
                  className="rounded-xl p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <Icon name="delete_sweep" className="text-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Tutor"
                className="rounded-xl p-1.5 text-white/85 transition-colors hover:bg-white/15 hover:text-white"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
          </header>

          {/* Active coding context bar */}
          {contextSummary && (
            <div className="flex shrink-0 items-center gap-2 border-b border-outline-variant/30 bg-[#eef2ff]/80 px-4 py-1.5 text-[11px] text-[#233a87] dark:border-[#252d4a] dark:bg-[#1b2236] dark:text-[#b7c4ff]">
              <Icon name="code" className="shrink-0 text-[14px]" />
              <span className="truncate font-medium">{contextSummary.title}</span>
              <span className="ml-auto flex shrink-0 items-center gap-1">
                {contextSummary.langs.map((lang) => (
                  <span
                    key={lang}
                    className="rounded bg-white/80 px-1.5 py-0 font-mono text-[9px] font-bold text-[#3d52a0] dark:bg-[#131722] dark:text-[#93c5fd]"
                  >
                    {lang}
                  </span>
                ))}
                {contextSummary.hasError && (
                  <span
                    title="Latest failing assertion is included for debugging"
                    className="rounded bg-error-container px-1.5 py-0 font-jakarta text-[9px] font-bold text-on-error-container"
                  >
                    Fail
                  </span>
                )}
              </span>
            </div>
          )}

          {/* Mode tabs */}
          <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-outline-variant/30 bg-white/60 px-2.5 py-2 backdrop-blur-sm dark:border-[#252d4a] dark:bg-[#131722]/70 no-scrollbar">
            {MODE_OPTIONS.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMode(item.id);
                    setSendError(null);
                  }}
                  aria-pressed={active}
                  className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 font-jakarta text-[11.5px] font-semibold transition-all ${
                    active
                      ? "bg-gradient-to-r from-[#233a87] to-[#3d52a0] text-white shadow-sm"
                      : "text-on-surface-variant hover:bg-surface-container dark:text-[#c5c5d3] dark:hover:bg-[#1b2236]"
                  }`}
                >
                  <Icon name={item.icon} className="text-[14px]" />
                  {item.label}
                  {item.proOnly && !isPro && (
                    <span
                      className={`rounded px-1 py-0 text-[9px] font-bold uppercase ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-secondary-fixed text-primary dark:bg-[#252d4a] dark:text-[#93c5fd]"
                      }`}
                    >
                      Pro
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5 scrollbar-thin"
          >
            {/* Friendly Welcome Bubble */}
            <div className="cc-msg-in flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#233a87] to-[#7091e6] text-white shadow-sm">
                <BuddyMascot className="h-5 w-5" sleeping={unavailable} animate={ready} />
              </span>
              <div className="min-w-0 max-w-[88%] rounded-2xl rounded-tl-md border border-outline-variant/40 bg-white/95 px-3.5 py-2.5 text-body-sm text-on-surface shadow-sm dark:border-[#252d4a] dark:bg-[#1b2236] dark:text-[#e8ecf7]">
                <p className="leading-relaxed">{WELCOME_MESSAGE}</p>
                {messages.length === 0 && !statusLoading && !statusError && (
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    {MODE_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        disabled={sending || (unavailable && !(option.proOnly && !isPro))}
                        onClick={() => handleQuickAction(option)}
                        className="group flex items-center gap-1.5 rounded-xl border border-outline-variant/50 bg-gradient-to-br from-surface-container-low to-white px-2.5 py-2 text-left font-jakarta text-[11px] font-semibold text-primary transition-all hover:border-secondary/60 hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 dark:border-[#252d4a] dark:from-[#131722] dark:to-[#1b2236] dark:text-[#b7c4ff] dark:hover:border-[#7091e6]/60"
                      >
                        <Icon
                          name={option.icon}
                          className="shrink-0 text-[14px] text-secondary transition-transform group-hover:scale-110 dark:text-[#93c5fd]"
                        />
                        <span className="truncate">{option.quickLabel}</span>
                        {option.proOnly && !isPro && (
                          <span className="ml-auto shrink-0 rounded bg-secondary-fixed px-1 py-0 text-[8.5px] font-bold uppercase text-primary dark:bg-[#252d4a] dark:text-[#93c5fd]">
                            Pro
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {statusLoading && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-outline-variant/40 bg-white/80 px-3.5 py-2.5 text-body-sm text-on-surface-variant dark:border-[#252d4a] dark:bg-[#1b2236] dark:text-[#c5c5d3]">
                <Icon name="hourglass_top" className="text-[16px] text-secondary" />
                Checking AI Tutor availability…
              </div>
            )}

            {!statusLoading && statusError && (
              <div
                role="alert"
                className="cc-msg-in rounded-2xl border border-error/25 bg-error-container/70 p-3.5 text-body-sm text-on-error-container dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
              >
                <p className="font-jakarta font-semibold">Unable to connect</p>
                <p className="mt-1 leading-relaxed">{statusError}</p>
                <button
                  type="button"
                  onClick={() => void loadAvailability()}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 font-jakarta text-[12px] font-semibold text-primary shadow-sm transition-colors hover:bg-surface-container dark:bg-[#1b2236] dark:text-[#b7c4ff]"
                >
                  <Icon name="refresh" className="text-[15px]" />
                  Retry
                </button>
              </div>
            )}

            {unavailable && (
              <div
                role="status"
                className="cc-msg-in rounded-2xl border border-outline-variant/60 bg-gradient-to-br from-surface-container-low to-white p-3.5 text-body-sm text-on-surface-variant shadow-sm dark:border-[#252d4a] dark:from-[#1b2236] dark:to-[#131722] dark:text-[#c5c5d3]"
              >
                <div className="flex items-center gap-2 font-jakarta font-semibold text-on-surface dark:text-white">
                  <Icon name="cloud_off" className="text-[18px] text-secondary dark:text-[#93c5fd]" />
                  Groq AI isn&apos;t connected yet
                </div>
                <p className="mt-1.5 leading-relaxed">
                  {aiStatus?.reason ??
                    "Add GROQ_API_KEY on the Fastify API server to activate CodeCraft Buddy."}
                </p>
                <button
                  type="button"
                  onClick={() => void loadAvailability()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-outline-variant/50 bg-white px-3 py-1.5 font-jakarta text-[12px] font-semibold text-primary shadow-sm transition-colors hover:bg-surface-container dark:border-[#252d4a] dark:bg-[#1b2236] dark:text-[#b7c4ff]"
                >
                  <Icon name="refresh" className="text-[15px]" />
                  Check again
                </button>
              </div>
            )}

            {/* Conversation history */}
            {messages.map((entry) => {
              const isUser = entry.role === "user";
              return (
                <div
                  key={entry.id}
                  className={`cc-msg-in flex ${isUser ? "justify-end" : "items-start gap-2.5"}`}
                >
                  {!isUser && (
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#233a87] to-[#7091e6] text-white shadow-sm">
                      <BuddyMascot className="h-5 w-5" animate={false} />
                    </span>
                  )}
                  <div className={`flex max-w-[88%] flex-col ${isUser ? "items-end" : "items-start"}`}>
                    <div
                      className={`w-full rounded-2xl px-3.5 py-2.5 shadow-sm ${
                        isUser
                          ? "rounded-tr-md bg-gradient-to-br from-[#233a87] to-[#3d52a0] text-body-sm text-white"
                          : "rounded-tl-md border border-outline-variant/40 bg-white/95 text-on-surface dark:border-[#252d4a] dark:bg-[#1b2236] dark:text-[#e8ecf7]"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                          {entry.content}
                        </p>
                      ) : (
                        <AiMessageContent content={entry.content} />
                      )}
                    </div>

                    <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-outline dark:text-[#8f9dba]">
                      <time dateTime={entry.timestamp}>{formatTime(entry.timestamp)}</time>
                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => void handleCopyResponse(entry)}
                          aria-label="Copy response"
                          className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-jakarta font-semibold transition-colors hover:bg-surface-container hover:text-primary dark:hover:bg-[#1b2236] dark:hover:text-[#93c5fd]"
                        >
                          <Icon
                            name={copiedId === entry.id ? "check" : "content_copy"}
                            className="text-[11px]"
                          />
                          {copiedId === entry.id ? "Copied" : "Copy"}
                        </button>
                      )}
                      {entry.meta && (
                        <span className="hidden truncate font-mono sm:inline">{entry.meta}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {sending && (
              <div
                aria-live="polite"
                aria-label="CodeCraft Buddy is typing"
                className="cc-msg-in flex items-start gap-2.5"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#233a87] to-[#7091e6] text-white shadow-sm">
                  <BuddyMascot className="h-5 w-5" animate={false} />
                </span>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-outline-variant/40 bg-white/95 px-4 py-3 shadow-sm dark:border-[#252d4a] dark:bg-[#1b2236]">
                  <span
                    className="cc-typing-dot h-2 w-2 rounded-full bg-secondary dark:bg-[#93c5fd]"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="cc-typing-dot h-2 w-2 rounded-full bg-secondary dark:bg-[#93c5fd]"
                    style={{ animationDelay: "160ms" }}
                  />
                  <span
                    className="cc-typing-dot h-2 w-2 rounded-full bg-secondary dark:bg-[#93c5fd]"
                    style={{ animationDelay: "320ms" }}
                  />
                </div>
              </div>
            )}

            {/* Error state */}
            {sendError && (
              <div
                role="alert"
                className="cc-msg-in rounded-2xl border border-error/25 bg-error-container/70 p-3 text-body-sm text-on-error-container dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
              >
                <p className="leading-relaxed">{sendError.message}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {sendError.status === 403 && sendError.code === "PLAN_UPGRADE_REQUIRED" ? (
                    <Link
                      to="/pricing"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1 font-jakarta text-[12px] font-semibold text-white transition-opacity hover:opacity-95"
                    >
                      <Icon name="workspace_premium" className="text-[14px]" />
                      View plans
                    </Link>
                  ) : sendError.status === 401 ? (
                    <Link
                      to="/auth"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1 font-jakarta text-[12px] font-semibold text-white"
                    >
                      Sign in
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1 font-jakarta text-[12px] font-semibold text-primary shadow-sm transition-colors hover:bg-surface-container dark:bg-[#1b2236] dark:text-[#b7c4ff]"
                    >
                      <Icon name="refresh" className="text-[14px]" />
                      Retry
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={onSubmit}
            className="shrink-0 border-t border-outline-variant/30 bg-white/85 p-3 backdrop-blur-md dark:border-[#252d4a] dark:bg-[#131722]/90"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={1}
                maxLength={4000}
                disabled={sending || statusLoading || unavailable}
                placeholder={unavailable ? "Add GROQ_API_KEY to chat" : activeMode.placeholder}
                aria-label="Message AI Tutor"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage(input, mode);
                  }
                }}
                className="min-h-[42px] max-h-28 flex-1 resize-none rounded-2xl border border-outline-variant/60 bg-white px-3.5 py-2.5 text-body-sm text-on-surface placeholder:text-outline focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:bg-surface-container-low disabled:opacity-70 dark:border-[#252d4a] dark:bg-[#1b2236] dark:text-[#e8ecf7] dark:placeholder:text-[#7c87a6]"
              />
              <button
                type="submit"
                disabled={sending || statusLoading || unavailable || input.trim().length === 0}
                aria-label="Send message to AI Tutor"
                className="primary-cta flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-2xl text-white transition-all active:scale-95 disabled:opacity-50"
              >
                <Icon name="send" className="text-[18px]" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-outline dark:text-[#7c87a6]">
              <span>
                {activeMode.proOnly && !isPro
                  ? "Review My Code requires Pro"
                  : "Enter to send · Shift+Enter for new line"}
              </span>
              {ready && (
                <span className="font-medium text-secondary dark:text-[#93c5fd]">
                  Powered by Groq
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Floating circular launcher */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Close AI Tutor" : "Open AI Tutor"}
        title={open ? "Close CodeCraft Buddy" : "Ask CodeCraft Buddy"}
        className="pointer-events-auto relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#7091e6] via-[#3d52a0] to-[#233a87] text-white shadow-cta ring-2 ring-white/70 transition-all duration-200 hover:scale-105 hover:shadow-metallic-hover active:scale-95 dark:ring-[#252d4a]"
      >
        {open ? (
          <Icon name="close" className="text-[24px]" />
        ) : (
          <span className="cc-buddy-float flex items-center justify-center">
            <BuddyMascot className="h-9 w-9 text-white" animate />
          </span>
        )}
        {!open && (
          <span
            aria-hidden="true"
            className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center"
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#88a9ff] opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#88a9ff] ring-2 ring-white dark:ring-[#131722]" />
          </span>
        )}
      </button>
    </div>
  );
}

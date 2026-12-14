import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import type { LessonModule } from "../lib/types";
import { getBadgeForModule } from "../lib/badges";
import { useSoundPreference } from "../lib/sound";
import { Icon, Pill } from "./ui";

const CONFETTI_PIECES = [
  { left: "10%", color: "#7091e6", drift: "-18px", rot: "-220deg", delay: "40ms", duration: "2.1s" },
  { left: "18%", color: "#10b981", drift: "22px", rot: "260deg", delay: "120ms", duration: "2.3s" },
  { left: "26%", color: "#f59e0b", drift: "-28px", rot: "-190deg", delay: "80ms", duration: "2.0s" },
  { left: "34%", color: "#3d52a0", drift: "16px", rot: "210deg", delay: "200ms", duration: "2.4s" },
  { left: "44%", color: "#88a9ff", drift: "-14px", rot: "280deg", delay: "60ms", duration: "2.2s" },
  { left: "54%", color: "#34d399", drift: "26px", rot: "-250deg", delay: "150ms", duration: "2.1s" },
  { left: "64%", color: "#fbbf24", drift: "-20px", rot: "230deg", delay: "90ms", duration: "2.35s" },
  { left: "72%", color: "#7091e6", drift: "18px", rot: "-200deg", delay: "180ms", duration: "2.05s" },
  { left: "82%", color: "#10b981", drift: "-24px", rot: "240deg", delay: "110ms", duration: "2.25s" },
  { left: "90%", color: "#385bac", drift: "14px", rot: "-260deg", delay: "50ms", duration: "2.15s" },
  { left: "22%", color: "#dce1ff", drift: "28px", rot: "190deg", delay: "260ms", duration: "2.4s" },
  { left: "78%", color: "#f59e0b", drift: "-26px", rot: "-210deg", delay: "240ms", duration: "2.3s" },
] as const;

export function BadgeCelebrationModal({
  module,
  hasNextChallenge,
  onContinue,
  onDismiss,
}: {
  module: LessonModule;
  hasNextChallenge: boolean;
  onContinue: () => void;
  onDismiss: () => void;
}) {
  const badge = getBadgeForModule(module.id);
  const [soundEnabled, toggleSound] = useSoundPreference();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const continueRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    continueRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onDismiss();
        return;
      }

      if (event.key === "Tab" && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onDismiss]);

  const moduleOrderLabel = String(module.order).padStart(2, "0");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-space-md backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-celebration-title"
      onClick={onDismiss}
    >
      <div
        ref={modalRef}
        className="cc-modal-in relative w-full max-w-md overflow-hidden rounded-2xl bg-surface-container-lowest p-space-xl text-center shadow-modal"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Subtle top ambient gradient */}
        <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-secondary-fixed/50 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary-fixed/60 blur-3xl" />

        {/* Subtle lightweight confetti */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden" aria-hidden="true">
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="cc-confetti absolute top-2 h-2.5 w-1.5 rounded-full"
              style={
                {
                  left: piece.left,
                  backgroundColor: piece.color,
                  "--cc-drift": piece.drift,
                  "--cc-rot": piece.rot,
                  "--cc-delay": piece.delay,
                  "--cc-duration": piece.duration,
                } as CSSProperties
              }
            />
          ))}
        </div>

        {/* Top controls: sound toggle & close */}
        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => toggleSound()}
            aria-label={soundEnabled ? "Turn celebration sound off" : "Turn celebration sound on"}
            aria-pressed={soundEnabled}
            className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 font-jakarta text-body-sm text-on-surface-variant transition-all duration-150 hover:bg-surface-container-high active:scale-[0.98]"
          >
            <Icon name={soundEnabled ? "volume_up" : "volume_off"} className="text-[16px]" />
            <span>{soundEnabled ? "Sound on" : "Sound off"}</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close celebration"
            className="rounded-lg p-1.5 text-outline transition-colors hover:bg-surface-container hover:text-on-surface active:scale-[0.96]"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>

        {/* Animated badge medallion with sparkles */}
        <div className="relative z-10 mx-auto mt-space-md flex h-28 w-28 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full bg-secondary-fixed/70 animate-pulse-ring"
          />
          <span
            aria-hidden="true"
            className="cc-sparkle absolute -left-1 top-3 text-amber-400"
            style={{ animationDelay: "0ms" }}
          >
            <Icon name="auto_awesome" filled className="text-[18px]" />
          </span>
          <span
            aria-hidden="true"
            className="cc-sparkle absolute -right-1 top-4 text-secondary"
            style={{ animationDelay: "350ms" }}
          >
            <Icon name="auto_awesome" filled className="text-[20px]" />
          </span>
          <span
            aria-hidden="true"
            className="cc-sparkle absolute bottom-2 right-1 text-emerald-500"
            style={{ animationDelay: "700ms" }}
          >
            <Icon name="star" filled className="text-[15px]" />
          </span>
          <div className="cc-badge-pop cc-badge-shine relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-secondary text-on-primary shadow-cta">
            <Icon name={badge.icon} className="text-[40px]" />
          </div>
        </div>

        <div className="relative z-10 mt-space-md flex flex-col items-center">
          <Pill tone="secondary">
            <Icon name="verified" className="text-[14px]" /> Badge Unlocked!
          </Pill>
          <h2
            id="badge-celebration-title"
            className="mt-space-sm font-jakarta text-headline-md font-bold text-on-surface"
          >
            Chapter Completed!
          </h2>
          <p className="mt-1 text-body-md text-on-surface-variant">
            You completed <span className="font-semibold text-on-surface">Lesson {moduleOrderLabel}: {module.title}</span> and earned the{" "}
            <span className="font-semibold text-primary">{badge.name}</span> achievement.
          </p>

          <div className="mt-space-md inline-flex items-center gap-space-md rounded-xl bg-surface-container-low px-space-md py-space-sm text-body-sm">
            <span className="flex items-center gap-1 font-semibold text-primary">
              <Icon name="military_tech" className="text-[18px] text-secondary" />
              {badge.name}
            </span>
            <span className="h-3.5 w-px bg-outline-variant/60" />
            <span className="flex items-center gap-1 font-semibold text-amber-600">
              <Icon name="bolt" filled className="text-[16px] text-amber-500" />+{module.xp} XP
            </span>
          </div>
        </div>

        <div className="relative z-10 mt-space-lg flex flex-col gap-space-sm sm:flex-row">
          <button
            ref={continueRef}
            type="button"
            onClick={onContinue}
            className="primary-cta flex flex-1 items-center justify-center gap-2 rounded-lg px-space-lg py-2.5 font-jakarta text-body-md font-semibold text-on-primary transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <span>{hasNextChallenge ? "Continue Learning" : "Back to Dashboard"}</span>
            <Icon name="arrow_forward" className="text-[18px]" />
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg border border-outline-variant/70 bg-surface-container-low px-space-md py-2.5 font-jakarta text-body-sm font-semibold text-on-surface-variant transition-all duration-150 hover:bg-surface-container active:scale-[0.98]"
          >
            Stay here
          </button>
        </div>
      </div>
    </div>
  );
}

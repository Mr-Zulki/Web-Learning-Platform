import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { Icon } from "../ui";

export interface InlineErrorCardProps {
  message?: string;
  onRetry?: () => void;
  className?: string;
}

/**
 * Compact inline error card with a retry action so failed data requests never
 * leave users stuck on an endless skeleton.
 */
export function InlineErrorCard({
  message = "We couldn't load this section right now. Please try again.",
  onRetry,
  className = "",
}: InlineErrorCardProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-start justify-between gap-space-sm rounded-xl border border-error/20 bg-error-container/40 p-space-md text-on-error-container sm:flex-row sm:items-center ${className}`}
    >
      <div className="flex items-start gap-space-sm">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-error-container text-error">
          <Icon name="error" className="text-[18px]" />
        </span>
        <div>
          <p className="font-jakarta text-body-sm font-semibold text-on-surface">
            Unable to load data
          </p>
          <p className="text-body-sm text-on-surface-variant">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-surface-container-lowest px-space-md py-1.5 font-jakarta text-body-sm font-semibold text-primary shadow-sm ring-1 ring-outline-variant/40 transition-all hover:bg-surface-container-high active:scale-[0.98]"
        >
          <Icon name="refresh" className="text-[16px]" />
          Retry
        </button>
      )}
    </div>
  );
}

export interface EmptyStateCardProps {
  icon?: string;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

/**
 * Soft empty-state card with a gently floating icon (paused off-screen and
 * static under prefers-reduced-motion).
 */
export function EmptyStateCard({
  icon = "inbox",
  title,
  description,
  action,
  className = "",
}: EmptyStateCardProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: false, amount: "some" });

  return (
    <div
      ref={ref}
      className={`flex flex-col items-center justify-center rounded-xl bg-surface-container-low px-space-lg py-space-xl text-center ${className}`}
    >
      <motion.span
        aria-hidden="true"
        className="mb-space-sm flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-container-lowest text-secondary shadow-sm ring-1 ring-outline-variant/30"
        animate={!prefersReduced && inView ? { y: [0, -6, 0] } : undefined}
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Icon name={icon} className="text-[24px]" />
      </motion.span>
      <p className="font-jakarta text-title-md font-semibold text-on-surface">{title}</p>
      <p className="mt-1 max-w-sm text-body-sm text-on-surface-variant">{description}</p>
      {action && <div className="mt-space-md">{action}</div>}
    </div>
  );
}

export interface SkeletonCrossfadeProps {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  /** Unique key suffix if multiple crossfades live nearby. */
  crossfadeKey?: string;
  className?: string;
}

/**
 * Crossfades cleanly between a skeleton placeholder and real content with
 * opacity 0 over 0.25s so there is zero abrupt jump.
 */
export function SkeletonCrossfade({
  loading,
  skeleton,
  children,
  crossfadeKey = "content",
  className = "",
}: SkeletonCrossfadeProps) {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <motion.div
          key={`${crossfadeKey}-skeleton`}
          initial={prefersReduced ? false : { opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.25, ease: "easeOut" }}
          className={className}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key={`${crossfadeKey}-ready`}
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.25, ease: "easeOut" }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface UseSkeletonGateOptions {
  /** True while the underlying async request is active. */
  loading: boolean;
  /** True if data is already available (e.g. from cache), skipping the skeleton entirely. */
  hasData: boolean;
  /** Minimum ms to keep a shown skeleton visible so it never flashes (default 300ms). */
  minDisplayMs?: number;
  /** Hard timeout in ms before flipping timedOut to true (default 8000ms). */
  timeoutMs?: number;
}

/**
 * Coordinates skeleton visibility:
 * - Skips skeleton completely when `hasData` is already true (cached revisits).
 * - Holds a displayed skeleton for at least `minDisplayMs` (default 300ms) to avoid flashes.
 * - Times out after `timeoutMs` (default 8000ms) so a stuck request surfaces an error card.
 */
export function useSkeletonGate({
  loading,
  hasData,
  minDisplayMs = 300,
  timeoutMs = 8000,
}: UseSkeletonGateOptions): { showSkeleton: boolean; timedOut: boolean } {
  const [holdSkeleton, setHoldSkeleton] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const shownAtRef = useRef<number | null>(null);
  const minTimerRef = useRef<number | null>(null);
  const timeoutTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimers = () => {
      if (minTimerRef.current !== null) {
        window.clearTimeout(minTimerRef.current);
        minTimerRef.current = null;
      }
      if (timeoutTimerRef.current !== null) {
        window.clearTimeout(timeoutTimerRef.current);
        timeoutTimerRef.current = null;
      }
    };

    if (loading && !hasData) {
      setTimedOut(false);
      if (shownAtRef.current === null) {
        shownAtRef.current = Date.now();
      }
      setHoldSkeleton(true);

      timeoutTimerRef.current = window.setTimeout(() => {
        setTimedOut(true);
        setHoldSkeleton(false);
        shownAtRef.current = null;
      }, timeoutMs);

      return clearTimers;
    }

    if (timeoutTimerRef.current !== null) {
      window.clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }

    if (hasData) {
      setTimedOut(false);
    }

    if (shownAtRef.current !== null) {
      const elapsed = Date.now() - shownAtRef.current;
      const remaining = Math.max(0, minDisplayMs - elapsed);
      if (remaining > 0) {
        minTimerRef.current = window.setTimeout(() => {
          setHoldSkeleton(false);
          shownAtRef.current = null;
          minTimerRef.current = null;
        }, remaining);
        return clearTimers;
      }
      shownAtRef.current = null;
    }

    setHoldSkeleton(false);
    return clearTimers;
  }, [loading, hasData, minDisplayMs, timeoutMs]);

  const showSkeleton = !timedOut && !hasData && (loading || holdSkeleton);
  return { showSkeleton, timedOut };
}

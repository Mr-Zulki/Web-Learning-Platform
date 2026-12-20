import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

export interface AnimatedProgressBarProps {
  value: number;
  className?: string;
  tone?: "primary" | "secondary" | "gradient";
  height?: string;
  /** Show a faint moving highlight stripe when in progress (0 < value < 100). */
  shimmer?: boolean;
  delay?: number;
}

/**
 * Progress bar that animates its width from 0 to `value` over 1s (ease-out)
 * when scrolled into view. In-progress bars optionally show a subtle moving
 * highlight stripe that pauses when off-screen and disables under reduced motion.
 */
export function AnimatedProgressBar({
  value,
  className = "",
  tone = "primary",
  height = "h-1.5",
  shimmer = false,
  delay = 0,
}: AnimatedProgressBarProps) {
  const prefersReduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const entered = useInView(trackRef, { once: true, amount: "some" });
  const visibleNow = useInView(trackRef, { once: false, amount: "some" });

  const clamped = Math.min(100, Math.max(0, value));
  const fill =
    tone === "gradient"
      ? "bg-gradient-to-r from-secondary-container via-secondary to-primary"
      : tone === "secondary"
        ? "bg-secondary"
        : "bg-primary";

  const showStripe = shimmer && !prefersReduced && clamped > 0 && clamped < 100;

  return (
    <div
      ref={trackRef}
      className={`${height} w-full overflow-hidden rounded-full bg-surface-container-high ${className}`}
    >
      <motion.div
        className={`relative h-full overflow-hidden rounded-full ${fill}`}
        initial={prefersReduced ? false : { width: "0%" }}
        animate={{ width: prefersReduced || entered ? `${clamped}%` : "0%" }}
        transition={prefersReduced ? { duration: 0 } : { duration: 1, ease: "easeOut", delay }}
      >
        {showStripe && (
          <span
            aria-hidden="true"
            data-in-view={visibleNow ? "true" : "false"}
            className="cc-bar-shimmer pointer-events-none absolute inset-0"
          />
        )}
      </motion.div>
    </div>
  );
}

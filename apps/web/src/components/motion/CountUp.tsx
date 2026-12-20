import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

export interface CountUpProps {
  /** Target numeric value. */
  value: number;
  /** Formatting options. */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Add thousands separators when true (default true). */
  formatCommas?: boolean;
  /** Duration in seconds (default 1.4). */
  duration?: number;
  className?: string;
  /** Fired once the count reaches its target value. */
  onComplete?: () => void;
}

function formatNumber(n: number, decimals: number, formatCommas: boolean): string {
  const fixed = n.toFixed(decimals);
  if (!formatCommas) return fixed;
  const [intPart, fracPart] = fixed.split(".");
  const withCommas = Number(intPart).toLocaleString("en-US");
  return fracPart !== undefined ? `${withCommas}.${fracPart}` : withCommas;
}

/**
 * Counts up smoothly when scrolled into view using Framer Motion's `animate`.
 * Resolves instantly to the final value when prefers-reduced-motion is enabled.
 */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  formatCommas = true,
  duration = 1.35,
  className = "",
  onComplete,
}: CountUpProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const [display, setDisplay] = useState<string>(() =>
    prefersReduced ? formatNumber(value, decimals, formatCommas) : formatNumber(0, decimals, formatCommas),
  );
  const completedRef = useRef(false);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(formatNumber(value, decimals, formatCommas));
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.();
      }
      return;
    }

    if (!inView || completedRef.current) return;

    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplay(formatNumber(latest, decimals, formatCommas));
      },
      onComplete: () => {
        setDisplay(formatNumber(value, decimals, formatCommas));
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete?.();
        }
      },
    });

    return () => controls.stop();
  }, [inView, value, decimals, formatCommas, duration, prefersReduced, onComplete]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

export interface PulseDotProps {
  className?: string;
  sizeClass?: string;
  colorClass?: string;
}

/**
 * Slowly pulsing status indicator dot (2s infinite loop) that pauses when
 * scrolled off-screen and stays static under prefers-reduced-motion.
 */
export function PulseDot({
  className = "",
  sizeClass = "h-2 w-2",
  colorClass = "bg-secondary",
}: PulseDotProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: false, amount: "some" });
  const active = !prefersReduced && inView;

  return (
    <span ref={ref} className={`relative inline-flex items-center justify-center ${sizeClass} ${className}`}>
      {active && (
        <motion.span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full ${colorClass}`}
          animate={{ scale: [1, 1.9], opacity: [0.65, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <span className={`relative inline-block rounded-full ${sizeClass} ${colorClass}`} />
    </span>
  );
}

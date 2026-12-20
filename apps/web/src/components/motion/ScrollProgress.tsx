import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

export interface ScrollProgressProps {
  className?: string;
}

/**
 * Thin gradient scroll progress bar pinned to the top edge of the viewport,
 * smoothed with a Framer Motion spring.
 */
export function ScrollProgress({ className = "" }: ScrollProgressProps) {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden ${className}`}
    >
      <motion.div
        className="h-full w-full origin-left bg-gradient-to-r from-primary via-indigo-500 to-violet-500"
        style={{ scaleX: prefersReduced ? scrollYProgress : scaleX }}
      />
    </div>
  );
}

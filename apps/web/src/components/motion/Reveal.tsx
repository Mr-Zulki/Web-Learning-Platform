import { useState } from "react";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type RevealVariant = "up" | "pop" | "scale" | "left" | "right" | "badge" | "fade";

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getInitial(variant: RevealVariant) {
  switch (variant) {
    case "pop":
      return { opacity: 0, y: 26, scale: 0.94 };
    case "scale":
      return { opacity: 0, y: 22, scale: 0.95 };
    case "left":
      return { opacity: 0, x: -28, y: 12 };
    case "right":
      return { opacity: 0, x: 28, y: 12 };
    case "badge":
      return { opacity: 0, y: 16, scale: 0.9 };
    case "fade":
      return { opacity: 0 };
    case "up":
    default:
      return { opacity: 0, y: 24 };
  }
}

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Delay in seconds (values > 10 are treated as ms for compatibility). */
  delay?: number;
  duration?: number;
  variant?: RevealVariant;
  /** Trigger on mount (above-the-fold) or when scrolled into view (default). */
  trigger?: "inView" | "mount";
  viewportAmount?: "some" | "all" | number;
  onRevealComplete?: () => void;
}

/**
 * Framer Motion one-shot reveal primitive with reduced-motion support.
 * Keeps the `cc-reveal` class and `data-visible` attribute for continuity.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  duration = 0.56,
  variant = "up",
  trigger = "inView",
  viewportAmount = "some",
  onRevealComplete,
}: RevealProps) {
  const prefersReduced = useReducedMotion();
  const [animating, setAnimating] = useState(false);
  const [visible, setVisible] = useState(() => Boolean(prefersReduced));
  const delaySec = delay > 10 ? delay / 1000 : delay;

  if (prefersReduced) {
    return (
      <div className={`cc-reveal ${className}`} data-visible="true" data-instant="true" data-variant={variant}>
        {children}
      </div>
    );
  }

  const transition =
    variant === "pop" || variant === "badge"
      ? { type: "spring" as const, stiffness: 260, damping: 24, mass: 0.85, delay: delaySec }
      : { duration, ease: EASE_OUT_EXPO, delay: delaySec };

  const target = { opacity: 1, x: 0, y: 0, scale: 1 };

  return (
    <motion.div
      className={`cc-reveal ${className}`}
      data-visible={visible ? "true" : "false"}
      data-variant={variant}
      initial={getInitial(variant)}
      {...(trigger === "mount"
        ? { animate: target }
        : {
            whileInView: target,
            viewport: { once: true, amount: viewportAmount },
          })}
      transition={transition}
      style={animating ? { willChange: "transform, opacity" } : undefined}
      onAnimationStart={() => {
        setAnimating(true);
        setVisible(true);
      }}
      onAnimationComplete={() => {
        setAnimating(false);
        setVisible(true);
        onRevealComplete?.();
      }}
    >
      {children}
    </motion.div>
  );
}

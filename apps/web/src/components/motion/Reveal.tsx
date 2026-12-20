<<<<<<< HEAD
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { TargetAndTransition, Transition, Variants } from "framer-motion";

export type RevealDirection = "up" | "down" | "left" | "right" | "scale";

export type RevealTag =
  | "div"
  | "section"
  | "article"
  | "header"
  | "footer"
  | "main"
  | "aside"
  | "span"
  | "li"
  | "ul"
  | "nav"
  | "h1"
  | "h2"
  | "h3"
  | "p";

const MOTION_TAGS = {
  div: motion.div,
  section: motion.section,
  article: motion.article,
  header: motion.header,
  footer: motion.footer,
  main: motion.main,
  aside: motion.aside,
  span: motion.span,
  li: motion.li,
  ul: motion.ul,
  nav: motion.nav,
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  p: motion.p,
} as const;

const DEFAULT_VIEWPORT = {
  once: true,
  amount: 0.2,
  margin: "0px 0px -80px 0px",
} as const;

const RevealGroupContext = createContext(false);

function buildHiddenState(
  direction: RevealDirection,
  distance: number,
  initialScale: number,
  reducedMotion: boolean,
): TargetAndTransition {
  // Under OS prefers-reduced-motion we keep the reveal as a quick opacity fade
  // with zero translation or scaling so content remains accessible without movement.
  if (reducedMotion) {
    return { opacity: 0 };
  }

  switch (direction) {
    case "down":
      return { opacity: 0, y: -distance, scale: initialScale };
    case "left":
      return { opacity: 0, x: -distance, scale: initialScale };
    case "right":
      return { opacity: 0, x: distance, scale: initialScale };
    case "scale":
      return { opacity: 0, scale: initialScale };
    case "up":
    default:
      return { opacity: 0, y: distance, scale: initialScale };
  }
}

function buildVisibleState(reducedMotion: boolean): TargetAndTransition {
  if (reducedMotion) {
    return { opacity: 1 };
  }
  return { opacity: 1, x: 0, y: 0, scale: 1 };
}

function buildTransition(
  delay: number,
  duration: number | undefined,
  reducedMotion: boolean,
): Transition {
  if (reducedMotion) {
    return { duration: 0.2, ease: "easeOut", delay };
  }

  if (duration !== undefined) {
    return {
      type: "spring",
      stiffness: 120,
      damping: 16,
      duration,
      delay,
    };
  }

  return {
    type: "spring",
    stiffness: 120,
    damping: 16,
    delay,
  };
}

export interface RevealProps {
  children: ReactNode;
  direction?: RevealDirection;
  /** Delay in seconds. */
  delay?: number;
  /** Optional spring duration override in seconds. */
  duration?: number;
  /** Travel distance in pixels (default 60). */
  distance?: number;
  /** Starting scale before popping in (default 0.92). */
  scale?: number;
  as?: RevealTag;
  className?: string;
  once?: boolean;
  /** Trigger on mount (for above-the-fold elements) or whileInView (default). */
  trigger?: "inView" | "mount";
  /** Optional viewport override (defaults to once, amount 0.2, margin -80px bottom). */
  viewport?: {
    once?: boolean;
    amount?: number | "some" | "all";
    margin?: string;
  };
=======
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
>>>>>>> 374e5cf (feat: premium motion system for landing page)
  onRevealComplete?: () => void;
}

/**
<<<<<<< HEAD
 * Strong pop-in scroll reveal powered by Framer Motion springs.
 * Uses `html.cc-js .cc-motion-reveal[data-revealed="false"]` so elements start
 * hidden on first paint when JS is enabled, yet stay visible if JS fails.
 */
export function Reveal({
  children,
  direction = "up",
  delay = 0,
  duration,
  distance = 60,
  scale = 0.92,
  as = "div",
  className = "",
  once = true,
  trigger = "inView",
  viewport,
  onRevealComplete,
}: RevealProps) {
  // Call useReducedMotion locally (App.tsx intentionally omits reducedMotion="user"
  // on MotionConfig) so reduced-motion users still receive a crisp 0.2s fade with
  // no movement instead of Framer Motion skipping the reveal entirely.
  const prefersReduced = Boolean(useReducedMotion());
  const inGroup = useContext(RevealGroupContext);
  const [revealed, setRevealed] = useState(false);
  const [animating, setAnimating] = useState(false);

  const MotionTag = MOTION_TAGS[as];
  const hidden = buildHiddenState(direction, distance, scale, prefersReduced);
  const visible = buildVisibleState(prefersReduced);
  const transition = buildTransition(delay, duration, prefersReduced);

  const resolvedViewport = {
    once: viewport?.once ?? once,
    amount: viewport?.amount ?? DEFAULT_VIEWPORT.amount,
    margin: viewport?.margin ?? DEFAULT_VIEWPORT.margin,
  };

  if (inGroup) {
    const variants: Variants = {
      hidden,
      visible: {
        ...visible,
        transition,
      },
    };

    return (
      <MotionTag
        className={`cc-motion-reveal ${className}`}
        data-revealed={revealed ? "true" : "false"}
        data-direction={direction}
        variants={variants}
        style={animating ? { willChange: "transform, opacity" } : undefined}
        onAnimationStart={() => {
          setAnimating(true);
          setRevealed(true);
        }}
        onAnimationComplete={() => {
          setAnimating(false);
          setRevealed(true);
          onRevealComplete?.();
        }}
      >
        {children}
      </MotionTag>
    );
  }

  return (
    <MotionTag
      className={`cc-motion-reveal ${className}`}
      data-revealed={revealed ? "true" : "false"}
      data-direction={direction}
      initial={hidden}
      {...(trigger === "mount"
        ? { animate: visible }
        : { whileInView: visible, viewport: resolvedViewport })}
=======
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
>>>>>>> 374e5cf (feat: premium motion system for landing page)
      transition={transition}
      style={animating ? { willChange: "transform, opacity" } : undefined}
      onAnimationStart={() => {
        setAnimating(true);
<<<<<<< HEAD
        setRevealed(true);
      }}
      onAnimationComplete={() => {
        setAnimating(false);
        setRevealed(true);
=======
        setVisible(true);
      }}
      onAnimationComplete={() => {
        setAnimating(false);
        setVisible(true);
>>>>>>> 374e5cf (feat: premium motion system for landing page)
        onRevealComplete?.();
      }}
    >
      {children}
<<<<<<< HEAD
    </MotionTag>
  );
}

export interface RevealGroupProps {
  children: ReactNode;
  className?: string;
  as?: RevealTag;
  /** Delay between each child Reveal in seconds (default 0.12). */
  staggerChildren?: number;
  /** Initial delay before the first child starts animating (default 0.05). */
  delayChildren?: number;
  once?: boolean;
  trigger?: "inView" | "mount";
  viewport?: {
    once?: boolean;
    amount?: number | "some" | "all";
    margin?: string;
  };
}

/**
 * Staggers nested `Reveal` children sequentially when scrolled into view.
 */
export function RevealGroup({
  children,
  className = "",
  as = "div",
  staggerChildren = 0.12,
  delayChildren = 0.05,
  once = true,
  trigger = "inView",
  viewport,
}: RevealGroupProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const MotionTag = MOTION_TAGS[as];

  const groupVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReduced ? 0.03 : staggerChildren,
        delayChildren: prefersReduced ? 0 : delayChildren,
      },
    },
  };

  const resolvedViewport = {
    once: viewport?.once ?? once,
    amount: viewport?.amount ?? DEFAULT_VIEWPORT.amount,
    margin: viewport?.margin ?? DEFAULT_VIEWPORT.margin,
  };

  return (
    <RevealGroupContext.Provider value={true}>
      <MotionTag
        className={className}
        variants={groupVariants}
        initial="hidden"
        {...(trigger === "mount"
          ? { animate: "visible" }
          : { whileInView: "visible", viewport: resolvedViewport })}
      >
        {children}
      </MotionTag>
    </RevealGroupContext.Provider>
=======
    </motion.div>
>>>>>>> 374e5cf (feat: premium motion system for landing page)
  );
}

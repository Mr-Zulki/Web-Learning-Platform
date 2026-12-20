import { useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

export interface TextSegment {
  text: string;
  className?: string;
}

export interface SplitTextProps {
  /** Plain text to split. Ignored when `segments` or `lines` is provided. */
  text?: string;
  /** Styled segments for inline highlights (e.g. gradient sweep phrase). */
  segments?: TextSegment[];
  /** Explicit lines to reveal line-by-line from a mask. */
  lines?: string[];
  mode?: "words" | "lines";
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  className?: string;
  wordClassName?: string;
  trigger?: "mount" | "inView";
  delay?: number;
  stagger?: number;
  onComplete?: () => void;
}

const LINE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Masked word-by-word or line-by-line text reveal using Framer Motion springs.
 * Observes visibility on the unclipped outer heading element so masked children
 * (initially translated below their overflow-hidden wrapper) always reveal reliably.
 * Resolves immediately with zero movement under prefers-reduced-motion.
 */
export function SplitText({
  text,
  segments,
  lines,
  mode = "words",
  as = "h2",
  className = "",
  wordClassName = "",
  trigger = "inView",
  delay = 0,
  stagger,
  onComplete,
}: SplitTextProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(containerRef, { once: true, amount: "some" });
  const shouldReveal = trigger === "mount" || inView;
  const [animating, setAnimating] = useState(false);

  const Tag = as;
  const resolvedLines = lines ?? (mode === "lines" && text ? text.split("\n") : null);
  const resolvedStagger = stagger ?? (resolvedLines ? 0.11 : 0.045);

  if (prefersReduced) {
    if (resolvedLines) {
      return (
        <Tag className={className}>
          {resolvedLines.map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
        </Tag>
      );
    }
    if (segments) {
      return (
        <Tag className={className}>
          {segments.map((seg, i) => (
            <span key={i} className={seg.className}>
              {seg.text}
            </span>
          ))}
        </Tag>
      );
    }
    return <Tag className={className}>{text}</Tag>;
  }

  if (resolvedLines) {
    const lastIdx = resolvedLines.length - 1;
    return (
      <div ref={containerRef}>
        <Tag className={className}>
          {resolvedLines.map((line, index) => (
            <span key={index} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <motion.span
                className="block"
                initial={{ y: "108%", opacity: 0.001 }}
                animate={shouldReveal ? { y: "0%", opacity: 1 } : { y: "108%", opacity: 0.001 }}
                transition={{
                  duration: 0.62,
                  ease: LINE_EASE,
                  delay: delay + index * resolvedStagger,
                }}
                style={animating ? { willChange: "transform, opacity" } : undefined}
                onAnimationStart={() => {
                  if (shouldReveal) setAnimating(true);
                }}
                onAnimationComplete={
                  index === lastIdx
                    ? () => {
                        setAnimating(false);
                        if (shouldReveal) onComplete?.();
                      }
                    : undefined
                }
              >
                {line}
              </motion.span>
            </span>
          ))}
        </Tag>
      </div>
    );
  }

  const tokens: Array<{ word: string; segClass?: string }> = [];
  if (segments) {
    for (const seg of segments) {
      const parts = seg.text.split(/(\s+)/).filter(Boolean);
      for (const part of parts) {
        if (/^\s+$/.test(part)) continue;
        tokens.push({ word: part, segClass: seg.className });
      }
    }
  } else if (text) {
    const parts = text.split(/\s+/).filter(Boolean);
    for (const part of parts) {
      tokens.push({ word: part });
    }
  }

  const lastIdx = tokens.length - 1;

  return (
    <div ref={containerRef}>
      <Tag className={className}>
        {tokens.map((token, index) => (
          <span
            key={`${token.word}-${index}`}
            className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em] mr-[0.26em] last:mr-0"
          >
            <motion.span
              className={`inline-block ${wordClassName} ${token.segClass ?? ""}`}
              initial={{ y: "112%", opacity: 0.001 }}
              animate={shouldReveal ? { y: "0%", opacity: 1 } : { y: "112%", opacity: 0.001 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 26,
                mass: 0.78,
                delay: delay + index * resolvedStagger,
              }}
              style={animating ? { willChange: "transform, opacity" } : undefined}
              onAnimationStart={() => {
                if (shouldReveal) setAnimating(true);
              }}
              onAnimationComplete={
                index === lastIdx
                  ? () => {
                      setAnimating(false);
                      if (shouldReveal) onComplete?.();
                    }
                  : undefined
              }
            >
              {token.word}
            </motion.span>
          </span>
        ))}
      </Tag>
    </div>
  );
}

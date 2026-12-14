import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";

export type RevealVariant = "up" | "pop" | "scale" | "left" | "right" | "badge";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.getElementById("__playwright_disable_animations__")) return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function findScrollRoot(node: HTMLElement): HTMLElement | null {
  let parent = node.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const style = window.getComputedStyle(parent);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      parent.clientHeight > 0 &&
      parent.clientHeight <= window.innerHeight &&
      parent.scrollHeight > parent.clientHeight + 24
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

/**
 * Performant one-shot reveal container supporting directional/scale variants,
 * initial-load entrance transitions, nested scroll containers, and reduced motion.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "up",
  scrollRootRef,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: RevealVariant;
  scrollRootRef?: RefObject<HTMLElement | null>;
  as?: "div" | "tr";
}) {
  const ref = useRef<HTMLDivElement & HTMLTableRowElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());
  const [instant, setInstant] = useState<boolean>(() => prefersReducedMotion());

  useLayoutEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      setInstant(true);
      setVisible(true);
      return;
    }

    const explicitRoot = scrollRootRef?.current ?? null;
    const root = explicitRoot ?? findScrollRoot(node);

    const getVisibleBottom = () => {
      const rootRect = root ? root.getBoundingClientRect() : null;
      return rootRect ? rootRect.bottom : window.innerHeight;
    };

    // Elements already in the initial viewport (or scrolled past) must be
    // immediately visible with zero flash or delay.
    if (node.getBoundingClientRect().top < getVisibleBottom() - 16) {
      setInstant(true);
      setVisible(true);
      return;
    }

    let cleanedUp = false;
    let observer: IntersectionObserver | null = null;
    const scrollTarget: HTMLElement | Window = root ?? window;

    const isAtScrollBottom = () => {
      if (root) {
        return root.scrollTop + root.clientHeight >= root.scrollHeight - 24;
      }
      const doc = document.documentElement;
      return window.scrollY + window.innerHeight >= doc.scrollHeight - 24;
    };

    const isScrolledIntoView = () => {
      const visibleBottom = getVisibleBottom();
      const viewportHeight = root ? root.clientHeight : window.innerHeight;
      const revealMargin = isAtScrollBottom() ? 4 : Math.min(64, Math.round(viewportHeight * 0.1));
      return node.getBoundingClientRect().top < visibleBottom - revealMargin;
    };

    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      observer?.disconnect();
      scrollTarget.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };

    const reveal = () => {
      setVisible(true);
      cleanup();
    };

    const onScroll = () => {
      if (isScrolledIntoView()) reveal();
    };

    try {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting || isScrolledIntoView()) {
              reveal();
              break;
            }
          }
        },
        {
          root: root ?? null,
          threshold: 0.06,
          rootMargin: "0px 0px -64px 0px",
        }
      );

      observer.observe(node);
    } catch {
      // Never leave content hidden if IntersectionObserver initialization fails
      reveal();
      return cleanup;
    }

    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return cleanup;
  }, [visible, scrollRootRef]);

  const Tag = as;
  return (
    <Tag
      ref={ref}
      data-visible={visible ? "true" : "false"}
      data-instant={instant ? "true" : "false"}
      data-variant={variant}
      className={`cc-reveal ${className}`}
      style={!instant && delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}

/**
 * Decorative subtle GPU parallax wrapper for ambient background glows/shapes.
 */
export function ParallaxLayer({
  children,
  speed = 0.12,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion()) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = node.getBoundingClientRect();
      const viewportCenter = window.innerHeight * 0.5;
      const elementCenter = rect.top + rect.height * 0.5;
      const rawOffset = (viewportCenter - elementCenter) * speed;
      const clamped = Math.max(-34, Math.min(34, rawOffset));
      node.style.transform = `translate3d(0, ${clamped.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [speed]);

  return (
    <div ref={ref} aria-hidden="true" className={`cc-parallax ${className}`}>
      {children}
    </div>
  );
}

/**
 * Hairline scroll-responsive progress indicator along the bottom edge of the
 * sticky site header on scrollable pages.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || prefersReducedMotion()) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 40) {
        bar.style.opacity = "0";
        bar.style.transform = "scaleX(0)";
        return;
      }
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.opacity = ratio > 0.005 ? "1" : "0";
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden">
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-primary via-secondary to-secondary-container opacity-0 transition-opacity duration-200"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

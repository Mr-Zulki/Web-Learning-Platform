import { useCallback, useEffect, useRef } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { useIsDesktopPointer } from "./useIsDesktopPointer";

export interface SpotlightProps {
  children: ReactNode;
  className?: string;
  /** Radial glow color for the border spotlight. */
  color?: string;
  radius?: number;
}

/**
 * Adds a cursor-tracking radial spotlight border and soft sheen inside a card.
 * Updates CSS custom properties directly inside rAF so zero React re-renders occur.
 */
export function Spotlight({
  children,
  className = "",
  color = "rgba(99, 102, 241, 0.55)",
  radius = 280,
}: SpotlightProps) {
  const prefersReduced = useReducedMotion();
  const isDesktop = useIsDesktopPointer();
  const active = isDesktop && !prefersReduced;

  const ref = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!active || !ref.current) return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--spot-x", `${(clientX - rect.left).toFixed(1)}px`);
        el.style.setProperty("--spot-y", `${(clientY - rect.top).toFixed(1)}px`);
      });
    },
    [active],
  );

  const handleMouseEnter = useCallback(() => {
    if (active && ref.current) {
      ref.current.style.setProperty("--spot-opacity", "1");
    }
  }, [active]);

  const handleMouseLeave = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ref.current) {
      ref.current.style.setProperty("--spot-opacity", "0");
    }
  }, []);

  return (
    <div
      ref={ref}
      onMouseEnter={active ? handleMouseEnter : undefined}
      onMouseMove={active ? handleMouseMove : undefined}
      onMouseLeave={active ? handleMouseLeave : undefined}
      className={`group/spot relative rounded-2xl ${className}`}
      style={
        {
          "--spot-x": "50%",
          "--spot-y": "50%",
          "--spot-opacity": "0",
          "--spot-color": color,
          "--spot-radius": `${radius}px`,
        } as CSSProperties
      }
    >
      {active && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[1.5px] z-0 rounded-[calc(1rem+1.5px)] transition-opacity duration-300"
            style={{
              opacity: "var(--spot-opacity)",
              background:
                "radial-gradient(var(--spot-radius) circle at var(--spot-x) var(--spot-y), var(--spot-color), transparent 65%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-2xl transition-opacity duration-300"
            style={{
              opacity: "var(--spot-opacity)",
              background:
                "radial-gradient(calc(var(--spot-radius) * 0.9) circle at var(--spot-x) var(--spot-y), rgba(112, 145, 230, 0.11), transparent 65%)",
            }}
          />
        </>
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

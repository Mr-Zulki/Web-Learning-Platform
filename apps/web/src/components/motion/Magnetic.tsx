import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useIsDesktopPointer } from "./useIsDesktopPointer";

export interface MagneticProps {
  children: ReactNode;
  className?: string;
  /** Maximum pull distance in pixels (default 8). */
  strength?: number;
}

/**
 * Desktop-only magnetic cursor pull wrapper with spring return and tap press-scale.
 */
export function Magnetic({ children, className = "", strength = 8 }: MagneticProps) {
  const prefersReduced = useReducedMotion();
  const isDesktop = useIsDesktopPointer();
  const active = isDesktop && !prefersReduced;

  const ref = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [hovered, setHovered] = useState(false);

  const xRaw = useMotionValue(0);
  const yRaw = useMotionValue(0);
  const x = useSpring(xRaw, { stiffness: 280, damping: 20, mass: 0.45 });
  const y = useSpring(yRaw, { stiffness: 280, damping: 20, mass: 0.45 });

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
        const relX = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2 || 1);
        const relY = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2 || 1);
        xRaw.set(Math.max(-1, Math.min(1, relX)) * strength);
        yRaw.set(Math.max(-1, Math.min(1, relY)) * strength);
      });
    },
    [active, strength, xRaw, yRaw],
  );

  const handleMouseLeave = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    xRaw.set(0);
    yRaw.set(0);
    setHovered(false);
  }, [xRaw, yRaw]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      onMouseEnter={() => active && setHovered(true)}
      onMouseMove={active ? handleMouseMove : undefined}
      onMouseLeave={active ? handleMouseLeave : undefined}
      whileTap={{ scale: 0.96 }}
      style={{
        x: active ? x : 0,
        y: active ? y : 0,
        willChange: hovered ? "transform" : "auto",
      }}
    >
      {children}
    </motion.div>
  );
}

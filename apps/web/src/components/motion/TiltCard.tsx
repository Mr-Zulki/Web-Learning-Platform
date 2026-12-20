import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useIsDesktopPointer } from "./useIsDesktopPointer";

export interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Maximum rotation angle in degrees. */
  maxTilt?: number;
  perspective?: number;
  disabled?: boolean;
}

/**
 * Desktop-only 3D pointer-driven tilt wrapper using Framer Motion springs
 * and requestAnimationFrame-throttled pointer tracking.
 */
export function TiltCard({
  children,
  className = "",
  maxTilt = 6,
  perspective = 1200,
  disabled = false,
}: TiltCardProps) {
  const prefersReduced = useReducedMotion();
  const isDesktop = useIsDesktopPointer();
  const active = isDesktop && !prefersReduced && !disabled;

  const ref = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [hovered, setHovered] = useState(false);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 220, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 220, damping: 24, mass: 0.6 });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!active) {
      rotateXRaw.set(0);
      rotateYRaw.set(0);
      setHovered(false);
    }
  }, [active, rotateXRaw, rotateYRaw]);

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
        if (rect.width === 0 || rect.height === 0) return;
        const px = (clientX - rect.left) / rect.width - 0.5;
        const py = (clientY - rect.top) / rect.height - 0.5;
        rotateXRaw.set(-py * maxTilt * 2);
        rotateYRaw.set(px * maxTilt * 2);
      });
    },
    [active, maxTilt, rotateXRaw, rotateYRaw],
  );

  const handleMouseEnter = useCallback(() => {
    if (active) setHovered(true);
  }, [active]);

  const handleMouseLeave = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    setHovered(false);
  }, [rotateXRaw, rotateYRaw]);

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div style={{ perspective }} className={className}>
      <motion.div
        ref={ref}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
          willChange: hovered ? "transform" : "auto",
        }}
        className="h-full w-full"
      >
        {children}
      </motion.div>
    </div>
  );
}

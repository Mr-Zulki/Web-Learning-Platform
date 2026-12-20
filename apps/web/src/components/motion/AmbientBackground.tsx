import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
<<<<<<< HEAD
import { motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
=======
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
>>>>>>> 374e5cf (feat: premium motion system for landing page)
import { useIsDesktopPointer, useIsMobile } from "./useIsDesktopPointer";

export interface AmbientBackgroundProps {
  /** Render the desktop-only custom glow cursor follower. */
  showCursor?: boolean;
<<<<<<< HEAD
  /** Base orb drift cycle duration in seconds (default 18). */
  driftDuration?: number;
  /** Hero preset uses gentle vertical float (y 0 -> -12px, 8s ease-in-out). */
  preset?: "drift" | "heroFloat";
=======
>>>>>>> 374e5cf (feat: premium motion system for landing page)
}

/**
 * Ambient hero/page background layer:
 * - Slow-drifting indigo & violet gradient orbs (3 on desktop, 2 lighter orbs on mobile).
 * - Mouse-based parallax on desktop fine pointers only.
 * - Subtle dotted grid that brightens near the cursor on desktop.
 * - Optional custom glow cursor on desktop fine pointers (hidden on touch/mobile).
<<<<<<< HEAD
 * Pauses off-screen and stays static when prefers-reduced-motion is enabled.
 */
export function AmbientBackground({
  showCursor = true,
  driftDuration = 18,
  preset = "drift",
}: AmbientBackgroundProps) {
=======
 * Static and calm when prefers-reduced-motion is enabled.
 */
export function AmbientBackground({ showCursor = true }: AmbientBackgroundProps) {
>>>>>>> 374e5cf (feat: premium motion system for landing page)
  const prefersReduced = useReducedMotion();
  const isDesktop = useIsDesktopPointer();
  const isMobile = useIsMobile();

  const containerRef = useRef<HTMLDivElement | null>(null);
<<<<<<< HEAD
  const inView = useInView(containerRef, { once: false, amount: "some" });
  const shouldDrift = !prefersReduced && inView;
=======
>>>>>>> 374e5cf (feat: premium motion system for landing page)
  const gridRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [cursorVisible, setCursorVisible] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const parallaxX = useSpring(mouseX, { stiffness: 45, damping: 24, mass: 1 });
  const parallaxY = useSpring(mouseY, { stiffness: 45, damping: 24, mass: 1 });
  const parallaxXAlt = useTransform(parallaxX, (v) => -v * 0.72);
  const parallaxYAlt = useTransform(parallaxY, (v) => -v * 0.72);

  const cursorX = useMotionValue(-120);
  const cursorY = useMotionValue(-120);
  const glowX = useSpring(cursorX, { stiffness: 260, damping: 28, mass: 0.4 });
  const glowY = useSpring(cursorY, { stiffness: 260, damping: 28, mass: 0.4 });

  const interactive = isDesktop && !prefersReduced;

  useEffect(() => {
    if (!interactive) {
      setCursorVisible(false);
      mouseX.set(0);
      mouseY.set(0);
      return;
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      setCursorVisible(true);
      cursorX.set(clientX);
      cursorY.set(clientY);

      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        const nx = (clientX / w - 0.5) * 2;
        const ny = (clientY / h - 0.5) * 2;
        mouseX.set(nx * 26);
        mouseY.set(ny * 20);

        const grid = gridRef.current;
        if (grid) {
          const rect = grid.getBoundingClientRect();
          grid.style.setProperty("--grid-x", `${(clientX - rect.left).toFixed(1)}px`);
          grid.style.setProperty("--grid-y", `${(clientY - rect.top).toFixed(1)}px`);
          grid.style.setProperty("--grid-opacity", "1");
        }
      });
    };

    const onPointerLeave = () => {
      setCursorVisible(false);
      if (gridRef.current) {
        gridRef.current.style.setProperty("--grid-opacity", "0");
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [interactive, cursorX, cursorY, mouseX, mouseY]);

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Subtle base dotted grid */}
        <div
          className="absolute inset-0 opacity-[0.42]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(99, 102, 241, 0.22) 1px, transparent 0)",
            backgroundSize: "26px 26px",
          }}
        />

        {/* Cursor-brightened dotted grid (desktop only) */}
        {interactive && (
          <div
            ref={gridRef}
            className="absolute inset-0 transition-opacity duration-300"
            style={
              {
                "--grid-x": "50%",
                "--grid-y": "30%",
                "--grid-opacity": "0",
                opacity: "var(--grid-opacity)",
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, rgba(79, 70, 229, 0.58) 1.3px, transparent 0)",
                backgroundSize: "26px 26px",
                WebkitMaskImage:
                  "radial-gradient(240px circle at var(--grid-x) var(--grid-y), black 0%, transparent 100%)",
                maskImage:
                  "radial-gradient(240px circle at var(--grid-x) var(--grid-y), black 0%, transparent 100%)",
              } as CSSProperties
            }
          />
        )}

        {/* Orb 1: Indigo (desktop + mobile, reduced blur on mobile) */}
        <motion.div
          className="absolute left-1/2 top-[16%]"
          style={
            interactive
              ? { x: parallaxX, y: parallaxY, translateX: "-50%", translateY: "-50%" }
              : { translateX: "-50%", translateY: "-50%" }
          }
        >
          <motion.div
            className={
              isMobile
                ? "h-[280px] w-[360px] rounded-full bg-indigo-400/20 blur-2xl"
                : "h-[480px] w-[720px] rounded-full bg-indigo-400/25 blur-[110px]"
            }
            animate={
<<<<<<< HEAD
              shouldDrift
                ? preset === "heroFloat"
                  ? { y: [0, -12, 0] }
                  : { x: [0, 28, -18, 0], y: [0, -18, 16, 0], scale: [1, 1.05, 0.97, 1] }
                : undefined
            }
            transition={{
              duration: preset === "heroFloat" ? 8 : driftDuration,
              repeat: Infinity,
              ease: "easeInOut",
            }}
=======
              prefersReduced
                ? undefined
                : { x: [0, 28, -18, 0], y: [0, -18, 16, 0], scale: [1, 1.05, 0.97, 1] }
            }
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
>>>>>>> 374e5cf (feat: premium motion system for landing page)
          />
        </motion.div>

        {/* Orb 2: Violet (desktop + mobile, reduced blur on mobile) */}
        <motion.div
          className="absolute -right-24 top-[28%]"
          style={interactive ? { x: parallaxXAlt, y: parallaxYAlt } : undefined}
        >
          <motion.div
            className={
              isMobile
                ? "h-[220px] w-[260px] rounded-full bg-violet-400/20 blur-2xl"
                : "h-[360px] w-[460px] rounded-full bg-violet-400/25 blur-[100px]"
            }
            animate={
<<<<<<< HEAD
              shouldDrift
                ? preset === "heroFloat"
                  ? { y: [0, -12, 0] }
                  : { x: [0, -24, 16, 0], y: [0, 22, -16, 0], scale: [1, 0.95, 1.06, 1] }
                : undefined
            }
            transition={{
              duration: preset === "heroFloat" ? 8 : driftDuration * 1.2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: preset === "heroFloat" ? 1.2 : 0,
            }}
=======
              prefersReduced
                ? undefined
                : { x: [0, -24, 16, 0], y: [0, 22, -16, 0], scale: [1, 0.95, 1.06, 1] }
            }
            transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
>>>>>>> 374e5cf (feat: premium motion system for landing page)
          />
        </motion.div>

        {/* Orb 3: Soft secondary indigo (desktop only — keeps mobile at 2 orbs) */}
        {!isMobile && (
          <motion.div
            className="absolute -left-20 top-[52%]"
            style={interactive ? { x: parallaxX, y: parallaxY } : undefined}
          >
            <motion.div
              className="h-[340px] w-[400px] rounded-full bg-indigo-300/25 blur-[96px]"
              animate={
<<<<<<< HEAD
                shouldDrift
                  ? preset === "heroFloat"
                    ? { y: [0, -12, 0] }
                    : { x: [0, 20, -14, 0], y: [0, -14, 22, 0] }
                  : undefined
              }
              transition={{
                duration: preset === "heroFloat" ? 8 : driftDuration * 1.38,
                repeat: Infinity,
                ease: "easeInOut",
                delay: preset === "heroFloat" ? 2.4 : 0,
              }}
=======
                prefersReduced
                  ? undefined
                  : { x: [0, 20, -14, 0], y: [0, -14, 22, 0] }
              }
              transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
>>>>>>> 374e5cf (feat: premium motion system for landing page)
            />
          </motion.div>
        )}
      </div>

      {/* Custom glow cursor (desktop fine pointer only) */}
      {showCursor && interactive && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[55] h-[220px] w-[220px] rounded-full"
          style={{
            x: glowX,
            y: glowY,
            translateX: "-50%",
            translateY: "-50%",
            opacity: cursorVisible ? 1 : 0,
            background:
              "radial-gradient(circle, rgba(99, 102, 241, 0.14) 0%, rgba(139, 92, 246, 0.08) 40%, transparent 72%)",
            transition: "opacity 200ms ease",
          }}
        />
      )}
    </>
  );
}

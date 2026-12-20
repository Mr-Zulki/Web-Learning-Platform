import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

const COLORS = ["#10b981", "#34d399", "#6ee7b7", "#6366f1", "#4f46e5", "#818cf8"];

interface Particle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  color: string;
  size: number;
  shape: "rect" | "circle";
  delay: number;
  duration: number;
}

function buildParticles(seed: number, count: number): Particle[] {
  let s = (seed + 1) * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  return Array.from({ length: count }, (_, id) => {
    const angle = -Math.PI * (0.15 + rand() * 0.7);
    const speed = 46 + rand() * 96;
    return {
      id,
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed - 18,
      rotate: (rand() > 0.5 ? 1 : -1) * (140 + rand() * 240),
      color: COLORS[id % COLORS.length],
      size: 5 + Math.round(rand() * 4),
      shape: id % 3 === 0 ? "circle" : "rect",
      delay: rand() * 0.08,
      duration: 0.9 + rand() * 0.45,
    };
  });
}

export interface ConfettiProps {
  /** Change this value to fire a fresh confetti burst. */
  burstKey: number;
  count?: number;
  className?: string;
}

/**
 * Lightweight, GPU-only green & indigo confetti burst designed to be lazy-loaded.
 * Renders nothing under prefers-reduced-motion.
 */
export default function Confetti({ burstKey, count = 24, className = "" }: ConfettiProps) {
  const prefersReduced = useReducedMotion();
  const particles = useMemo(() => buildParticles(burstKey, count), [burstKey, count]);

  if (prefersReduced || burstKey <= 0) return null;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-6 z-30 flex items-center justify-center overflow-visible ${className}`}
    >
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: [0, p.x * 0.7, p.x],
            y: [0, p.y, p.y + 72],
            scale: [0.4, 1.05, 0.75],
            rotate: [0, p.rotate * 0.6, p.rotate],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={`absolute ${p.shape === "circle" ? "rounded-full" : "rounded-[2px]"}`}
          style={{
            width: p.size,
            height: p.shape === "circle" ? p.size : Math.round(p.size * 0.55),
            backgroundColor: p.color,
            willChange: "transform, opacity",
          }}
        />
      ))}
    </div>
  );
}

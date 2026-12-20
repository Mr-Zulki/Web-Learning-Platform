import { useReducedMotion } from "framer-motion";
import { Icon } from "../ui";

export interface PageLoaderProps {
  /** Subtle label announced to assistive tech and optionally rendered below the mark. */
  label?: string;
}

/**
 * Full-page branded loader for initial route code-splitting and startup.
 * Renders the CodeCraft logo mark inside a rounded square with a slow rotating
 * conic ring and soft glow pulse. Stays calm and static under prefers-reduced-motion.
 */
export function PageLoader({ label = "Loading CodeCraft…" }: PageLoaderProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-surface"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Soft ambient glow pulse */}
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-[1.75rem] bg-secondary-container/45 blur-xl ${
            prefersReduced ? "opacity-50" : "cc-loader-glow"
          }`}
        />

        {/* Rotating conic ring wrapper */}
        <span
          aria-hidden="true"
          className={`relative flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-[1.35rem] p-[2.5px] shadow-metallic ${
            prefersReduced ? "bg-outline-variant/40" : "cc-loader-ring"
          }`}
        >
          <span className="relative z-10 flex h-full w-full items-center justify-center rounded-[1.15rem] bg-surface-container-lowest">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <Icon name="terminal" className="text-[26px]" />
            </span>
          </span>
        </span>
      </div>

      <span className="mt-space-md font-jakarta text-title-md font-bold tracking-tight text-primary">
        CodeCraft
      </span>
      <span className="mt-1 font-label-code-sm text-body-sm text-outline">{label}</span>
    </div>
  );
}

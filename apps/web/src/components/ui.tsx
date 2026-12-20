import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function Icon({
  name,
  className = "",
  filled = false,
}: {
  name: string;
  className?: string;
  filled?: boolean;
}) {
  return (
    <span aria-hidden="true" className={`material-symbols-outlined ${filled ? "is-filled" : ""} ${className}`}>
      {name}
    </span>
  );
}

type PillTone = "primary" | "secondary" | "neutral" | "success" | "warning" | "danger" | "outline";

const pillTones: Record<PillTone, string> = {
  primary: "bg-primary-fixed text-primary",
  secondary: "bg-secondary-fixed text-on-secondary-fixed",
  neutral: "bg-surface-container text-on-surface-variant",
  success: "bg-emerald-500/12 text-emerald-700",
  warning: "bg-amber-500/15 text-amber-700",
  danger: "bg-error-container text-on-error-container",
  outline: "border border-outline-variant/60 text-on-surface-variant",
};

export function Pill({
  children,
  tone = "primary",
  className = "",
}: {
  children: ReactNode;
  tone?: PillTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label-pill text-label-pill uppercase tracking-wider ${pillTones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  className = "",
  tone = "primary",
  height = "h-1.5",
}: {
  value: number;
  className?: string;
  tone?: "primary" | "secondary" | "gradient";
  height?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  const fill =
    tone === "gradient"
      ? "bg-gradient-to-r from-secondary-container via-secondary to-primary"
      : tone === "secondary"
        ? "bg-secondary"
        : "bg-primary";
  return (
    <div className={`${height} w-full overflow-hidden rounded-full bg-surface-container-high ${className}`}>
      <div
        className={`cc-bar-grow h-full rounded-full ${fill}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function InlineCode({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <code
      className={`rounded bg-surface-container px-1.5 py-0.5 font-label-code-sm text-[11.5px] font-medium text-primary ${className}`}
    >
      {children}
    </code>
  );
}

/** Renders copy where `backticked` fragments become inline code. */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(/(`[^`]+`)/g).filter((part) => part.length > 0);
  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <InlineCode key={index}>{part.slice(1, -1)}</InlineCode>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </span>
  );
}

export function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-7 w-7 rounded-md" : "h-8 w-8 rounded-lg";
  const glyph = size === "sm" ? "text-[16px]" : "text-[20px]";
  return (
    <Link to="/" className="group flex items-center gap-space-sm" aria-label="CodeCraft home">
      <span
        className={`${box} relative flex items-center justify-center bg-primary text-white shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:shadow-[0_0_20px_rgba(99,102,241,0.55)]`}
      >
        <Icon name="terminal" className={glyph} />
      </span>
      <span className="font-jakarta text-title-md font-bold tracking-tight text-primary transition-all duration-300 group-hover:drop-shadow-[0_0_10px_rgba(99,102,241,0.4)]">
        CodeCraft
      </span>
    </Link>
  );
}

export function Avatar({ name, className = "h-9 w-9" }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className={`${className} flex items-center justify-center rounded-full bg-gradient-to-br from-secondary-fixed to-primary-fixed font-jakarta text-body-sm font-bold text-on-secondary-fixed ring-2 ring-primary/15`}
    >
      {initials || "CC"}
    </span>
  );
}

export function SectionLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`font-jakarta text-label-pill font-bold uppercase tracking-[0.16em] text-secondary ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusDot({ tone = "secondary" }: { tone?: "secondary" | "success" | "warning" | "muted" }) {
  const map = {
    secondary: "bg-secondary",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    muted: "bg-outline-variant",
  } as const;
  return <span className={`inline-block h-2 w-2 rounded-full ${map[tone]}`} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-white/20 bg-white/10 px-1 py-0.5 font-mono text-[10px] leading-none text-white/90">
      {children}
    </kbd>
  );
}

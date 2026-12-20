import type { CSSProperties } from "react";

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
  /** Dark surface shimmer variant for IDE mockup frames. */
  tone?: "light" | "dark";
}

function toSize(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

/**
 * Base skeleton shimmer block.
 * Animates background-position smoothly (1.6s, linear, infinite) using existing
 * surface color tokens. Under prefers-reduced-motion it renders as a static
 * neutral block with zero shimmer.
 */
export function Skeleton({
  width,
  height,
  radius,
  className = "",
  tone = "light",
}: SkeletonProps) {
  const style: CSSProperties = {
    width: toSize(width),
    height: toSize(height),
    borderRadius: toSize(radius),
  };

  return (
    <span
      aria-hidden="true"
      className={`cc-skeleton block shrink-0 ${tone === "dark" ? "cc-skeleton-dark" : ""} ${
        radius === undefined ? "rounded-md" : ""
      } ${className}`}
      style={style}
    />
  );
}

export interface SkeletonTextProps {
  lines?: number;
  lineHeight?: number | string;
  gap?: string;
  className?: string;
  tone?: "light" | "dark";
}

/**
 * Multi-line text placeholder where the last line is 60% width.
 */
export function SkeletonText({
  lines = 3,
  lineHeight = 14,
  gap = "gap-2",
  className = "",
  tone = "light",
}: SkeletonTextProps) {
  const count = Math.max(1, lines);
  return (
    <div aria-hidden="true" className={`flex w-full flex-col ${gap} ${className}`}>
      {Array.from({ length: count }).map((_, index) => {
        const isLast = count > 1 && index === count - 1;
        return (
          <Skeleton
            key={index}
            height={lineHeight}
            width={isLast ? "60%" : "100%"}
            radius={6}
            tone={tone}
          />
        );
      })}
    </div>
  );
}

export type SkeletonCardVariant = "kpi" | "feature" | "lesson" | "testimonial" | "stat";

export interface SkeletonCardProps {
  variant?: SkeletonCardVariant;
  className?: string;
}

/**
 * Card-shaped placeholder matched to the real height, padding, and border
 * radius of KPI, feature, lesson, stat, and testimonial cards to avoid CLS.
 */
export function SkeletonCard({ variant = "kpi", className = "" }: SkeletonCardProps) {
  if (variant === "feature") {
    return (
      <div
        aria-hidden="true"
        className={`flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-xl shadow-md ${className}`}
      >
        <div className="flex flex-col">
          <Skeleton width={56} height={56} radius={12} className="mb-space-lg" />
          <Skeleton width="68%" height={26} radius={8} />
          <SkeletonText lines={3} lineHeight={14} className="mt-space-sm" />
        </div>
        <div className="mt-space-lg flex items-center gap-2 pt-space-md">
          <Skeleton width={160} height={18} radius={6} />
        </div>
      </div>
    );
  }

  if (variant === "lesson") {
    return (
      <div
        aria-hidden="true"
        className={`flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm ${className}`}
      >
        <div>
          <div className="mb-space-md flex items-center justify-between">
            <Skeleton width={82} height={26} radius={6} />
            <Skeleton width={64} height={14} radius={4} />
          </div>
          <Skeleton width="78%" height={22} radius={6} />
          <SkeletonText lines={2} lineHeight={13} className="mt-space-xs" />
          <div className="mt-space-md flex flex-wrap gap-1.5">
            <Skeleton width={52} height={20} radius={4} />
            <Skeleton width={68} height={20} radius={4} />
            <Skeleton width={46} height={20} radius={4} />
          </div>
        </div>
        <div className="mt-space-lg flex items-center justify-between pt-space-sm">
          <Skeleton width={118} height={14} radius={4} />
          <Skeleton width={92} height={18} radius={6} />
        </div>
      </div>
    );
  }

  if (variant === "testimonial") {
    return (
      <div
        aria-hidden="true"
        className={`flex h-full flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-xl shadow-md ${className}`}
      >
        <div>
          <div className="mb-space-md flex gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} width={18} height={18} radius={4} />
            ))}
          </div>
          <SkeletonText lines={4} lineHeight={14} />
        </div>
        <div className="mt-space-lg flex items-center gap-space-md pt-space-md">
          <Skeleton width={48} height={48} radius={9999} />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton width="55%" height={16} radius={6} />
            <Skeleton width="72%" height={12} radius={4} />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "stat") {
    return (
      <div aria-hidden="true" className={`flex items-center gap-2 ${className}`}>
        <Skeleton width={20} height={20} radius={9999} />
        <Skeleton width={64} height={22} radius={6} />
        <Skeleton width={108} height={14} radius={4} />
      </div>
    );
  }

  // Default: Dashboard KPI tile
  return (
    <div
      aria-hidden="true"
      className={`flex h-full flex-col justify-between rounded-xl bg-surface-container-lowest p-space-xl shadow-metallic ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton width="58%" height={12} radius={4} />
          <Skeleton width="52%" height={34} radius={8} className="mt-1" />
        </div>
        <Skeleton width={44} height={44} radius={12} />
      </div>
      <div className="mt-space-lg flex items-center justify-between rounded-lg bg-surface-container-low p-space-sm">
        <Skeleton width="44%" height={13} radius={4} />
        <Skeleton width="34%" height={13} radius={4} />
      </div>
    </div>
  );
}

export interface SkeletonTimelineNodeProps {
  index?: number;
  className?: string;
}

/**
 * Placeholder matching a Roadmap timeline milestone node and card.
 */
export function SkeletonTimelineNode({ index = 0, className = "" }: SkeletonTimelineNodeProps) {
  const isHighlighted = index === 1;
  return (
    <div
      aria-hidden="true"
      className={`relative pl-8 md:pl-12 ${className}`}
      data-side={index % 2 === 0 ? "left" : "right"}
    >
      <span
        className={`absolute left-0 top-5 flex h-4 w-4 items-center justify-center rounded-full md:h-8 md:w-8 ${
          isHighlighted ? "bg-primary/20" : "bg-surface-container-high"
        }`}
      >
        <Skeleton width="100%" height="100%" radius={9999} />
      </span>

      <div
        className={`rounded-xl p-space-lg ${
          isHighlighted
            ? "bg-surface-container-lowest shadow-metallic ring-1 ring-outline-variant/25"
            : "bg-surface-container-lowest shadow-sm"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton width={150} height={12} radius={4} />
          <Skeleton width={92} height={22} radius={9999} />
        </div>

        <Skeleton width="62%" height={24} radius={6} className="mt-3" />
        <SkeletonText lines={2} lineHeight={13} className="mt-2 max-w-xl" />

        <div className="mt-space-md flex flex-wrap items-center gap-x-space-md gap-y-2">
          <Skeleton width={96} height={14} radius={4} />
          <Skeleton width={148} height={14} radius={4} />
          <Skeleton width={64} height={14} radius={4} />
        </div>

        <div className="mt-space-md flex items-center justify-between gap-space-sm">
          <Skeleton width={180} height={36} radius={8} />
          {index === 0 && <Skeleton width={116} height={22} radius={9999} />}
        </div>
      </div>
    </div>
  );
}

export interface SkeletonRowProps {
  variant?: "table" | "list";
  className?: string;
}

/**
 * Placeholder matching a Dashboard Curriculum table row or compact list row.
 */
export function SkeletonRow({ variant = "table", className = "" }: SkeletonRowProps) {
  if (variant === "list") {
    return (
      <div
        aria-hidden="true"
        className={`flex items-center justify-between gap-3 rounded-lg bg-surface-container-low p-2.5 ${className}`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Skeleton width={28} height={28} radius={8} />
          <Skeleton width="65%" height={14} radius={4} />
        </div>
        <Skeleton width={56} height={14} radius={4} />
      </div>
    );
  }

  return (
    <tr aria-hidden="true" className={`border-b border-surface-container-high/50 last:border-b-0 ${className}`}>
      <td className="px-space-lg py-space-lg">
        <div className="flex items-center gap-space-md">
          <Skeleton width={36} height={36} radius={8} />
          <div className="flex min-w-0 flex-col gap-2">
            <Skeleton width={156} height={16} radius={5} />
            <Skeleton width={210} height={12} radius={4} />
          </div>
        </div>
      </td>
      <td className="px-space-md py-space-lg">
        <Skeleton width={92} height={24} radius={9999} />
      </td>
      <td className="px-space-md py-space-lg">
        <div className="flex items-center gap-space-sm">
          <Skeleton width={34} height={16} radius={4} />
          <Skeleton width={80} height={8} radius={9999} />
        </div>
      </td>
      <td className="px-space-md py-space-lg">
        <Skeleton width={48} height={15} radius={4} />
      </td>
      <td className="px-space-md py-space-lg">
        <Skeleton width={104} height={14} radius={4} />
      </td>
      <td className="px-space-lg py-space-lg text-right">
        <div className="flex justify-end">
          <Skeleton width={76} height={30} radius={8} />
        </div>
      </td>
    </tr>
  );
}

export interface SkeletonChartProps {
  bars?: number;
  heightClass?: string;
  variant?: "bars" | "heatmap";
  className?: string;
}

const BAR_HEIGHTS = [38, 66, 48, 82, 58, 92, 52, 74, 42, 86, 60, 70, 44, 78, 64];

/**
 * Chart placeholder with animated scaleY pulse bars (respects transform-only
 * loop rules and disables under prefers-reduced-motion).
 */
export function SkeletonChart({
  bars = 7,
  heightClass = "h-24",
  variant = "bars",
  className = "",
}: SkeletonChartProps) {
  if (variant === "heatmap") {
    return (
      <div
        aria-hidden="true"
        className={`flex flex-col gap-2 rounded-xl bg-surface-container-low p-space-md ${className}`}
      >
        <div className="flex items-center justify-between px-1">
          <Skeleton width={28} height={11} radius={3} />
          <Skeleton width={28} height={11} radius={3} />
          <Skeleton width={24} height={11} radius={3} />
          <Skeleton width={24} height={11} radius={3} />
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 28 }).map((_, index) => (
            <Skeleton key={index} height={32} radius={6} className="w-full" />
          ))}
        </div>
        <div className="flex items-center justify-between pt-space-xs">
          <Skeleton width={64} height={11} radius={3} />
          <Skeleton width={88} height={12} radius={4} />
          <Skeleton width={72} height={11} radius={3} />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex w-full items-end justify-between gap-2 rounded-lg bg-surface-container-low p-space-md ${heightClass} ${className}`}
    >
      {Array.from({ length: bars }).map((_, index) => {
        const pct = BAR_HEIGHTS[index % BAR_HEIGHTS.length];
        return (
          <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span
              className="cc-skeleton cc-chart-pulse block w-full origin-bottom rounded-t"
              style={{
                height: `${pct}%`,
                animationDelay: `${(index % 7) * 0.14}s`,
              }}
            />
            {bars <= 8 && <Skeleton width={10} height={10} radius={3} />}
          </div>
        );
      })}
    </div>
  );
}

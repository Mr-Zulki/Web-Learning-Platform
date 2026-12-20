import { SiteFooter, SiteHeader } from "../Chrome";
import { Skeleton, SkeletonCard, SkeletonChart, SkeletonRow, SkeletonText, SkeletonTimelineNode } from "./Skeleton";

/**
 * Full Roadmap loading skeleton used while auth/profile loads so no blank
 * white screen ever appears on refresh or Slow 3G.
 * Keeps the timeline connecting line visible from the start with 5 alternating
 * milestone placeholders.
 */
export function RoadmapPageSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader />
      <main className="relative flex-1 overflow-x-clip">
        <div className="relative z-10 mx-auto w-full max-w-7xl px-margin py-space-xl md:px-margin-desktop">
          <div className="mb-space-lg flex flex-wrap items-center justify-between gap-space-sm">
            <Skeleton width={220} height={14} radius={4} />
            <Skeleton width={190} height={14} radius={4} />
          </div>

          <div className="grid grid-cols-1 gap-space-xl lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Skeleton width="78%" height={42} radius={10} />
              <SkeletonText lines={2} lineHeight={14} className="mt-space-sm max-w-xl" />

              {/* Mobile overall status placeholder */}
              <div className="mt-space-lg rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic lg:hidden">
                <div className="flex items-center justify-between">
                  <Skeleton width={132} height={12} radius={4} />
                  <Skeleton width={88} height={14} radius={4} />
                </div>
                <Skeleton width="66%" height={24} radius={6} className="mt-2" />
                <Skeleton height={8} radius={9999} className="mt-3 w-full" />
              </div>

              {/* Timeline rail visible from the start with 5 alternating SkeletonTimelineNodes */}
              <div className="relative mt-space-lg">
                <div className="absolute bottom-6 left-[7px] top-6 w-px border-l border-dashed border-outline-variant/70 md:left-[15px]" />
                <div className="flex flex-col gap-space-md">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <SkeletonTimelineNode key={index} index={index} />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-space-lg lg:col-span-4">
              <PersonalizedRoadmapSkeleton />
              <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic">
                <div className="flex items-center justify-between">
                  <Skeleton width={130} height={12} radius={4} />
                  <Skeleton width={84} height={14} radius={4} />
                </div>
                <Skeleton width="70%" height={24} radius={6} className="mt-2" />
                <Skeleton height={8} radius={9999} className="mt-3 w-full" />
                <div className="mt-space-md flex items-center justify-between">
                  <Skeleton width={120} height={14} radius={4} />
                  <Skeleton width={76} height={14} radius={4} />
                </div>
              </div>
              <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic">
                <div className="flex items-center justify-between">
                  <Skeleton width={116} height={12} radius={4} />
                  <Skeleton width={72} height={22} radius={9999} />
                </div>
                <Skeleton height={164} radius={12} className="mt-space-md w-full" />
                <SkeletonText lines={3} lineHeight={13} className="mt-space-md" />
              </div>
              <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-metallic">
                <div className="flex items-center justify-between">
                  <Skeleton width={136} height={18} radius={6} />
                  <Skeleton width={20} height={20} radius={6} />
                </div>
                <SkeletonChart bars={7} heightClass="h-24" className="mt-space-md" />
                <div className="mt-space-md space-y-2.5">
                  <Skeleton height={14} radius={4} className="w-full" />
                  <Skeleton height={14} radius={4} className="w-full" />
                  <Skeleton height={14} radius={4} className="w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

/**
 * Full Dashboard loading skeleton used while auth/profile loads so no blank
 * white screen ever appears on refresh or Slow 3G.
 */
export function DashboardPageSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <SiteHeader />
      <main className="relative w-full flex-1 overflow-x-clip bg-surface">
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-space-xl px-margin py-space-xl md:px-margin-desktop">
          {/* Welcome banner */}
          <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] md:p-space-xl">
            <div className="flex flex-col justify-between gap-space-lg lg:flex-row lg:items-center">
              <div className="flex max-w-2xl flex-1 flex-col gap-space-sm">
                <div className="flex items-center gap-2">
                  <Skeleton width={108} height={22} radius={9999} />
                  <Skeleton width={76} height={16} radius={6} />
                </div>
                <Skeleton width="62%" height={36} radius={8} />
                <SkeletonText lines={2} lineHeight={15} />
              </div>
              <Skeleton width={236} height={64} radius={12} className="shrink-0" />
            </div>
          </div>

          {/* 4 KPI SkeletonCards */}
          <div className="grid grid-cols-1 gap-space-lg sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonCard key={index} variant="kpi" />
            ))}
          </div>

          {/* AI quota banner */}
          <AiUsageCardSkeleton />

          {/* Curriculum table with 6 SkeletonRows */}
          <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] md:p-space-xl">
            <div className="mb-space-lg flex flex-col justify-between gap-space-sm sm:flex-row sm:items-center">
              <div className="space-y-2">
                <Skeleton width={260} height={28} radius={8} />
                <Skeleton width={320} height={15} radius={5} />
              </div>
              <Skeleton width={210} height={18} radius={6} />
            </div>
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-surface-container-high">
                  <tr className="bg-surface-container-low font-jakarta text-label-pill uppercase tracking-wider text-outline">
                    <th className="rounded-l-lg px-space-lg py-space-md">Module &amp; Focus</th>
                    <th className="px-space-md py-space-md">Status</th>
                    <th className="px-space-md py-space-md">Score</th>
                    <th className="px-space-md py-space-md">Assertions</th>
                    <th className="px-space-md py-space-md">Completion</th>
                    <th className="rounded-r-lg px-space-lg py-space-md text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <SkeletonRow key={index} variant="table" />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Achievements + Activity heatmap */}
          <div className="grid grid-cols-1 gap-space-lg lg:grid-cols-12">
            <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] md:p-space-xl lg:col-span-7">
              <Skeleton width={220} height={26} radius={8} />
              <Skeleton width="64%" height={14} radius={4} className="mt-2" />
              <div className="mt-space-lg grid grid-cols-1 gap-space-md sm:grid-cols-2 md:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} height={152} radius={12} className="w-full" />
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-surface-container-lowest p-space-lg shadow-[0_4px_24px_rgba(61,82,160,0.08)] md:p-space-xl lg:col-span-5">
              <Skeleton width={180} height={26} radius={8} />
              <Skeleton width="76%" height={14} radius={4} className="mt-2 mb-space-md" />
              <SkeletonChart variant="heatmap" />
            </div>
          </div>

          <AnalyticsPanelSkeleton />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function AiUsageCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col justify-between gap-4 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-space-lg shadow-metallic md:flex-row md:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <Skeleton width={44} height={44} radius={16} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton width={180} height={20} radius={6} />
            <Skeleton width={88} height={22} radius={9999} />
          </div>
          <Skeleton width="82%" height={14} radius={4} />
          <Skeleton width="60%" height={6} radius={9999} className="mt-2 max-w-sm" />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Skeleton width={128} height={38} radius={12} />
        <Skeleton width={116} height={38} radius={12} />
      </div>
    </div>
  );
}

export function AnalyticsPanelSkeleton() {
  return (
    <div aria-hidden="true" className="mt-space-lg space-y-space-lg">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-surface-container-high bg-surface-container-low p-space-md"
          >
            <div className="flex items-center justify-between">
              <Skeleton width="58%" height={11} radius={4} />
              <Skeleton width={16} height={16} radius={4} />
            </div>
            <Skeleton width="44%" height={26} radius={6} className="mt-2" />
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-surface-container-low p-space-md">
        <div className="mb-2 flex items-center justify-between">
          <Skeleton width={148} height={15} radius={4} />
          <Skeleton width={92} height={13} radius={4} />
        </div>
        <SkeletonChart bars={15} heightClass="h-28" className="!p-0" />
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <SkeletonRow key={index} variant="list" />
        ))}
      </div>
    </div>
  );
}

export function PersonalizedRoadmapSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-space-lg shadow-metallic"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Skeleton width={20} height={20} radius={6} />
          <Skeleton width={156} height={20} radius={6} />
        </div>
        <Skeleton width={52} height={20} radius={9999} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton width={82} height={22} radius={9999} />
        <Skeleton width={64} height={22} radius={9999} />
        <Skeleton width={76} height={22} radius={9999} />
      </div>
      <div className="mt-space-md space-y-2.5">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-surface-container-high bg-surface-container-low/70 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton width="66%" height={14} radius={4} />
              <Skeleton width={46} height={18} radius={9999} />
            </div>
            <SkeletonText lines={2} lineHeight={12} className="mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
